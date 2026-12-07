import React, { useEffect, useState } from 'react';
import { PageShell } from '../components/layout/PageShell';
import { useAuth } from '../context/AuthContext';
import { useTransitionWipe } from '../context/TransitionContext';
import { bookingsApi } from '../services/bookings.api';
import { slotsApi } from '../services/slots.api';
import { SlotAvailabilityItem } from '../types/nikah.types';

function addDaysIso(days: number): string {
  const dt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return dt.toISOString().slice(0, 10);
}

function formatCnic(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 13);
  if (d.length <= 5) return d;
  if (d.length <= 12) return `${d.slice(0, 5)}-${d.slice(5)}`;
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`;
}

export const BookNikahPage: React.FC = () => {
  const { user, showToast } = useAuth();
  const { navigateWithWipe } = useTransitionWipe();

  const defaultMinDate = addDaysIso(15);
  const [selectedDate, setSelectedDate] = useState(defaultMinDate);
  const [slots, setSlots] = useState<SlotAvailabilityItem[]>([]);
  const [minAdvanceDays, setMinAdvanceDays] = useState(15);
  const [meetsAdvanceRule, setMeetsAdvanceRule] = useState(true);
  const [selectedTime, setSelectedTime] = useState('');
  const [loadingSlots, setLoadingSlots] = useState(false);

  const [guestCount, setGuestCount] = useState(30);
  const [applicantName, setApplicantName] = useState(user?.fullName || '');
  const [cnic, setCnic] = useState('');
  const [address, setAddress] = useState('');
  const [residencyType, setResidencyType] = useState<'Resident' | 'NonResident'>('Resident');
  const [mobileNumber, setMobileNumber] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [recommendedBy, setRecommendedBy] = useState('');
  const [groomName, setGroomName] = useState('');
  const [groomMaritalStatus, setGroomMaritalStatus] = useState<'Unmarried' | 'Divorced' | 'Widowed'>('Unmarried');
  const [brideName, setBrideName] = useState('');
  const [brideMaritalStatus, setBrideMaritalStatus] = useState<'Unmarried' | 'Divorced' | 'Widowed'>('Unmarried');
  const [digitalSignature, setDigitalSignature] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setApplicantName((prev) => prev || user.fullName);
      setEmail((prev) => prev || user.email);
      setMobileNumber((prev) => prev || user.phone);
    }
  }, [user]);

  useEffect(() => {
    setLoadingSlots(true);
    slotsApi
      .getAvailability(selectedDate)
      .then((res) => {
        setSlots(res.slots);
        setMinAdvanceDays(res.minAdvanceDays);
        setMeetsAdvanceRule(res.meetsAdvanceRule);
        const stillOpen = res.slots.find(
          (s) => s.startTime === selectedTime && s.status === 'Available'
        );
        if (!stillOpen) {
          const firstOpen = res.slots.find((s) => s.status === 'Available');
          setSelectedTime(firstOpen ? firstOpen.startTime : '');
        }
      })
      .catch((err) => {
        setFormError(err instanceof Error ? err.message : 'Unable to load slot availability.');
      })
      .finally(() => setLoadingSlots(false));
  }, [selectedDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!meetsAdvanceRule) {
      setFormError(`Bookings require at least ${minAdvanceDays} days advance notice.`);
      return;
    }
    if (!selectedTime) {
      setFormError('Choose an available 30-minute ceremony slot.');
      return;
    }
    if (!/^\d{5}-\d{7}-\d$/.test(cnic.trim())) {
      setFormError('Enter a valid 13-digit CNIC (XXXXX-XXXXXXX-X).');
      return;
    }
    if (!consentAccepted) {
      setFormError('Accept the 13 official mosque Nikah rules before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await bookingsApi.create({
        applicantName: applicantName.trim(),
        cnic: cnic.trim(),
        address: address.trim(),
        residencyType,
        guestCount: Number(guestCount),
        slotDate: selectedDate,
        slotStartTime: selectedTime,
        mobileNumber: mobileNumber.trim(),
        email: email.trim(),
        brideName: brideName.trim(),
        groomName: groomName.trim(),
        brideMaritalStatus,
        groomMaritalStatus,
        recommendedBy: recommendedBy.trim(),
        digitalSignature: digitalSignature.trim(),
        digitalConsentAccepted: true
      });
      showToast(`Application ${created.applicationCode} submitted. Slot held pending approval.`);
      navigateWithWipe(`/track?code=${encodeURIComponent(created.applicationCode)}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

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
                BOOK <span className="alt-word">NIKAH</span>
              </h1>
            </div>
            <p className="editorial-p" style={{ maxWidth: '28rem' }}>
              Reserve a 30-minute ceremony slot at least {minAdvanceDays} days ahead and submit your
              official application record.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="k-card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <h2
                style={{
                  fontVariationSettings: '"wght" 700, "wdth" 72',
                  fontSize: '1.8rem',
                  textTransform: 'uppercase'
                }}
              >
                1. Choose Ceremony Date &amp; 30-Minute Slot
              </h2>
              <p className="editorial-p" style={{ fontSize: '1.05rem', marginTop: '0.25rem' }}>
                Bookings require {minAdvanceDays} days advance notice. Earliest bookable date:{' '}
                {addDaysIso(minAdvanceDays)}.
              </p>
            </div>

            <div className="k-grid-2">
              <div>
                <label className="k-label" htmlFor="bDate">
                  Nikah Date *
                </label>
                <input
                  type="date"
                  id="bDate"
                  className="k-input"
                  value={selectedDate}
                  min={addDaysIso(minAdvanceDays)}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="k-label" htmlFor="bGuests">
                  Expected Guests (1 to 100) *
                </label>
                <input
                  type="number"
                  id="bGuests"
                  className="k-input"
                  min={1}
                  max={100}
                  value={guestCount}
                  onChange={(e) => setGuestCount(Number(e.target.value))}
                  required
                />
              </div>
            </div>

            {!meetsAdvanceRule && (
              <div className="k-pill k-pill-tomato" style={{ padding: '0.6rem 0.9rem' }}>
                Select {addDaysIso(minAdvanceDays)} or later to satisfy the {minAdvanceDays}-day
                advance rule.
              </div>
            )}

            <div>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  marginBottom: '0.6rem'
                }}
              >
                <span className="k-label" style={{ margin: 0 }}>
                  30-Minute Slots for {selectedDate}
                </span>
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <span className="k-pill">Available</span>
                  <span className="k-pill k-pill-butter">Held</span>
                  <span className="k-pill k-pill-sage">Confirmed</span>
                  <span className="k-pill" style={{ background: '#e3dcd0' }}>
                    Blocked
                  </span>
                </div>
              </div>

              {loadingSlots ? (
                <p>Loading 30-minute availability...</p>
              ) : (
                <div className="slot-grid">
                  {slots.map((slot) => {
                    const isSelected =
                      selectedTime === slot.startTime &&
                      slot.status === 'Available' &&
                      meetsAdvanceRule;
                    const cls =
                      slot.status === 'Available'
                        ? isSelected
                          ? 'is-selected'
                          : 'is-available'
                        : slot.status === 'Held'
                          ? 'is-held'
                          : slot.status === 'Confirmed'
                            ? 'is-confirmed'
                            : 'is-blocked';
                    const disabled = slot.status !== 'Available' || !meetsAdvanceRule;

                    return (
                      <button
                        key={slot.startTime}
                        type="button"
                        className={`slot-btn ${cls}`}
                        disabled={disabled}
                        onClick={() => setSelectedTime(slot.startTime)}
                      >
                        <div
                          style={{
                            fontVariationSettings: '"wght" 700, "wdth" 72',
                            fontSize: '0.95rem'
                          }}
                        >
                          {slot.startTime} - {slot.endTime}
                        </div>
                        <div style={{ fontSize: '0.72rem', opacity: 0.85 }}>
                          {slot.reason || slot.status}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <hr style={{ border: 'none', borderTop: '2px solid var(--ink)' }} />

            <div>
              <h2
                style={{
                  fontVariationSettings: '"wght" 700, "wdth" 72',
                  fontSize: '1.8rem',
                  textTransform: 'uppercase'
                }}
              >
                2. Applicant, Couple &amp; Consent Details
              </h2>
            </div>

            <div className="k-grid-2">
              <div>
                <label className="k-label" htmlFor="bAppName">
                  Applicant Full Name *
                </label>
                <input
                  id="bAppName"
                  className="k-input"
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  required
                  placeholder="Father or guardian name"
                />
              </div>
              <div>
                <label className="k-label" htmlFor="bCnic">
                  Applicant CNIC *
                </label>
                <input
                  id="bCnic"
                  className="k-input"
                  value={cnic}
                  onChange={(e) => setCnic(formatCnic(e.target.value))}
                  required
                  placeholder="35202-1234567-1"
                  maxLength={15}
                />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="k-label" htmlFor="bAddress">
                  Residential Address *
                </label>
                <input
                  id="bAddress"
                  className="k-input"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                  placeholder="House, Street, Sector, City"
                />
              </div>
              <div>
                <label className="k-label" htmlFor="bRes">
                  Residency Category *
                </label>
                <select
                  id="bRes"
                  className="k-select"
                  value={residencyType}
                  onChange={(e) => setResidencyType(e.target.value as 'Resident' | 'NonResident')}
                >
                  <option value="Resident">Bahria Town Resident</option>
                  <option value="NonResident">Non-Resident</option>
                </select>
              </div>
              <div>
                <label className="k-label" htmlFor="bMobile">
                  Mobile Number (WhatsApp) *
                </label>
                <input
                  id="bMobile"
                  className="k-input"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  required
                  placeholder="0300-1234567"
                />
              </div>
              <div>
                <label className="k-label" htmlFor="bEmail">
                  Email Address *
                </label>
                <input
                  type="email"
                  id="bEmail"
                  className="k-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="name@example.pk"
                />
              </div>
              <div>
                <label className="k-label" htmlFor="bRec">
                  Recommended By (Optional)
                </label>
                <input
                  id="bRec"
                  className="k-input"
                  value={recommendedBy}
                  onChange={(e) => setRecommendedBy(e.target.value)}
                  placeholder="Mosque committee member"
                />
              </div>
              <div>
                <label className="k-label" htmlFor="bGroom">
                  Groom Full Name *
                </label>
                <input
                  id="bGroom"
                  className="k-input"
                  value={groomName}
                  onChange={(e) => setGroomName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="k-label" htmlFor="bGroomStatus">
                  Groom Marital Status *
                </label>
                <select
                  id="bGroomStatus"
                  className="k-select"
                  value={groomMaritalStatus}
                  onChange={(e) =>
                    setGroomMaritalStatus(e.target.value as 'Unmarried' | 'Divorced' | 'Widowed')
                  }
                >
                  <option value="Unmarried">Unmarried</option>
                  <option value="Divorced">Divorced</option>
                  <option value="Widowed">Widowed</option>
                </select>
              </div>
              <div>
                <label className="k-label" htmlFor="bBride">
                  Bride Full Name *
                </label>
                <input
                  id="bBride"
                  className="k-input"
                  value={brideName}
                  onChange={(e) => setBrideName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="k-label" htmlFor="bBrideStatus">
                  Bride Marital Status *
                </label>
                <select
                  id="bBrideStatus"
                  className="k-select"
                  value={brideMaritalStatus}
                  onChange={(e) =>
                    setBrideMaritalStatus(e.target.value as 'Unmarried' | 'Divorced' | 'Widowed')
                  }
                >
                  <option value="Unmarried">Unmarried</option>
                  <option value="Divorced">Divorced</option>
                  <option value="Widowed">Widowed</option>
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label className="k-label" htmlFor="bSign">
                  Digital Applicant Signature (Type Full Name) *
                </label>
                <input
                  id="bSign"
                  className="k-input"
                  value={digitalSignature}
                  onChange={(e) => setDigitalSignature(e.target.value)}
                  required
                  placeholder="Type your full name to sign"
                  style={{ fontFamily: 'Playfair, serif', fontStyle: 'italic', fontSize: '1.25rem' }}
                />
              </div>
            </div>

            <label
              style={{
                display: 'flex',
                gap: '0.75rem',
                alignItems: 'flex-start',
                padding: '1rem',
                border: '2px solid var(--ink)',
                background: 'var(--cream)',
                cursor: 'pointer'
              }}
            >
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                required
                style={{
                  marginTop: '0.25rem',
                  width: '1.1rem',
                  height: '1.1rem',
                  accentColor: 'var(--tomato)'
                }}
              />
              <span style={{ fontSize: '0.9rem', lineHeight: 1.45 }}>
                I accept all 13 official Grand Jame Masjid Nikah rules, confirm mutual family
                consent, agree to pay the Rs. 1,000 booking fee after approval, and will bring
                original CNICs on ceremony day.
              </span>
            </label>

            {formError && <div style={{ color: 'var(--tomato)', fontWeight: 700 }}>{formError}</div>}

            <div>
              <button type="submit" className="k-btn" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Nikah Application & Hold Slot'}
              </button>
            </div>
          </form>
        </div>
      </section>
    </PageShell>
  );
};
