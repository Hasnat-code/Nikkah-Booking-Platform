import React from 'react';

export function statusPillClass(status: string): string {
  if (['ReadyForNikah', 'Completed', 'Verified', 'Delivered'].includes(status)) {
    return 'k-pill-sage';
  }
  if (['PendingApproval', 'ChangesRequested', 'CertificatePending', 'Open', 'Held'].includes(status)) {
    return 'k-pill-butter';
  }
  if (
    ['ApprovedPaymentPending', 'PaymentProofSubmitted', 'PaymentUnderReview', 'Uploaded', 'Submitted'].includes(
      status
    )
  ) {
    return 'k-pill-sky';
  }
  if (['Rejected', 'PaymentRejected', 'Cancelled', 'NoShow', 'Expired', 'Failed'].includes(status)) {
    return 'k-pill-tomato';
  }
  return 'k-pill-pink';
}

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  return <span className={`k-pill ${statusPillClass(status)}`}>{status}</span>;
};
