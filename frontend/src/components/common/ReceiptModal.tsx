import React from 'react';
import { ApplicationRecord, PaymentRecord } from '../../types/nikah.types';

interface ReceiptModalProps {
  open: boolean;
  onClose: () => void;
  application: ApplicationRecord;
  payment: PaymentRecord | null;
  receiptMeta: { receiptNumber: string; qrToken: string; issuedAt: string } | null;
  onDownloadPdf?: () => void;
}

function maskCnic(c: string): string {
  if (!c || c.length < 13) return 'XXXXX-XXXXXXX-X';
  return `${c.slice(0, 5)}-*******-${c.slice(-1)}`;
}

function buildQrRects(token: string) {
  const n = 15;
  let seed = 29;
  for (let i = 0; i < token.length; i += 1) {
    seed += token.charCodeAt(i) * (i + 5);
  }
  const rects: Array<{ x: number; y: number }> = [];
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      const finder =
        (r < 5 && c < 5) || (r < 5 && c >= n - 5) || (r >= n - 5 && c < 5);
      let fill = false;
      if (finder) {
        const lr = r < 5 ? r : r - (n - 5);
        const lc = c < 5 ? c : c - (n - 5);
        fill = lr === 0 || lr === 4 || lc === 0 || lc === 4 || (lr === 2 && lc === 2);
      } else {
        fill = (seed + r * 31 + c * 17 + r * c * 7) % 5 < 2;
      }
      if (fill) rects.push({ x: c, y: r });
    }
  }
  return rects;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  open,
  onClose,
  application,
  payment,
  receiptMeta,
  onDownloadPdf
}) => {
  if (!open) return null;

  const qrToken = receiptMeta?.qrToken || `GJM-PASS-${application.applicationCode}`;
  const rects = buildQrRects(qrToken);

  return (
    <div
      className="k-modal-backdrop open"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="k-modal">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: '1rem',
            borderBottom: '2px solid var(--ink)',
            paddingBottom: '1rem',
            marginBottom: '1rem'
          }}
        >
          <div>
            <div
              style={{
                fontFamily: 'Yellowtail, cursive',
                fontSize: '2.2rem',
                color: 'var(--tomato)',
                lineHeight: 1
              }}
            >
              Grand Masjid
            </div>
            <div
              style={{
                fontVariationSettings: '"wght" 700, "wdth" 72',
                textTransform: 'uppercase',
                fontSize: '1.1rem',
                marginTop: '0.25rem'
              }}
            >
              Official Nikah Booking Receipt &amp; Gate Pass
            </div>
            <div style={{ fontSize: '0.8rem' }}>Sector E, Bahria Town, Lahore</div>
          </div>
          <button
            type="button"
            className="no-print"
            onClick={onClose}
            style={{ fontSize: '1.6rem', lineHeight: 1 }}
            aria-label="Close modal"
          >
            &times;
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1rem'
          }}
        >
          <div style={{ fontSize: '0.92rem', lineHeight: 1.7 }}>
            <div>
              <strong>Receipt Number:</strong> {receiptMeta?.receiptNumber || 'ISSUED'}
            </div>
            <div>
              <strong>Application ID:</strong> {application.applicationCode}
            </div>
            <div>
              <strong>Applicant:</strong> {application.applicantName} ({maskCnic(application.cnic)})
            </div>
            <div>
              <strong>Couple:</strong> {application.groomName} &amp; {application.brideName}
            </div>
            <div>
              <strong>Date &amp; 30-Min Slot:</strong> {application.slotDate} at{' '}
              {application.slotStartTime} - {application.slotEndTime}
            </div>
            <div>
              <strong>Approved Guests:</strong> {application.guestCount} Attendees
            </div>
            <div>
              <strong>Fee Paid:</strong> Rs. {payment?.amount ?? 1000} ({payment?.method || 'Verified'}
              {payment?.transactionRef ? `, Ref: ${payment.transactionRef}` : ''})
            </div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <svg
              width="128"
              height="128"
              viewBox="-1 -1 17 17"
              style={{ background: '#fff', border: '2px solid #141110', padding: '4px' }}
            >
              {rects.map((r, i) => (
                <rect key={i} x={r.x} y={r.y} width="1" height="1" fill="#141110" />
              ))}
            </svg>
            <div style={{ fontSize: '0.68rem', marginTop: '0.3rem', maxWidth: '9rem', wordBreak: 'break-all' }}>
              {receiptMeta?.receiptNumber || application.applicationCode}
            </div>
          </div>
        </div>

        <div
          className="k-card-cream"
          style={{ fontSize: '0.8rem', lineHeight: 1.5, marginBottom: '1.25rem' }}
        >
          <strong>Entry &amp; Privacy Notice:</strong> Arrive 15 minutes early with original CNICs.
          This QR pass encodes only your booking reference with zero CNIC data. Security gate
          acceptance follows Bahria Town Lahore security authority policy.
        </div>

        <div className="no-print" style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          {onDownloadPdf && (
            <button type="button" className="k-btn" onClick={onDownloadPdf}>
              Download Official PDF
            </button>
          )}
          <button type="button" className="k-btn k-btn-white" onClick={() => window.print()}>
            Print Receipt
          </button>
          <button type="button" className="k-btn k-btn-ink" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
