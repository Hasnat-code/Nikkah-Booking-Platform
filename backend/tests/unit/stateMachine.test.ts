import { describe, expect, it } from 'vitest';
import { canTransitionStatus } from '../../src/services/application.service';

describe('Application 16-State Machine', () => {
  it('allows valid forward lifecycle transitions', () => {
    expect(canTransitionStatus('PendingApproval', 'ApprovedPaymentPending')).toBe(true);
    expect(canTransitionStatus('ApprovedPaymentPending', 'PaymentProofSubmitted')).toBe(true);
    expect(canTransitionStatus('PaymentProofSubmitted', 'ConfirmedDocumentsPending')).toBe(true);
    expect(canTransitionStatus('ConfirmedDocumentsPending', 'DocumentsUnderReview')).toBe(true);
    expect(canTransitionStatus('DocumentsUnderReview', 'ReadyForNikah')).toBe(true);
    expect(canTransitionStatus('ReadyForNikah', 'NikahConducted')).toBe(true);
    expect(canTransitionStatus('NikahConducted', 'CertificatePending')).toBe(true);
    expect(canTransitionStatus('CertificatePending', 'CertificateUploaded')).toBe(true);
    expect(canTransitionStatus('CertificateUploaded', 'Completed')).toBe(true);
  });

  it('rejects illegal jumps and terminal-state mutations', () => {
    expect(canTransitionStatus('PendingApproval', 'ReadyForNikah')).toBe(false);
    expect(canTransitionStatus('PendingApproval', 'Completed')).toBe(false);
    expect(canTransitionStatus('Completed', 'Cancelled')).toBe(false);
    expect(canTransitionStatus('Rejected', 'ApprovedPaymentPending')).toBe(false);
    expect(canTransitionStatus('NoShow', 'NikahConducted')).toBe(false);
  });
});
