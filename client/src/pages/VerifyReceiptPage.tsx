import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { StatusBadge } from '../components/common/StatusBadge';
import { PageShell } from '../components/layout/PageShell';
import { paymentsApi } from '../services/payments.api';

interface VerifyResult {
  valid: boolean;
  receiptNumber: string;
  applicationCode: string;
  applicantName: string;
  slotDate: string;
  slotStartTime: string;
  slotEndTime: string;
  guestCount: number;
  status: string;
}

export const VerifyReceiptPage: React.FC = () => {
  const { qrToken } = useParams<{ qrToken: string }>();
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!qrToken) {
      setErrorMsg('No QR token provided.');
      setLoading(false);
      return;
    }

    paymentsApi
      .verifyQrToken(qrToken)
      .then((res) => setResult(res))
      .catch((err) => setErrorMsg(err instanceof Error ? err.message : 'Verification failed.'))
      .finally(() => setLoading(false));
  }, [qrToken]);

  return (
    <PageShell>
      <section className="portal-section">
        <div className="portal-container" style={{ maxWidth: '46rem' }}>
          <div className="portal-header">
            <div>
              <p className="eyebrow-s" style={{ color: 'var(--tomato)', marginBottom: '0.4rem' }}>
                Bahria Town Security Gate Check
              </p>
              <h1 className="portal-heading">
                GATE <span className="alt-word">VERIFY</span>
              </h1>
            </div>
          </div>

          {loading && <div className="k-card">Verifying QR booking token...</div>}

          {!loading && errorMsg && (
            <div className="k-card" style={{ background: 'var(--pink)' }}>
              <h2 style={{ fontVariationSettings: '"wght" 800, "wdth" 72', textTransform: 'uppercase' }}>
                UNVERIFIED QR PASS
              </h2>
              <p style={{ marginTop: '0.5rem' }}>{errorMsg}</p>
            </div>
          )}

          {!loading && result && (
            <div className="k-card" style={{ background: result.valid ? 'var(--sage)' : 'var(--pink)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h2 style={{ fontVariationSettings: '"wght" 800, "wdth" 72', textTransform: 'uppercase' }}>
                  {result.valid ? 'VALID BOOKING CONFIRMED' : 'BOOKING NOT ACTIVE'}
                </h2>
                <StatusBadge status={result.status} />
              </div>

              <div className="k-card-cream" style={{ marginTop: '1rem', display: 'grid', gap: '0.45rem', fontSize: '0.95rem' }}>
                <div>
                  <strong>Receipt Number:</strong> {result.receiptNumber}
                </div>
                <div>
                  <strong>Application Code:</strong> {result.applicationCode}
                </div>
                <div>
                  <strong>Applicant:</strong> {result.applicantName}
                </div>
                <div>
                  <strong>Ceremony Date &amp; Slot:</strong> {result.slotDate} ({result.slotStartTime} - {result.slotEndTime})
                </div>
                <div>
                  <strong>Approved Guests:</strong> {result.guestCount}
                </div>
              </div>

              <p style={{ fontSize: '0.82rem', marginTop: '1rem' }}>
                This public gate verification displays booking schedule metadata only. CNIC
                numbers, CNIC images, and payment proofs remain hidden.
              </p>
            </div>
          )}
        </div>
      </section>
    </PageShell>
  );
};
