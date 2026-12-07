import React, { useEffect, useState } from 'react';
import { StatusBadge } from '../components/common/StatusBadge';
import { PageShell } from '../components/layout/PageShell';
import { useAuth } from '../context/AuthContext';
import { useTransitionWipe } from '../context/TransitionContext';
import { adminApi } from '../services/admin.api';
import { bookingsApi } from '../services/bookings.api';
import { documentsApi } from '../services/documents.api';
import { paymentsApi } from '../services/payments.api';
import { slotsApi } from '../services/slots.api';
import {
  ApplicationRecord,
  DocumentChecklistItem,
  EscalationEntry,
  IntegrationsStatusPayload,
  PaymentRecord,
  SlotAvailabilityItem,
  UserRole
} from '../types/nikah.types';

type AdminTab =
  | 'apps'
  | 'payments'
  | 'documents'
  | 'slots'
  | 'gate'
  | 'support'
  | 'integrations'
  | 'logs';

const ROLE_ALLOWED_TABS: Record<UserRole, AdminTab[]> = {
  Applicant: [],
  SuperAdmin: ['apps', 'payments', 'documents', 'slots', 'support', 'integrations', 'logs'],
  BookingAdmin: ['apps', 'slots'],
  FinanceAdmin: ['payments', 'logs'],
  DocumentAdmin: ['documents'],
  SupportAdmin: ['support', 'integrations', 'logs'],
  SecurityReception: ['gate']
};

export const AdminDashboardPage: React.FC = () => {
  const { user, loading, showToast } = useAuth();
  const { navigateWithWipe } = useTransitionWipe();

  const role = user?.role || 'Applicant';
  const allowedTabs = ROLE_ALLOWED_TABS[role] || [];
  const [activeTab, setActiveTab] = useState<AdminTab>('apps');

  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [escalations, setEscalations] = useState<EscalationEntry[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationsStatusPayload | null>(null);
  const [notifications, setNotifications] = useState<
    Array<{ _id: string; channel: string; recipient: string; templateKey: string; status: string; createdAt: string }>
  >([]);
  const [summary, setSummary] = useState<{
    totalApplications: number;
    statusCounts: Record<string, number>;
    verifiedPaymentsCount: number;
    totalCollectedPkr: number;
    openEscalations: number;
  } | null>(null);

  const [search, setSearch] = useState('');
  const [reasonInput, setReasonInput] = useState('');
  const [blockDate, setBlockDate] = useState(() => new Date(Date.now() + 18 * 86400000).toISOString().slice(0, 10));
  const [blockReason, setBlockReason] = useState('Mosque Administrative Block');
  const [daySlots, setDaySlots] = useState<SlotAvailabilityItem[]>([]);
  const [blockedList, setBlockedList] = useState<Array<{ _id: string; date: string; startTime?: string; reason: string }>>([]);

  const [selectedDocAppId, setSelectedDocAppId] = useState('');
  const [docChecklist, setDocChecklist] = useState<DocumentChecklistItem[]>([]);
  const [gateQrInput, setGateQrInput] = useState('');
  const [gateResult, setGateResult] = useState<string>('');

  useEffect(() => {
    if (allowedTabs.length > 0 && !allowedTabs.includes(activeTab)) {
      setActiveTab(allowedTabs[0]);
    }
  }, [role, allowedTabs, activeTab]);

  const refreshData = async () => {
    if (!user || user.role === 'Applicant') return;
    if (user.role !== 'SecurityReception') {
      bookingsApi.listMineOrAll().then(setApplications).catch(() => {});
    }
    if (['SuperAdmin', 'BookingAdmin', 'FinanceAdmin'].includes(user.role)) {
      adminApi.getSummary().then(setSummary).catch(() => {});
    }
    if (['SuperAdmin', 'FinanceAdmin'].includes(user.role)) {
      paymentsApi.listQueue().then(setPayments).catch(() => {});
    }
    if (['SuperAdmin', 'SupportAdmin'].includes(user.role)) {
      adminApi.listEscalations().then(setEscalations).catch(() => {});
      adminApi.getIntegrationsStatus().then(setIntegrations).catch(() => {});
    }
    if (['SuperAdmin', 'BookingAdmin', 'SupportAdmin'].includes(user.role)) {
      adminApi.listNotifications().then(setNotifications).catch(() => {});
    }
  };

  useEffect(() => {
    void refreshData();
  }, [user]);

  useEffect(() => {
    if (!user || !['SuperAdmin', 'BookingAdmin'].includes(user.role)) return;
    slotsApi.getAvailability(blockDate).then((r) => setDaySlots(r.slots)).catch(() => {});
    slotsApi.listBlocked(blockDate).then(setBlockedList).catch(() => {});
  }, [blockDate, user]);

  useEffect(() => {
    if (!selectedDocAppId) return;
    documentsApi.list(selectedDocAppId).then(setDocChecklist).catch(() => setDocChecklist([]));
  }, [selectedDocAppId]);

  if (loading) {
    return (
      <PageShell>
        <section className="portal-section">
          <div className="portal-container">Loading administration portal...</div>
        </section>
      </PageShell>
    );
  }

  if (!user || user.role === 'Applicant') {
    return (
      <PageShell>
        <section className="portal-section">
          <div className="portal-container" style={{ maxWidth: '48rem' }}>
            <div className="k-card">
              <span className="k-pill k-pill-tomato">Staff Access Required</span>
              <h1
                style={{
                  fontVariationSettings: '"wght" 800, "wdth" 72',
                  textTransform: 'uppercase',
                  fontSize: '2.2rem',
                  marginTop: '0.75rem'
                }}
              >
                Mosque Administration Portal
              </h1>
              <p className="editorial-p" style={{ marginTop: '0.6rem' }}>
                Sign in with an authorized mosque staff account (SuperAdmin, BookingAdmin,
                FinanceAdmin, DocumentAdmin, SupportAdmin, or SecurityReception).
              </p>
              <div className="k-card-cream" style={{ marginTop: '1rem', fontSize: '0.88rem', lineHeight: 1.6 }}>
                <strong>Seeded Demo Staff Accounts (Password: Password@123):</strong>
                <div>superadmin@grandjamiamasjid.pk • booking@grandjamiamasjid.pk</div>
                <div>finance@grandjamiamasjid.pk • documents@grandjamiamasjid.pk</div>
                <div>support@grandjamiamasjid.pk • security@grandjamiamasjid.pk</div>
              </div>
              <div style={{ marginTop: '1.25rem' }}>
                <button type="button" className="k-btn" onClick={() => navigateWithWipe('/login')}>
                  Go to Staff Login
                </button>
              </div>
            </div>
          </div>
        </section>
      </PageShell>
    );
  }

  const handleReviewApp = async (id: string, decision: 'approve' | 'reject' | 'request_changes') => {
    try {
      await bookingsApi.review(id, decision, reasonInput.trim() || undefined);
      showToast(`Application updated (${decision}).`);
      await refreshData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleCeremony = async (id: string, action: 'arrived' | 'conducted' | 'no_show') => {
    try {
      await bookingsApi.ceremonyStatus(id, action);
      showToast(`Ceremony status updated (${action}).`);
      await refreshData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleUploadCert = async (appId: string, file: File) => {
    try {
      await documentsApi.uploadCertificate(appId, file);
      showToast('Certificate uploaded and applicant notified.');
      await refreshData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Certificate upload failed.');
    }
  };

  const handleToggleSlotBlock = async (slot: SlotAvailabilityItem) => {
    try {
      if (slot.status === 'Blocked') {
        const match = blockedList.find((b) => b.startTime === slot.startTime);
        if (match) {
          await slotsApi.unblockSlot(match._id);
          showToast(`Unblocked ${blockDate} ${slot.startTime}.`);
        }
      } else if (slot.status === 'Available') {
        await slotsApi.blockSlot({
          date: blockDate,
          startTime: slot.startTime,
          reason: blockReason || 'Administrative Block'
        });
        showToast(`Blocked ${blockDate} ${slot.startTime}.`);
      }
      const [avail, blocks] = await Promise.all([
        slotsApi.getAvailability(blockDate),
        slotsApi.listBlocked(blockDate)
      ]);
      setDaySlots(avail.slots);
      setBlockedList(blocks);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Slot update failed.');
    }
  };

  const handleExportCsv = async () => {
    try {
      const blob = await adminApi.exportReport('csv');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'bahria_nikah_report.csv';
      a.click();
      URL.revokeObjectURL(url);
      showToast('CSV report exported and logged in audit history.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const filteredApps = applications.filter((a) =>
    `${a.applicationCode} ${a.applicantName} ${a.groomName} ${a.brideName} ${a.status}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <PageShell>
      <section className="portal-section">
        <div className="portal-container">
          <div className="portal-header">
            <div>
              <p className="eyebrow-s" style={{ color: 'var(--tomato)', marginBottom: '0.4rem' }}>
                Signed in as {user.fullName} ({user.role})
              </p>
              <h1 className="portal-heading">
                ADMIN <span className="alt-word">DESK</span>
              </h1>
            </div>
          </div>

          {summary && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(9.5rem, 1fr))',
                gap: '0.65rem',
                marginBottom: '1.25rem'
              }}
            >
              <div className="k-card-cream">
                <div className="k-label" style={{ fontSize: '0.72rem' }}>Total Apps</div>
                <strong style={{ fontSize: '1.8rem' }}>{summary.totalApplications}</strong>
              </div>
              <div className="k-card-cream">
                <div className="k-label" style={{ fontSize: '0.72rem' }}>Pending Review</div>
                <strong style={{ fontSize: '1.8rem' }}>{summary.statusCounts.PendingApproval || 0}</strong>
              </div>
              <div className="k-card-cream">
                <div className="k-label" style={{ fontSize: '0.72rem' }}>Pay Queue</div>
                <strong style={{ fontSize: '1.8rem' }}>{summary.statusCounts.PaymentProofSubmitted || 0}</strong>
              </div>
              <div className="k-card-cream">
                <div className="k-label" style={{ fontSize: '0.72rem' }}>Ready for Nikah</div>
                <strong style={{ fontSize: '1.8rem' }}>{summary.statusCounts.ReadyForNikah || 0}</strong>
              </div>
              <div className="k-card-cream">
                <div className="k-label" style={{ fontSize: '0.72rem' }}>Collected PKR</div>
                <strong style={{ fontSize: '1.8rem' }}>{summary.totalCollectedPkr}</strong>
              </div>
              <div className="k-card-cream">
                <div className="k-label" style={{ fontSize: '0.72rem' }}>Open Escalations</div>
                <strong style={{ fontSize: '1.8rem' }}>{summary.openEscalations}</strong>
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '1.25rem' }}>
            {allowedTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                className={`k-pill ${activeTab === tab ? 'k-pill-tomato' : ''}`}
                style={{ padding: '0.45rem 0.9rem', cursor: 'pointer' }}
                onClick={() => setActiveTab(tab)}
              >
                {tab === 'apps'
                  ? 'Applications & Ceremony'
                  : tab === 'payments'
                    ? 'Payments Queue'
                    : tab === 'documents'
                      ? 'Documents (8 CNICs)'
                      : tab === 'slots'
                        ? 'Slot Blocker'
                        : tab === 'gate'
                          ? 'QR Gate Scanner'
                          : tab === 'support'
                            ? 'Support Escalations'
                            : tab === 'integrations'
                              ? 'Integrations Status'
                              : 'Logs & Reports'}
              </button>
            ))}
          </div>

          {activeTab === 'apps' && (
            <>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                <input
                  className="k-input"
                  style={{ maxWidth: '24rem', background: 'var(--white)' }}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search ID, name, couple, status..."
                />
                <input
                  className="k-input"
                  style={{ maxWidth: '24rem', background: 'var(--white)' }}
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  placeholder="Reason for rejection or requested changes..."
                />
              </div>

              <div className="k-table-wrap">
                <table className="k-table">
                  <thead>
                    <tr>
                      <th>Code &amp; Status</th>
                      <th>Applicant &amp; Couple</th>
                      <th>Date / Slot</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredApps.map((a) => (
                      <tr key={a._id}>
                        <td>
                          <div><strong>{a.applicationCode}</strong></div>
                          <div style={{ marginTop: '0.25rem' }}><StatusBadge status={a.status} /></div>
                        </td>
                        <td>
                          <div><strong>{a.applicantName}</strong></div>
                          <div style={{ fontSize: '0.8rem', opacity: 0.8 }}>
                            {a.groomName} &amp; {a.brideName} • {a.guestCount} guests
                          </div>
                        </td>
                        <td>
                          <strong>{a.slotDate}</strong>
                          <br />
                          {a.slotStartTime} - {a.slotEndTime}
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                            {a.status === 'PendingApproval' && (
                              <>
                                <button type="button" className="k-btn k-btn-sage k-btn-sm" onClick={() => void handleReviewApp(a._id, 'approve')}>
                                  Approve
                                </button>
                                <button type="button" className="k-btn k-btn-white k-btn-sm" onClick={() => void handleReviewApp(a._id, 'request_changes')}>
                                  Request Changes
                                </button>
                                <button type="button" className="k-btn k-btn-sm" onClick={() => void handleReviewApp(a._id, 'reject')}>
                                  Reject
                                </button>
                              </>
                            )}
                            {a.status === 'ReadyForNikah' && !a.arrivedAt && (
                              <button type="button" className="k-btn k-btn-ink k-btn-sm" onClick={() => void handleCeremony(a._id, 'arrived')}>
                                Mark Arrived
                              </button>
                            )}
                            {a.status === 'ReadyForNikah' && (
                              <>
                                <button type="button" className="k-btn k-btn-sage k-btn-sm" onClick={() => void handleCeremony(a._id, 'conducted')}>
                                  Mark Conducted
                                </button>
                                <button type="button" className="k-btn k-btn-white k-btn-sm" onClick={() => void handleCeremony(a._id, 'no_show')}>
                                  No-Show
                                </button>
                              </>
                            )}
                            {a.status === 'CertificatePending' && (
                              <label className="k-btn k-btn-sm" style={{ cursor: 'pointer' }}>
                                Upload Certificate
                                <input
                                  type="file"
                                  style={{ display: 'none' }}
                                  accept="image/*,.pdf"
                                  onChange={(e) => {
                                    const f = e.target.files?.[0];
                                    if (f) void handleUploadCert(a._id, f);
                                  }}
                                />
                              </label>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {activeTab === 'payments' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <input
                className="k-input"
                style={{ maxWidth: '26rem', background: 'var(--white)' }}
                value={reasonInput}
                onChange={(e) => setReasonInput(e.target.value)}
                placeholder="Rejection reason if declining proof..."
              />
              {payments.map((p) => {
                const appInfo = typeof p.applicationId === 'object' ? p.applicationId : null;
                return (
                  <div
                    key={p._id}
                    className="k-card"
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}
                  >
                    <div>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <strong>{appInfo?.applicationCode || String(p.applicationId)}</strong>
                        <StatusBadge status={p.status} />
                      </div>
                      <div style={{ fontSize: '0.9rem', marginTop: '0.3rem' }}>
                        {appInfo?.applicantName || ''} • Method: <strong>{p.method || 'Pending'}</strong> • Ref:{' '}
                        <strong>{p.transactionRef || 'None'}</strong>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                      {p.status === 'Submitted' && (
                        <>
                          <button
                            type="button"
                            className="k-btn k-btn-sage k-btn-sm"
                            onClick={() =>
                              void paymentsApi.verify(p._id).then(() => {
                                showToast('Payment verified and QR receipt issued.');
                                return refreshData();
                              })
                            }
                          >
                            Verify Payment
                          </button>
                          <button
                            type="button"
                            className="k-btn k-btn-sm"
                            onClick={() =>
                              void paymentsApi
                                .reject(p._id, reasonInput.trim() || 'Transaction reference not found.')
                                .then(() => {
                                  showToast('Payment proof rejected.');
                                  return refreshData();
                                })
                            }
                          >
                            Reject Proof
                          </button>
                        </>
                      )}
                      {p.status === 'Pending' && appInfo && (
                        <button
                          type="button"
                          className="k-btn k-btn-ink k-btn-sm"
                          onClick={() =>
                            void paymentsApi.recordCash(appInfo._id).then(() => {
                              showToast('Cash Rs. 1,000 recorded and receipt issued.');
                              return refreshData();
                            })
                          }
                        >
                          Record Cash Rs. 1,000
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="k-card">
              <div className="k-grid-2" style={{ marginBottom: '1rem' }}>
                <div>
                  <label className="k-label">Select Application</label>
                  <select
                    className="k-select"
                    value={selectedDocAppId}
                    onChange={(e) => setSelectedDocAppId(e.target.value)}
                  >
                    <option value="">Choose application...</option>
                    {applications.map((a) => (
                      <option key={a._id} value={a._id}>
                        {a.applicationCode} — {a.groomName} &amp; {a.brideName} ({a.status})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="k-label">Rejection Reason (if rejecting CNIC)</label>
                  <input
                    className="k-input"
                    value={reasonInput}
                    onChange={(e) => setReasonInput(e.target.value)}
                    placeholder="Unclear scan, upload clear front and back"
                  />
                </div>
              </div>

              {docChecklist.length > 0 && (
                <div className="k-grid-4">
                  {docChecklist.map((doc) => (
                    <div key={doc._id} className="k-card-cream" style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>{doc.personRole}</div>
                      <StatusBadge status={doc.status} />
                      {doc.status !== 'Missing' && (
                        <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                          <button
                            type="button"
                            className="k-btn k-btn-white k-btn-sm"
                            onClick={() =>
                              void documentsApi.getSignedUrl(doc._id).then((res) => {
                                window.open(res.url, '_blank', 'noopener');
                              })
                            }
                          >
                            View Signed
                          </button>
                          {doc.status !== 'Verified' && (
                            <>
                              <button
                                type="button"
                                className="k-btn k-btn-sage k-btn-sm"
                                onClick={() =>
                                  void documentsApi.review(doc._id, 'Verified').then(() => {
                                    showToast(`${doc.personRole} verified.`);
                                    return documentsApi.list(selectedDocAppId).then(setDocChecklist);
                                  })
                                }
                              >
                                Verify
                              </button>
                              <button
                                type="button"
                                className="k-btn k-btn-sm"
                                onClick={() =>
                                  void documentsApi
                                    .review(doc._id, 'Rejected', reasonInput.trim() || 'Unclear scan')
                                    .then(() => {
                                      showToast(`${doc.personRole} rejected.`);
                                      return documentsApi.list(selectedDocAppId).then(setDocChecklist);
                                    })
                                }
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'slots' && (
            <div className="k-card">
              <div className="k-grid-2" style={{ marginBottom: '1rem' }}>
                <div>
                  <label className="k-label">Select Date to Manage</label>
                  <input
                    type="date"
                    className="k-input"
                    value={blockDate}
                    onChange={(e) => setBlockDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="k-label">Block Reason</label>
                  <input
                    className="k-input"
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                  />
                </div>
              </div>
              <div className="slot-grid">
                {daySlots.map((slot) => (
                  <button
                    key={slot.startTime}
                    type="button"
                    className={`slot-btn ${
                      slot.status === 'Blocked'
                        ? 'is-blocked'
                        : slot.status === 'Available'
                          ? 'is-available'
                          : 'is-confirmed'
                    }`}
                    onClick={() => void handleToggleSlotBlock(slot)}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                      {slot.startTime} - {slot.endTime}
                    </div>
                    <div style={{ fontSize: '0.72rem' }}>
                      {slot.status === 'Blocked'
                        ? 'Click to Unblock'
                        : slot.status === 'Available'
                          ? 'Click to Block'
                          : slot.status}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'gate' && (
            <div className="k-card" style={{ maxWidth: '42rem' }}>
              <h2 style={{ fontVariationSettings: '"wght" 700, "wdth" 72', fontSize: '1.5rem', textTransform: 'uppercase' }}>
                QR Gate Pass Verification
              </h2>
              <p style={{ fontSize: '0.88rem', margin: '0.4rem 0 1rem' }}>
                Verify an applicant's QR token. Only booking date, slot, name, and guest count appear.
              </p>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                <input
                  className="k-input"
                  value={gateQrInput}
                  onChange={(e) => setGateQrInput(e.target.value)}
                  placeholder="Paste QR token..."
                />
                <button
                  type="button"
                  className="k-btn k-btn-ink"
                  onClick={() =>
                    void paymentsApi
                      .verifyQrToken(gateQrInput.trim())
                      .then((r) => setGateResult(`${r.valid ? 'VALID' : 'INVALID'}: ${r.applicationCode} | ${r.slotDate} ${r.slotStartTime} | ${r.guestCount} guests`))
                      .catch((e) => setGateResult(e instanceof Error ? e.message : 'Invalid token'))
                  }
                >
                  Verify
                </button>
              </div>
              {gateResult && <div className="k-card-cream">{gateResult}</div>}
            </div>
          )}

          {activeTab === 'support' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {escalations.map((esc) => (
                <div
                  key={esc._id}
                  className="k-card"
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}
                >
                  <div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <strong>{esc.applicationCode || esc.userName || 'Visitor'}</strong>
                      <StatusBadge status={esc.status} />
                      <span style={{ fontSize: '0.78rem', opacity: 0.7 }}>
                        {new Date(esc.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.95rem', marginTop: '0.3rem' }}>{esc.userQuestion}</div>
                  </div>
                  {esc.status !== 'Resolved' && (
                    <button
                      type="button"
                      className="k-btn k-btn-sage k-btn-sm"
                      onClick={() =>
                        void adminApi.resolveEscalation(esc._id).then(() => {
                          showToast('Escalation resolved.');
                          return refreshData();
                        })
                      }
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'integrations' && integrations && (
            <div className="k-grid-3">
              {(
                [
                  { key: 'chatwoot', title: 'Chatwoot Support Inbox', info: integrations.providers.chatwoot },
                  { key: 'n8n', title: 'n8n Workflow Automation', info: integrations.providers.n8n },
                  { key: 'vchat', title: 'vChat WhatsApp Business', info: integrations.providers.vchat }
                ] as const
              ).map((item) => (
                <div key={item.key} className="k-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                      <h3 style={{ fontVariationSettings: '"wght" 700, "wdth" 72', textTransform: 'uppercase', fontSize: '1.15rem' }}>
                        {item.title}
                      </h3>
                      <span className={`k-pill ${item.info.configured ? 'k-pill-sage' : 'k-pill-butter'}`}>
                        {item.info.configured ? 'Live Key Active' : 'Mock Mode'}
                      </span>
                    </div>
                    <p style={{ fontSize: '0.84rem', marginTop: '0.45rem', opacity: 0.8 }}>
                      Enabled: {String(item.info.enabled)} • Configured: {String(item.info.configured)}
                    </p>
                  </div>
                  {user.role === 'SuperAdmin' && (
                    <button
                      type="button"
                      className="k-btn k-btn-ink k-btn-sm"
                      onClick={() =>
                        void adminApi
                          .testIntegrationProvider(item.key)
                          .then(() => showToast(`${item.key} adapter test succeeded.`))
                          .catch((err) => showToast(err instanceof Error ? err.message : 'Test failed.'))
                      }
                    >
                      Test {item.key}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'logs' && (
            <div>
              <div
                className="k-card"
                style={{
                  marginBottom: '1.25rem',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '1rem'
                }}
              >
                <div>
                  <h2 style={{ fontVariationSettings: '"wght" 700, "wdth" 72', textTransform: 'uppercase' }}>
                    Reports &amp; Notification Logs
                  </h2>
                  <p style={{ fontSize: '0.88rem', marginTop: '0.25rem' }}>
                    CSV exports write an audited entry to Application History.
                  </p>
                </div>
                <button type="button" className="k-btn k-btn-ink" onClick={() => void handleExportCsv()}>
                  Download CSV Report
                </button>
              </div>

              <div className="k-table-wrap">
                <table className="k-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Channel</th>
                      <th>Recipient</th>
                      <th>Template</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {notifications.map((n) => (
                      <tr key={n._id}>
                        <td>{new Date(n.createdAt).toLocaleString()}</td>
                        <td>{n.channel}</td>
                        <td>{n.recipient}</td>
                        <td>{n.templateKey}</td>
                        <td><StatusBadge status={n.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>
    </PageShell>
  );
};
