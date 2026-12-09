import { InAppNotification } from '../models/Communication.js';

export async function notifyApplicant(application, { eventType, title, message }) {
  if (!application?.applicant) return null;
  return InAppNotification.create({
    user: application.applicant,
    application: application._id,
    eventType,
    title,
    message
  });
}
