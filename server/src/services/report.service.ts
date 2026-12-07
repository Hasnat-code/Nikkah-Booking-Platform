import mongoose from 'mongoose';
import PDFDocument from 'pdfkit';
import { ApplicationModel } from '../models/Application.model';
import { ApplicationHistoryModel } from '../models/ApplicationHistory.model';
import { ChatEscalationModel } from '../models/ChatEscalation.model';
import { PaymentModel } from '../models/Payment.model';
import { AuthenticatedUser } from '../types/express';

export const reportService = {
  async getSummary(startDate?: string, endDate?: string) {
    const appFilter: Record<string, unknown> = {};
    if (startDate || endDate) {
      appFilter.slotDate = {};
      if (startDate) (appFilter.slotDate as Record<string, string>).$gte = startDate;
      if (endDate) (appFilter.slotDate as Record<string, string>).$lte = endDate;
    }

    const apps = await ApplicationModel.find(appFilter);
    const appIds = apps.map((a) => a._id);
    const [payments, openEscalations] = await Promise.all([
      PaymentModel.find({ applicationId: { $in: appIds } }),
      ChatEscalationModel.countDocuments({ status: { $ne: 'Resolved' } })
    ]);

    const statusCounts: Record<string, number> = {};
    for (const app of apps) {
      statusCounts[app.status] = (statusCounts[app.status] || 0) + 1;
    }

    const verifiedPayments = payments.filter((p) => p.status === 'Verified');
    const totalCollectedPkr = verifiedPayments.reduce((sum, p) => sum + p.amount, 0);

    return {
      totalApplications: apps.length,
      statusCounts,
      verifiedPaymentsCount: verifiedPayments.length,
      totalCollectedPkr,
      openEscalations
    };
  },

  async exportReport(
    format: 'csv' | 'pdf',
    actor: AuthenticatedUser,
    startDate?: string,
    endDate?: string
  ): Promise<{ buffer: Buffer; contentType: string; filename: string }> {
    const appFilter: Record<string, unknown> = {};
    if (startDate || endDate) {
      appFilter.slotDate = {};
      if (startDate) (appFilter.slotDate as Record<string, string>).$gte = startDate;
      if (endDate) (appFilter.slotDate as Record<string, string>).$lte = endDate;
    }

    const apps = await ApplicationModel.find(appFilter).sort({ slotDate: 1, slotStartTime: 1 });
    const payments = await PaymentModel.find({
      applicationId: { $in: apps.map((a) => a._id) }
    });
    const payByApp = new Map(payments.map((p) => [p.applicationId.toString(), p]));

    await ApplicationHistoryModel.create({
      applicationId: null,
      fromStatus: 'REPORT',
      toStatus: 'EXPORTED',
      actorId: new mongoose.Types.ObjectId(actor.id),
      actorRole: actor.role,
      reason: `Exported ${format.toUpperCase()} report (${apps.length} applications).`,
      metadata: { format, startDate: startDate || 'ALL', endDate: endDate || 'ALL', count: apps.length },
      timestamp: new Date()
    });

    if (format === 'pdf') {
      const buffer = await new Promise<Buffer>((resolve, reject) => {
        const doc = new PDFDocument({ size: 'A4', margin: 40 });
        const chunks: Buffer[] = [];
        doc.on('data', (c: Buffer) => chunks.push(c));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        doc.fontSize(16).text('Grand Jame Masjid Bahria Town Lahore - Nikah Report');
        doc.fontSize(10).text(`Exported by ${actor.fullName} (${actor.role}) on ${new Date().toISOString()}`);
        doc.moveDown(1);

        for (const a of apps) {
          const pay = payByApp.get(a._id.toString());
          doc.text(
            `${a.applicationCode} | ${a.slotDate} ${a.slotStartTime} | ${a.groomName} & ${a.brideName} | ${a.status} | Fee: ${pay?.status || 'Pending'}`
          );
        }
        doc.end();
      });

      return {
        buffer,
        contentType: 'application/pdf',
        filename: 'bahria_nikah_report.pdf'
      };
    }

    const header = [
      'ApplicationCode',
      'SlotDate',
      'SlotStartTime',
      'ApplicantName',
      'GroomName',
      'BrideName',
      'Guests',
      'Status',
      'PaymentStatus',
      'AmountPKR'
    ];

    const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = apps.map((a) => {
      const pay = payByApp.get(a._id.toString());
      return [
        a.applicationCode,
        a.slotDate,
        a.slotStartTime,
        a.applicantName,
        a.groomName,
        a.brideName,
        a.guestCount,
        a.status,
        pay?.status || 'Pending',
        pay?.amount ?? 1000
      ]
        .map(escapeCsv)
        .join(',');
    });

    const csv = [header.join(','), ...rows].join('\n');
    return {
      buffer: Buffer.from(csv, 'utf8'),
      contentType: 'text/csv; charset=utf-8',
      filename: 'bahria_nikah_report.csv'
    };
  },

  async getAuditLogs(applicationId: string) {
    return ApplicationHistoryModel.find({ applicationId }).sort({ timestamp: -1 });
  }
};
