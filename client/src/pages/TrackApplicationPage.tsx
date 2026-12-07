import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ReceiptModal } from '../components/common/ReceiptModal';
import { StatusBadge } from '../components/common/StatusBadge';
import { PageShell } from '../components/layout/PageShell';
import { useAuth } from '../context/AuthContext';
import { useTransitionWipe } from '../context/TransitionContext';
import { bookingsApi, TrackApplicationResponse } from '../services/bookings.api';
import { documentsApi } from '../services/documents.api';
import { paymentsApi } from '../services/payments.api';
import { ApplicationRecord, DocumentPersonRole } from '../types/nikah.types';

const PERSON_LABELS: Record<DocumentPersonRole, { side: string; label: string }> = {
  Groom: { side: 'Groom Side', label: 'Groom CNIC' },
  GroomFather: { side: 'Groom Side', label: "Groom's Father CNIC" },
  GroomWitness1: { side: 'Groom Side', label: 'Groom Witness 1 CNIC' },
  GroomWitness2: { side: 'Groom Side', label: 'Groom Witness 2 CNIC' },
  Bride: { side: 'Bride Side', label: 'Bride CNIC' },
  BrideFatherOrWali: { side: 'Bride Side', label: "Bride's Father / Wali CNIC" },
  BrideWitness1: { side: 'Bride Side', label: 'Bride Witness 1 CNIC' },
  BrideWitness2: { side: 'Bride Side', label: 'Bride Witness 2 CNIC' }
};

function getStageIndex(status: string): number {
  if (['PendingApproval', 'ChangesRequested'].includes(status)) return 0;
  if (['ApprovedPaymentPending', 'PaymentProofSubmitted', 'PaymentUnderReview', 'PaymentRejected'].includes(status)) return 1;
  if (['ConfirmedDocumentsPending', 'DocumentsUnderReview'].includes(status)) return 2;
  if (status === 'ReadyForNikah') return 4;
  if (['NikahConducted', 'CertificatePending', 'CertificateUploaded'].includes(status)) return 5;
  if (status === 'Completed') return 6;
  return 0;
}

export const TrackApplicationPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, showToast } = useAuth();
  const { navigateWithWipe } = useTransitionWipe();

  const initialCode = searchParams.get('code') || 'GJM-2026-1051';
  const [codeInput, setCodeInput] = useState(initialCode);
  const [record, setRecord] = useState<TrackApplicationResponse | null>(null);
  const [myApps, setMyApps] = useState<ApplicationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Payment proof form
  const [payMethod, setPayMethod] = useState<'EasyPaisa' | 'SadaPay' | 'BankTransfer' | 'Cash'>('EasyPaisa');
  const [payRef, setPayRef] = useState('');
  const [payFile, setPayFile] = useState<File | null>(null);

  // Receipt modal
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptMeta, setReceiptMeta] = useState<{
    receiptNumber: string;
    qrToken: string;
    issuedAt: string;
  } | null>(null);

  const loadByCode = async (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await bookingsApi.trackByCode(clean);
      setRecord(data);
    } catch (err) {
      setRecord(null);
      setErrorMsg(err instanceof Error ? err.message : 'Application not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadByCode(initialCode);
  }, [initialCode]);

  useEffect(() => {
    if (!user) {
      setMyApps([]);
      return;
    }
    bookingsApi
      .listMineOrAll()
      .then(setMyApps)
      .catch(() => setMyApps([]));
  }, [user]);

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!record || !payFile) {
      showToast('Select a payment proof image or PDF file.');
      return;
    }
    if (!user) {
      showToast('Sign in to upload your payment proof.');
      navigateWithWipe('/login');
      return;
    }
    try {
      await paymentsApi.submitProof(record.application._id, payMethod, payRef.trim(), payFile);
      showToast('Payment proof uploaded for Finance Admin review.');
      setPayRef('');
      setPayFile(null);
      await loadByCode(record.application.applicationCode);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleDocUpload = async (role: DocumentPersonRole, file: File) => {
    if (!record) return;
    if (!user) {
      showToast('Sign in to upload CNIC documents.');
      navigateWithWipe('/login');
      return;
    }
    try {
      await documentsApi.upload(record.application._id, role, file);
      showToast(`${PERSON_LABELS[role].label} uploaded for Document Admin review.`);
      await loadByCode(record.application.applicationCode);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Document upload failed.');
    }
  };

  const handleOpenReceipt = async () => {
    if (!record) return;
    if (user) {
      try {
        const meta = await paymentsApi.getReceiptMeta(record.application._id);
        setReceiptMeta(meta);
      } catch {
        setReceiptMeta(null);
      }
    }
    setReceiptOpen(true);
  };

  const handleDownloadPdf = async () => {
    if (!record) return;
    try {
      const blob = await paymentsApi.downloadReceiptPdf(record.application._id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${record.application.applicationCode}-receipt.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to download receipt PDF.');
    }
  };

  const handleDownloadCertificate = async () => {
    if (!record) return;
    try {
      const blob = await documentsApi.downloadCertificate(record.application._id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Nikah_Certificate_${record.application.applicationCode}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Certificate downloaded.');
      await loadByCode(record.application.applicationCode);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Certificate download failed.');
    }
  };

  const stages = ['Submitted', 'Approved', 'Paid', '8 CNICs', 'Ready', 'Nikah Done', 'Completed'];

  return (
    <PageShell>
      <section className="portal-section">
        <div className="portal-container">
          <div className="portal-header">
            <div>
              <p className="eyebrow-s" style={{ color: 'var(--tomato)', marginBottom: '0.4rem' }}>
                Grand Jame Masjid Bahria Town Lahore
              </p>
              <h1 className="portal-heading">
                TRACK <span className="alt-word">APPLICATION</span>
              </h1>
            </div>
            <p className="editorial-p" style={{ maxWidth: '28rem' }}>
              Check live approval status, submit Rs. 1,000 payment proof, upload eight CNIC copies,
              and download your QR receipt or certificate.
            </p>
          </div>

          <div className="k-card" style={{ marginBottom: '1.25rem' }}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSearchParams({ code: codeInput.trim().toUpperCase() });
                void loadByCode(codeInput);
              }}
              style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}
            >
              <input
                className="k-input"
                style={{ flex: 1, minWidth: '14rem' }}
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="Enter Application ID (e.g. GJM-2026-1051)"
              />
              <button type="submit" className="k-btn k-btn-ink">
                Track Status
              </button>
            </form>

            {myApps.length > 0 && (
              <div style={{ marginTop: '0.85rem', display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
                <span style={{ fontSize: '0.76rem', textTransform: 'uppercase', fontWeight: 700 }}>
                  Your Records:
                </span>
                {myApps.slice(0, 6).map((a) => (
                  <button
                    key={a._id}
                    type="button"
                    className={`k-pill ${record?.application.applicationCode === a.applicationCode ? 'k-pill-tomato' : ''}`}
                    onClick={() => {
                      setCodeInput(a.applicationCode);
                      setSearchParams({ code: a.applicationCode });
                      void loadByCode(a.applicationCode);
                    }}
                  >
                    {a.applicationCode} ({a.status})
                  </button>
                ))}
              </div>
            )}
          </div>

          {loading && <div className="k-card">Loading application record...</div>}

          {!loading && errorMsg && (
            <div className="k-card" style={{ textAlign: 'center', padding: '2.5rem' }}>
              <h2 style={{ fontVariationSettings: '"wght" 700, "wdth" 72', textTransform: 'uppercase' }}>
                Application Not Found
              </h2>
              <p className="editorial-p" style={{ marginTop: '0.5rem' }}>
                {errorMsg}
              </p>
            </div>
          )}

          {!loading && record && (
            <>
              <div className="k-card">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: '1rem'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                      <span style={{ fontVariationSettings: '"wght" 800, "wdth" 72', fontSize: '1.5rem' }}>
                        {record.application.applicationCode}
                      </span>
                      <StatusBadge status={record.application.status} />
                    </div>
                    <p style={{ fontSize: '0.92rem', marginTop: '0.4rem' }}>
                      Applicant: <strong>{record.application.applicantName}</strong> • Couple:{' '}
                      <strong>
                        {record.application.groomName} &amp; {record.application.brideName}
                      </strong>
                    </p>
                  </div>
                  {record.payment?.status === 'Verified' && (
                    <button type="button" className="k-btn" onClick={() => void handleOpenReceipt()}>
                      View Printable QR Receipt
                    </button>
                  )}
                </div>

                <div className="stage-bar">
                  {stages.map((label, idx) => {
                    const activeIdx = getStageIndex(record.application.status);
                    return (
                      <div
                        key={label}
                        className={`stage-step ${idx < activeIdx ? 'done' : idx === activeIdx ? 'current' : ''}`}
                      >
                        {label}
                      </div>
                    );
                  })}
                </div>

                <div
                  className="k-grid-4"
                  style={{
                    paddingTop: '0.75rem',
                    borderTop: '1.5px solid rgba(20,17,16,0.15)',
                    fontSize: '0.9rem'
                  }}
                >
                  <div>
                    <span className="k-label" style={{ opacity: 0.65 }}>
                      Date
                    </span>
                    <strong>{record.application.slotDate}</strong>
                  </div>
                  <div>
                    <span className="k-label" style={{ opacity: 0.65 }}>
                      30-Min Slot
                    </span>
                    <strong>
                      {record.application.slotStartTime} - {record.application.slotEndTime}
                    </strong>
                  </div>
                  <div>
                    <span className="k-label" style={{ opacity: 0.65 }}>
                      Guests
                    </span>
                    <strong>{record.application.guestCount} Attendees</strong>
                  </div>
                  <div>
                    <span className="k-label" style={{ opacity: 0.65 }}>
                      Rs. {record.payment?.amount ?? 1000} Fee
                    </span>
                    <strong>{record.payment?.status || 'Pending'}</strong>
                  </div>
                </div>
              </div>

              {['ApprovedPaymentPending', 'PaymentRejected'].includes(record.application.status) && (
                <div className="k-card" style={{ background: 'var(--butter)', marginTop: '1.25rem' }}>
                  <h3
                    style={{
                      fontVariationSettings: '"wght" 700, "wdth" 72',
                      textTransform: 'uppercase',
                      fontSize: '1.3rem'
                    }}
                  >
                    Submit Rs. 1,000 Booking Fee Proof
                  </h3>
                  <p style={{ fontSize: '0.9rem', margin: '0.4rem 0 1rem' }}>
                    EasyPaisa: <strong>0300-8451200</strong> • SadaPay: <strong>0321-4490811</strong>{' '}
                    • Meezan Bank: <strong>PK44 MEZN 0002 1801 0458 2910</strong> • Or Cash at Mosque
                    Office.
                  </p>
                  {record.payment?.rejectionReason && (
                    <div className="k-pill k-pill-tomato" style={{ marginBottom: '0.8rem' }}>
                      Previous proof rejected: {record.payment.rejectionReason}
                    </div>
                  )}
                  <form onSubmit={handlePaymentSubmit} className="k-grid-3">
                    <div>
                      <label className="k-label">Method</label>
                      <select
                        className="k-select"
                        style={{ background: 'var(--white)' }}
                        value={payMethod}
                        onChange={(e) =>
                          setPayMethod(
                            e.target.value as 'EasyPaisa' | 'SadaPay' | 'BankTransfer' | 'Cash'
                          )
                        }
                      >
                        <option value="EasyPaisa">EasyPaisa</option>
                        <option value="SadaPay">SadaPay</option>
                        <option value="BankTransfer">Meezan Bank Transfer</option>
                        <option value="Cash">Cash at Mosque Office</option>
                      </select>
                    </div>
                    <div>
                      <label className="k-label">Transaction Ref ID *</label>
                      <input
                        className="k-input"
                        style={{ background: 'var(--white)' }}
                        value={payRef}
                        onChange={(e) => setPayRef(e.target.value)}
                        required
                        placeholder="e.g. EP-8821904"
                      />
                    </div>
                    <div>
                      <label className="k-label">Receipt Image or PDF *</label>
                      <input
                        type="file"
                        className="k-input"
                        style={{ background: 'var(--white)', padding: '0.45rem' }}
                        accept="image/*,.pdf"
                        onChange={(e) => setPayFile(e.target.files?.[0] || null)}
                        required
                      />
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <button type="submit" className="k-btn k-btn-ink">
                        Upload Payment Proof
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {record.payment?.status === 'Verified' && (
                <div className="k-card" style={{ marginTop: '1.25rem' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.5rem',
                      marginBottom: '1rem'
                    }}
                  >
                    <div>
                      <h3
                        style={{
                          fontVariationSettings: '"wght" 700, "wdth" 72',
                          textTransform: 'uppercase',
                          fontSize: '1.3rem'
                        }}
                      >
                        Eight-Person CNIC Checklist
                      </h3>
                      <p style={{ fontSize: '0.85rem' }}>
                        Upload clear scans for all eight required persons. Files remain private to
                        authorized mosque staff.
                      </p>
                    </div>
                    <span className="k-pill k-pill-sage">
                      {record.documents.filter((d) => d.status === 'Verified').length} / 8 Verified
                    </span>
                  </div>

                  <div className="k-grid-2">
                    {record.documents.map((doc) => {
                      const meta = PERSON_LABELS[doc.personRole];
                      return (
                        <div
                          key={doc.personRole}
                          className="k-card-cream"
                          style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: '0.5rem'
                            }}
                          >
                            <div>
                              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', opacity: 0.7 }}>
                                {meta.side}
                              </div>
                              <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{meta.label}</div>
                            </div>
                            <StatusBadge status={doc.status} />
                          </div>
                          {doc.rejectionReason && (
                            <div style={{ fontSize: '0.8rem', color: 'var(--tomato)', fontWeight: 700 }}>
                              Reason: {doc.rejectionReason}
                            </div>
                          )}
                          {doc.status !== 'Verified' && (
                            <label className="k-btn k-btn-ink k-btn-sm" style={{ width: 'fit-content', cursor: 'pointer' }}>
                              {doc.status === 'Rejected' ? 'Re-upload CNIC' : 'Upload CNIC'}
                              <input
                                type="file"
                                style={{ display: 'none' }}
                                accept="image/*,.pdf"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) void handleDocUpload(doc.personRole, f);
                                }}
                              />
                            </label>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {['CertificateUploaded', 'Completed'].includes(record.application.status) && (
                <div
                  className="k-card"
                  style={{
                    background: 'var(--sage)',
                    marginTop: '1.25rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '1rem'
                  }}
                >
                  <div>
                    <h3
                      style={{
                        fontVariationSettings: '"wght" 700, "wdth" 72',
                        textTransform: 'uppercase',
                        fontSize: '1.3rem'
                      }}
                    >
                      Official Nikah Registration Certificate Ready
                    </h3>
                    <p style={{ fontSize: '0.9rem', marginTop: '0.2rem' }}>
                      Mosque staff uploaded your verified registration record.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="k-btn k-btn-ink"
                    onClick={() => void handleDownloadCertificate()}
                  >
                    Download Certificate PDF
                  </button>
                </div>
              )}

              <div className="k-card" style={{ marginTop: '1.25rem' }}>
                <h3
                  style={{
                    fontVariationSettings: '"wght" 700, "wdth" 72',
                    textTransform: 'uppercase',
                    fontSize: '1.15rem',
                    marginBottom: '0.85rem'
                  }}
                >
                  Audit &amp; Status Timeline
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {record.history.map((h) => (
                    <div
                      key={h._id}
                      style={{
                        padding: '0.65rem 0.85rem',
                        background: 'var(--cream)',
                        borderLeft: '4px solid var(--tomato)',
                        fontSize: '0.88rem'
                      }}
                    >
                      <div>
                        <strong>{h.reason || `${h.fromStatus} -> ${h.toStatus}`}</strong>
                      </div>
                      <div style={{ fontSize: '0.76rem', opacity: 0.75, marginTop: '0.2rem' }}>
                        {new Date(h.timestamp).toLocaleString()} • {h.actorRole} • {h.toStatus}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <ReceiptModal
                open={receiptOpen}
                onClose={() => setReceiptOpen(false)}
                application={record.application}
                payment={record.payment}
                receiptMeta={receiptMeta}
                onDownloadPdf={user ? () => void handleDownloadPdf() : undefined}
              />
            </>
          )}
        </div>
      </section>
    </PageShell>
  );
};
