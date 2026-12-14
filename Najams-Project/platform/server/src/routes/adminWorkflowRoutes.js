import { Router } from 'express';
import PDFDocument from 'pdfkit';
import { Application, AuditLog, Booking, Payment, Schedule, SystemSetting } from '../models/Domain.js';
import { requireAuth, requireRoles } from '../middleware/requireAuth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';
import { addCalendarDays, getKarachiDate, isValidIsoDate } from '../utils/businessTime.js';
import {
  DEFAULT_BOOKING_SETTINGS,
  expireDueReservations,
  getAvailableSlots,
  getBookingSettings,
  getWeeklySchedule,
  replaceWeeklySchedule,
  serializeApplication,
  writeAudit
} from '../services/workflowService.js';
import { rescheduleSchema, reasonSchema, settingsInputSchema, weeklyScheduleSchema, blockedDateSchema } from '../validation/workflowSchemas.js';
import { resolvePaymentProof } from '../services/privateFiles.js';
import { notifyApplicant } from '../services/notificationService.js';

const router = Router();
router.use(requireAuth);

const applicationAdmins = ['SuperAdmin', 'DocumentAdmin'];
const financeAdmins = ['SuperAdmin', 'FinanceAdmin'];
const reportAdmins = ['SuperAdmin', 'FinanceAdmin', 'DocumentAdmin'];

function isDuplicateKey(error) {
  return error?.code === 11000;
}

function payQueueResponse(payment) {
  const application = payment.application;
  return {
    _id: payment._id,
    applicationId: application
      ? {
          _id: application._id,
          applicationCode: application.applicationCode,
          groomName: application.groomName,
          brideName: application.brideName
        }
      : payment.application,
    amountSnapshot: payment.amountPkr,
    method: payment.method,
    transactionReference: payment.transactionReference,
    status: payment.state,
    submittedAt: payment.submittedAt,
    submittedBeforeDeadline: payment.submittedBeforeDeadline,
    proofMimeType: payment.proofMimeType,
    proofOriginalName: payment.proofOriginalName
  };
}

function reportDateRange(query) {
  const { from, to } = query;
  if (!isValidIsoDate(from) || !isValidIsoDate(to) || from > to) {
    throw new HttpError(400, 'Choose a valid date range using YYYY-MM-DD, with the start date on or before the end date.');
  }
  return {
    $gte: new Date(`${from}T00:00:00+05:00`),
    $lt: new Date(`${addCalendarDays(to, 1)}T00:00:00+05:00`)
  };
}

async function buildReport(dateRange) {
  const [result] = await Application.aggregate([
    { $match: { createdAt: dateRange } },
    {
      $group: {
        _id: null,
        applications: { $sum: 1 },
        approved: { $sum: { $cond: [{ $eq: ['$applicationState', 'Approved'] }, 1, 0] } },
        rejected: { $sum: { $cond: [{ $eq: ['$applicationState', 'Rejected'] }, 1, 0] } },
        expired: { $sum: { $cond: [{ $eq: ['$applicationState', 'Expired'] }, 1, 0] } },
        cancelled: { $sum: { $cond: [{ $eq: ['$applicationState', 'Cancelled'] }, 1, 0] } },
        verifiedPayments: { $sum: { $cond: [{ $eq: ['$paymentState', 'Verified'] }, 1, 0] } },
        pendingPayments: { $sum: { $cond: [{ $in: ['$paymentState', ['AwaitingPayment', 'UnderReview']] }, 1, 0] } },
        rescheduled: { $sum: { $cond: [{ $eq: ['$bookingState', 'Rescheduled'] }, 1, 0] } },
        completedNikah: { $sum: { $cond: [{ $in: ['$ceremonyState', ['Conducted', 'Completed']] }, 1, 0] } },
        certificatesPending: { $sum: { $cond: [{ $eq: ['$certificateState', 'NotIssued'] }, 1, 0] } }
      }
    },
    { $project: { _id: 0 } }
  ]);
  return {
    applications: 0,
    approved: 0,
    rejected: 0,
    expired: 0,
    cancelled: 0,
    verifiedPayments: 0,
    pendingPayments: 0,
    rescheduled: 0,
    completedNikah: 0,
    certificatesPending: 0,
    ...result
  };
}

function reportRows(report) {
  const labels = {
    applications: 'Total applications submitted',
    approved: 'Applications approved',
    rejected: 'Applications rejected',
    expired: 'Applications expired',
    cancelled: 'Applications cancelled',
    verifiedPayments: 'Payments verified',
    pendingPayments: 'Payments awaiting review or submission',
    rescheduled: 'Bookings rescheduled',
    completedNikah: 'Nikah ceremonies completed',
    certificatesPending: 'Certificates awaiting arrival'
  };
  return Object.entries(report).map(([metric, count]) => ({
    metric: labels[metric] || metric,
    count
  }));
}

function csvCell(value) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

router.get('/dashboard/summary', requireRoles(...applicationAdmins, 'FinanceAdmin'), asyncHandler(async (_req, res) => {
  await expireDueReservations();
  const today = getKarachiDate();
  const [
    pendingApproval,
    awaitingPayment,
    paymentProofQueue,
    confirmedBookings,
    todaysNikah,
    missingDocuments,
    certificatesPending,
    awaitingDocumentDelivery
  ] = await Promise.all([
    Application.countDocuments({ applicationState: 'PendingApproval' }),
    Application.countDocuments({ applicationState: 'Approved', paymentState: 'AwaitingPayment' }),
    Payment.countDocuments({ state: 'UnderReview' }),
    Application.countDocuments({ bookingState: 'Confirmed' }),
    Application.countDocuments({ requestedDate: today, bookingState: { $in: ['Held', 'Confirmed', 'Rescheduled'] } }),
    Application.countDocuments({ documentState: { $ne: 'Complete' }, applicationState: { $nin: ['Rejected', 'Cancelled', 'Expired'] } }),
    Application.countDocuments({ certificateState: 'NotIssued', ceremonyState: { $in: ['Conducted', 'Completed'] } }),
    Application.countDocuments({ certificateState: 'Arrived', ceremonyState: { $in: ['Conducted', 'Completed'] } })
  ]);
  res.json({
    summary: {
      pendingApproval,
      awaitingPayment,
      paymentProofQueue,
      confirmedBookings,
      todaysNikah,
      missingDocuments,
      certificatesPending,
      awaitingDocumentDelivery
    }
  });
}));

router.get('/reports', requireRoles(...reportAdmins), asyncHandler(async (req, res) => {
  const dateRange = reportDateRange(req.query);
  res.json({ report: await buildReport(dateRange) });
}));

router.get('/reports/export', requireRoles(...reportAdmins), asyncHandler(async (req, res) => {
  const dateRange = reportDateRange(req.query);
  const report = await buildReport(dateRange);
  const format = String(req.query.format || '').toLowerCase();
  if (!['csv', 'pdf'].includes(format)) {
    throw new HttpError(400, 'Choose CSV or PDF as the export format.');
  }

  if (format === 'csv') {
    const lines = [
      'Metric,Count',
      ...reportRows(report).map(({ metric, count }) => `${csvCell(metric)},${csvCell(count)}`)
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="nikah-report.csv"');
    res.send(lines.join('\r\n'));
    return;
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="nikah-report.pdf"');
  const document = new PDFDocument({ size: 'A4', margin: 56 });
  document.pipe(res);
  document.fontSize(18).text('Nikah Booking Report', { align: 'center' });
  document.moveDown();
  document.fontSize(11).text(`Date range: ${req.query.from} to ${req.query.to}`);
  document.moveDown();
  for (const { metric, count } of reportRows(report)) {
    document.text(`${metric}: ${count}`);
  }
  document.end();
}));

router.get('/audit-logs', requireRoles(...reportAdmins), asyncHandler(async (req, res) => {
  const dateRange = reportDateRange(req.query);
  const logs = await AuditLog.find({ createdAt: dateRange })
    .populate('actor', 'role')
    .sort({ createdAt: -1 })
    .limit(500)
    .lean();
  res.json({
    logs: logs.map((log) => ({
      _id: log._id,
      action: log.action,
      domain: log.entityType,
      actorRole: log.actor?.role || 'System',
      reason: log.changes?.reason || '',
      createdAt: log.createdAt
    }))
  });
}));

router.get('/applications', requireRoles(...applicationAdmins), asyncHandler(async (req, res) => {
  await expireDueReservations();
  const query = {};
  if (req.query.applicationState) query.applicationState = String(req.query.applicationState);
  if (req.query.q) {
    const raw = String(req.query.q).trim().slice(0, 100);
    const escaped = raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.$or = [
      { applicationCode: { $regex: escaped, $options: 'i' } },
      { applicantFullName: { $regex: escaped, $options: 'i' } },
      { brideName: { $regex: escaped, $options: 'i' } },
      { groomName: { $regex: escaped, $options: 'i' } },
      { requestedDate: { $regex: escaped } }
    ];
  }
  const applications = await Application.find(query).sort({ createdAt: -1 }).limit(200).lean();
  res.json({
    applications: applications.map((application) => ({
      ...application,
      documentsState: application.documentState,
      feeAmountSnapshot: application.feeAmountPkr,
      readyForNikah: application.paymentState === 'Verified' && application.documentState === 'Complete'
    }))
  });
}));

router.post('/applications/:id/approve', requireRoles(...applicationAdmins), asyncHandler(async (req, res) => {
  await expireDueReservations();
  const now = new Date();
  const application = await Application.findOne({
    _id: req.params.id,
    applicationState: 'PendingApproval',
    holdExpiresAt: { $gt: now }
  });
  if (!application) throw new HttpError(409, 'Application is no longer awaiting approval or its 24-hour hold expired.');
  const booking = await Booking.findOne({ application: application._id, isActive: true });
  if (!booking) throw new HttpError(409, 'The slot hold is no longer active.');

  const settings = await getBookingSettings();
  const paymentDeadlineAt = new Date(now.getTime() + settings.paymentDeadlineHours * 60 * 60 * 1000);
  const updated = await Application.findOneAndUpdate(
    { _id: application._id, applicationState: 'PendingApproval', holdExpiresAt: { $gt: now } },
    {
      $set: {
        applicationState: 'Approved',
        paymentState: 'AwaitingPayment',
        paymentDeadlineAt,
        holdExpiresAt: null
      }
    },
    { new: true }
  );
  if (!updated) throw new HttpError(409, 'Application state changed. Reload and try again.');
  await Booking.updateOne(
    { _id: booking._id, isActive: true },
    { $set: { state: 'Held', holdExpiresAt: paymentDeadlineAt } }
  );
  await writeAudit(req, {
    action: 'application.approved',
    entityType: 'Application',
    entityId: updated._id,
    changes: { paymentDeadlineAt }
  });
  await notifyApplicant(updated, {
    eventType: 'application.approved',
    title: 'Application approved',
    message: `Application ${updated.applicationCode} was approved. Submit payment proof within 48 hours to keep the booking active.`
  });
  res.json({ application: serializeApplication(updated) });
}));

router.post('/applications/:id/reject', requireRoles(...applicationAdmins), asyncHandler(async (req, res) => {
  const { reason } = reasonSchema.parse(req.body);
  const application = await Application.findOneAndUpdate(
    { _id: req.params.id, applicationState: { $in: ['PendingApproval', 'ChangesRequested'] } },
    {
      $set: {
        applicationState: 'Rejected',
        bookingState: 'CancelledByMosque',
        holdExpiresAt: null
      }
    },
    { new: true }
  );
  if (!application) throw new HttpError(409, 'Application cannot be rejected in its current state.');
  await Booking.updateOne(
    { application: application._id, isActive: true },
    { $set: { isActive: false, state: 'Cancelled', holdExpiresAt: null } }
  );
  await writeAudit(req, {
    action: 'application.rejected',
    entityType: 'Application',
    entityId: application._id,
    reason
  });
  await notifyApplicant(application, {
    eventType: 'application.rejected',
    title: 'Application update',
    message: `Application ${application.applicationCode} was not approved. Review the application timeline for the mosque staff note.`
  });
  res.json({ application: serializeApplication(application) });
}));

router.post('/applications/:id/request-corrections', requireRoles(...applicationAdmins), asyncHandler(async (req, res) => {
  const { reason } = reasonSchema.parse(req.body);
  const application = await Application.findOneAndUpdate(
    {
      _id: req.params.id,
      applicationState: 'PendingApproval',
      holdExpiresAt: { $gt: new Date() }
    },
    { $set: { applicationState: 'ChangesRequested' } },
    { new: true }
  );
  if (!application) throw new HttpError(409, 'Application is no longer available for correction requests.');
  await writeAudit(req, {
    action: 'application.corrections_requested',
    entityType: 'Application',
    entityId: application._id,
    reason
  });
  await notifyApplicant(application, {
    eventType: 'application.corrections_requested',
    title: 'Corrections requested',
    message: `Mosque staff requested corrections for application ${application.applicationCode}. Review the application timeline and resubmit before the hold expires.`
  });
  res.json({ application: serializeApplication(application) });
}));

router.post('/applications/:id/advance-exception', requireRoles('SuperAdmin'), asyncHandler(async (req, res) => {
  const { reason } = reasonSchema.parse(req.body);
  const application = await Application.findOneAndUpdate(
    { _id: req.params.id, applicationState: { $in: ['PendingApproval', 'ChangesRequested'] } },
    { $set: { advanceExceptionApproved: true, advanceExceptionReason: reason } },
    { new: true }
  );
  if (!application) throw new HttpError(409, 'Advance exception cannot be granted for this application.');
  await writeAudit(req, {
    action: 'application.advance_exception_granted',
    entityType: 'Application',
    entityId: application._id,
    reason
  });
  res.json({ application: serializeApplication(application) });
}));

router.post('/applications/:id/mosque-reschedule', requireRoles('SuperAdmin'), asyncHandler(async (req, res) => {
  const input = rescheduleSchema.parse(req.body);
  const application = await Application.findOne({
    _id: req.params.id,
    bookingState: { $in: ['Held', 'Confirmed', 'Rescheduled'] },
    applicationState: { $in: ['PendingApproval', 'ChangesRequested', 'Approved'] }
  });
  if (!application) throw new HttpError(409, 'Application cannot be rescheduled in its current state.');
  const booking = await Booking.findOne({ application: application._id, isActive: true });
  if (!booking) throw new HttpError(409, 'Active booking was not found.');
  const availability = await getAvailableSlots(input.newDate);
  if (!availability.slots.some((slot) =>
    slot.startTime === input.slotStartTime &&
    slot.endTime === input.slotEndTime &&
    slot.status === 'Available'
  )) {
    throw new HttpError(409, 'The replacement slot is not available.');
  }

  const previous = {
    slotDate: booking.slotDate,
    startTime: booking.startTime,
    endTime: booking.endTime,
    state: booking.state,
    holdExpiresAt: booking.holdExpiresAt
  };
  try {
    const holdExpiresAt = application.paymentState === 'AwaitingPayment' || application.paymentState === 'Rejected'
      ? application.paymentDeadlineAt
      : application.paymentState === 'NotDue'
        ? application.holdExpiresAt
        : null;
    const movedBooking = await Booking.findOneAndUpdate(
      { _id: booking._id, isActive: true },
      {
        $set: {
          slotDate: input.newDate,
          startTime: input.slotStartTime,
          endTime: input.slotEndTime,
          state: application.paymentState === 'Verified' ? 'Confirmed' : 'Held',
          holdExpiresAt
        }
      },
      { new: true, runValidators: true }
    );
    if (!movedBooking) throw new HttpError(409, 'The active booking changed. Reload and try again.');
    const updated = await Application.findOneAndUpdate(
      { _id: application._id, bookingState: { $in: ['Held', 'Confirmed', 'Rescheduled'] } },
      {
        $set: {
          requestedDate: input.newDate,
          slotStartTime: input.slotStartTime,
          slotEndTime: input.slotEndTime,
          bookingState: 'Rescheduled'
        }
      },
      { new: true }
    );
    if (!updated) {
      await Booking.updateOne({ _id: booking._id }, { $set: previous });
      throw new HttpError(409, 'Application state changed while rescheduling.');
    }
    await writeAudit(req, {
      action: 'booking.rescheduled_by_mosque',
      entityType: 'Application',
      entityId: application._id,
      reason: input.reason,
      changes: { from: previous, to: { date: input.newDate, startTime: input.slotStartTime, endTime: input.slotEndTime } }
    });
    await notifyApplicant(updated, {
      eventType: 'booking.rescheduled_by_mosque',
      title: 'Booking rescheduled by the mosque',
      message: `Application ${updated.applicationCode} was assigned a replacement slot: ${input.newDate}, ${input.slotStartTime}–${input.slotEndTime}.`
    });
    res.json({ application: serializeApplication(updated) });
  } catch (error) {
    if (isDuplicateKey(error)) throw new HttpError(409, 'The replacement slot was just booked. Select another slot.');
    throw error;
  }
}));

router.get('/payments/queue', requireRoles(...financeAdmins), asyncHandler(async (_req, res) => {
  const payments = await Payment.find({ state: 'UnderReview' })
    .populate('application', 'applicationCode groomName brideName')
    .sort({ submittedAt: 1 })
    .limit(200);
  res.json({ payments: payments.map(payQueueResponse) });
}));

router.get('/payments/:id/proof', requireRoles(...financeAdmins), asyncHandler(async (req, res, next) => {
  const payment = await Payment.findById(req.params.id).select('+proofStorageKey');
  if (!payment || !payment.proofStorageKey) throw new HttpError(404, 'Payment proof not found.');
  const path = resolvePaymentProof(payment.proofStorageKey);
  res.setHeader('Content-Type', payment.proofMimeType || 'application/octet-stream');
  res.setHeader('Content-Disposition', 'inline');
  res.sendFile(path, (error) => {
    if (error && !res.headersSent) next(error);
  });
}));

router.post('/payments/:id/verify', requireRoles(...financeAdmins), asyncHandler(async (req, res) => {
  const payment = await Payment.findOneAndUpdate(
    { _id: req.params.id, state: 'UnderReview' },
    { $set: { state: 'Verified', reviewedBy: req.user._id, reviewedAt: new Date(), reviewNote: null, rejectionReason: null } },
    { new: true }
  );
  if (!payment) throw new HttpError(409, 'Payment is not awaiting verification.');

  const application = await Application.findOneAndUpdate(
    { _id: payment.application, applicationState: 'Approved', paymentState: 'UnderReview' },
    { $set: { paymentState: 'Verified', bookingState: 'Confirmed' } },
    { new: true }
  );
  if (!application) {
    await Payment.updateOne(
      { _id: payment._id, state: 'Verified' },
      { $set: { state: 'UnderReview', reviewedBy: null, reviewedAt: null } }
    );
    throw new HttpError(409, 'The application is no longer eligible for payment verification.');
  }
  await Booking.updateOne(
    { application: application._id, isActive: true },
    { $set: { state: 'Confirmed', holdExpiresAt: null } }
  );
  await writeAudit(req, {
    action: 'payment.verified',
    entityType: 'Application',
    entityId: application._id,
    changes: { paymentId: payment._id, amountPkr: payment.amountPkr }
  });
  await notifyApplicant(application, {
    eventType: 'payment.verified',
    title: 'Payment verified',
    message: `Payment for application ${application.applicationCode} was verified and the booking is confirmed.`
  });
  res.json({ payment: { _id: payment._id, state: 'Verified' }, application: serializeApplication(application) });
}));

router.post('/payments/:id/reject', requireRoles(...financeAdmins), asyncHandler(async (req, res) => {
  const { reason } = reasonSchema.parse(req.body);
  const payment = await Payment.findOne({ _id: req.params.id, state: 'UnderReview' }).select('+proofStorageKey');
  if (!payment) throw new HttpError(409, 'Payment is not awaiting verification.');
  const now = new Date();
  const deadlinePassed = !payment.submittedBeforeDeadline ||
    (await Application.exists({ _id: payment.application, paymentDeadlineAt: { $lte: now } }));
  const application = await Application.findOneAndUpdate(
    { _id: payment.application, applicationState: 'Approved', paymentState: 'UnderReview' },
    deadlinePassed
      ? { $set: { applicationState: 'Expired', paymentState: 'Expired', bookingState: 'Expired' } }
      : { $set: { paymentState: 'Rejected' } },
    { new: true }
  );
  if (!application) throw new HttpError(409, 'Application is no longer eligible for payment review.');

  payment.state = deadlinePassed ? 'Expired' : 'Rejected';
  payment.reviewedBy = req.user._id;
  payment.reviewedAt = now;
  payment.reviewNote = reason;
  payment.rejectionReason = reason;
  await payment.save();

  if (deadlinePassed) {
    await Booking.updateOne(
      { application: application._id, isActive: true },
      { $set: { isActive: false, state: 'Cancelled', holdExpiresAt: null } }
    );
  } else {
    const applicationDeadline = await Application.findById(application._id).select('paymentDeadlineAt').lean();
    await Booking.updateOne(
      { application: application._id, isActive: true },
      { $set: { holdExpiresAt: applicationDeadline?.paymentDeadlineAt || null } }
    );
  }
  await writeAudit(req, {
    action: deadlinePassed ? 'payment.rejected_after_deadline' : 'payment.proof_rejected',
    entityType: 'Application',
    entityId: application._id,
    reason,
    changes: { paymentId: payment._id }
  });
  await notifyApplicant(application, {
    eventType: deadlinePassed ? 'payment.expired' : 'payment.rejected',
    title: deadlinePassed ? 'Payment deadline expired' : 'Payment proof needs attention',
    message: deadlinePassed
      ? `Payment for application ${application.applicationCode} was not accepted before the deadline, so the booking expired and its slot was released.`
      : `Payment proof for application ${application.applicationCode} was rejected. Review the payment note in your application.`
  });
  res.json({ payment: { _id: payment._id, state: payment.state }, application: serializeApplication(application) });
}));

router.get('/schedule', requireRoles('SuperAdmin'), asyncHandler(async (_req, res) => {
  const [weeklySchedule, blocked] = await Promise.all([
    getWeeklySchedule(),
    Schedule.find({ kind: { $in: ['Holiday', 'SpecialClosure'] } }).sort({ date: 1 }).lean()
  ]);
  res.json({
    schedule: { weeklySchedule },
    blockedSlots: blocked.map((item) => ({
      _id: item._id,
      type: item.kind,
      date: item.date,
      allDay: true,
      reason: item.note
    }))
  });
}));

router.put('/schedule', requireRoles('SuperAdmin'), asyncHandler(async (req, res) => {
  const input = weeklyScheduleSchema.parse(req.body);
  await replaceWeeklySchedule(input.weeklySchedule, req.user._id);
  await writeAudit(req, {
    action: 'schedule.weekly_updated',
    entityType: 'Schedule',
    changes: { weeklySchedule: input.weeklySchedule }
  });
  res.json({ schedule: { weeklySchedule: await getWeeklySchedule() } });
}));

router.post('/blocked-slots', requireRoles('SuperAdmin'), asyncHandler(async (req, res) => {
  const input = blockedDateSchema.parse(req.body);
  const record = await Schedule.create({
    kind: input.type,
    weekday: null,
    date: input.date,
    isOpen: false,
    intervals: [],
    note: input.reason,
    updatedBy: req.user._id
  });
  await writeAudit(req, {
    action: 'schedule.date_blocked',
    entityType: 'Schedule',
    entityId: record._id,
    reason: input.reason,
    changes: { date: input.date, type: input.type }
  });
  res.status(201).json({ blockedSlot: { _id: record._id, type: record.kind, date: record.date, reason: record.note } });
}));

router.delete('/blocked-slots/:id', requireRoles('SuperAdmin'), asyncHandler(async (req, res) => {
  const record = await Schedule.findOneAndDelete({
    _id: req.params.id,
    kind: { $in: ['Holiday', 'SpecialClosure'] }
  });
  if (!record) throw new HttpError(404, 'Blocked date not found.');
  await writeAudit(req, {
    action: 'schedule.date_unblocked',
    entityType: 'Schedule',
    entityId: record._id,
    changes: { date: record.date, type: record.kind }
  });
  res.json({ success: true });
}));

router.get('/settings', requireRoles('SuperAdmin'), asyncHandler(async (_req, res) => {
  res.json({ settings: await getBookingSettings() });
}));

router.patch('/settings', requireRoles('SuperAdmin'), asyncHandler(async (req, res) => {
  const input = settingsInputSchema.parse(req.body);
  const current = await getBookingSettings();
  const next = {
    ...DEFAULT_BOOKING_SETTINGS,
    ...current,
    ...input,
    currentFeeVersion: current.currentFeeVersion + (input.currentFeeAmount === current.currentFeeAmount ? 0 : 1)
  };
  await SystemSetting.findOneAndUpdate(
    { key: 'booking' },
    { $set: { value: next, updatedBy: req.user._id } },
    { upsert: true, new: true, runValidators: true }
  );
  await writeAudit(req, {
    action: 'booking.settings_updated',
    entityType: 'SystemSetting',
    reason: 'Fee updates apply only to future applications.',
    changes: { currentFeeAmount: next.currentFeeAmount, currentFeeVersion: next.currentFeeVersion }
  });
  res.json({ settings: next });
}));

export default router;
