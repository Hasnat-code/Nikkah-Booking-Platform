import React, { useRef, useState } from 'react';
import { MASJID_PHOTOS } from '../constants/masjidPhotos';
import { useTransitionWipe } from '../context/TransitionContext';
import { useHomeGsapAnimations } from '../hooks/useGsapAnimations';
import { MasjidPhoto } from '../components/common/MasjidPhoto';
import { PageShell } from '../components/layout/PageShell';
import { DrawUnderlineLink } from '../components/motion/DrawUnderlineLink';

const STAGE_MODALS = [
  {
    title: 'MAIN NIKAH HALL',
    badge: 'Step 01 • Venue & Arrangements',
    body: 'Grand Jame Masjid hosts the groom, male family members, witnesses, and the authorized Khateeb inside the main prayer hall. The bride and female guests assemble in the dedicated first-floor ladies section with full privacy.',
    bullets: [
      'Only the authorized Khateeb or designated Imam conducts the Nikah.',
      'No food, drinks, flower petals, or decorative items enter the mosque hall.',
      'Joint photography of the bride and groom is prohibited inside the mosque.'
    ],
    route: '/rules',
    cta: 'Read All 13 Mosque Rules'
  },
  {
    title: '15-DAY SLOT LOCK',
    badge: 'Step 02 • Advance Scheduling',
    body: 'Applicants reserve a 30-minute ceremony slot at least 15 days before the Nikah date. Submitting an application places the slot on a temporary hold so no other family can double-book the same time.',
    bullets: [
      'Book at least 15 days before your preferred ceremony date.',
      'Mosque administrators block Jummah and maintenance slots in real time.',
      'Rejected or cancelled applications release their slot immediately.'
    ],
    route: '/book',
    cta: 'Open Slot Calendar'
  },
  {
    title: 'RS 1,000 QR PASS',
    badge: 'Step 03 • Payment & Gate Receipt',
    body: 'After Booking Admin approves your application, you pay the Rs. 1,000 mosque fee through EasyPaisa, SadaPay, bank transfer, or cash at the office, then upload your transaction proof.',
    bullets: [
      'Finance Admin verifies the payment and issues an official booking reference.',
      'Your printable PDF receipt includes a QR pass containing only your booking token.',
      'Present the pass at the Bahria Town security gate according to security policy.'
    ],
    route: '/track',
    cta: 'Track & Upload Payment'
  },
  {
    title: 'EIGHT CNIC FILES',
    badge: 'Step 04 • Identity Verification',
    body: 'Families upload eight identity card copies: four from the groom side and four from the bride side. Document Admin verifies each file individually and flags unclear scans for re-upload.',
    bullets: [
      'Groom side: Groom, Father, Witness 1, Witness 2.',
      'Bride side: Bride, Father or Wali, Witness 1, Witness 2.',
      'Parents bring all original CNICs on the ceremony day.'
    ],
    route: '/track',
    cta: 'Inspect 8-CNIC Checklist'
  },
  {
    title: 'OFFICIAL CERTIFICATE',
    badge: 'Step 05 • Ceremony & Registration',
    body: 'After the Khateeb conducts the Nikah, mosque staff process the registration record and upload the verified certificate to your tracking portal, usually within 3 to 4 working days.',
    bullets: [
      'Contact the Khateeb office several days ahead regarding Nikah Nama papers.',
      'Mosque staff notify you by email and WhatsApp once the certificate is ready.',
      'Download and print your verified record from the Track Application page.'
    ],
    route: '/track',
    cta: 'Track Certificate'
  }
];

const HERO_SLIDES = [
  { src: MASJID_PHOTOS.courtyard, alt: 'Grand Jamia Mosque courtyard', slot: 'Mosque Courtyard' },
  { src: MASJID_PHOTOS.dome, alt: 'Bahria Grand Masjid dome', slot: 'Central Dome' },
  { src: MASJID_PHOTOS.fountains, alt: 'Grand Jamia Mosque fountains', slot: 'Fountain Plaza' },
  { src: MASJID_PHOTOS.outside, alt: 'Bahria Town Mosque outside', slot: 'Outer Archways' },
  { src: MASJID_PHOTOS.minarets, alt: 'Grand Jamia Mosque in Lahore', slot: 'Minarets' },
  { src: MASJID_PHOTOS.facade, alt: 'Grand Jamia Mosque facade', slot: 'Brick Facade' },
  { src: MASJID_PHOTOS.evening, alt: 'The Grand Mosque Lahore', slot: 'Evening View' },
  { src: MASJID_PHOTOS.dusk, alt: 'Bahria Town Mosque dusk', slot: 'Dusk Courtyard' }
];

const STACK_CARDS = [
  { title: 'MAIN NIKAH HALL', bg: 'var(--tomato)', img: MASJID_PHOTOS.courtyard },
  { title: '15-DAY SLOT LOCK', bg: 'var(--sky)', img: MASJID_PHOTOS.dome },
  { title: 'RS 1,000 QR PASS', bg: 'var(--butter)', img: MASJID_PHOTOS.fountains },
  { title: 'EIGHT CNIC FILES', bg: 'var(--sage)', img: MASJID_PHOTOS.minarets },
  { title: 'OFFICIAL CERTIFICATE', bg: 'var(--pink)', img: MASJID_PHOTOS.outside }
];

const SANCTUARY_PHOTOS = [
  { side: 'left', parity: 'is-odd', speed: '1', pos: { left: '2.5vw', top: '3%', width: '14rem', transform: 'rotate(-4deg)' }, img: MASJID_PHOTOS.courtyard, slot: '15 Days Rule', sticker: '15 Days', rot: '-7deg' },
  { side: 'left', parity: 'is-even', speed: '0.6', pos: { left: '21vw', top: '19%', width: '11rem', transform: 'rotate(3deg)' }, img: MASJID_PHOTOS.dome, slot: 'Main Courtyard', tag: 'MAIN COURTYARD' },
  { side: 'left', parity: 'is-odd', speed: '1.3', pos: { left: '3vw', top: '33%', width: '13rem', transform: 'rotate(5deg)' }, img: MASJID_PHOTOS.fountains, slot: 'Rs 1000 Fee', sticker: 'Rs 1000', rot: '4deg' },
  { side: 'left', parity: 'is-even', speed: '0.8', pos: { left: '23vw', top: '49%', width: '13.5rem', transform: 'rotate(-3deg)' }, img: MASJID_PHOTOS.outside, slot: '8 CNICs', sticker: '8 CNICs', rot: '-5deg' },
  { side: 'left', parity: 'is-odd', speed: '1.15', pos: { left: '2vw', top: '64%', width: '11.5rem', transform: 'rotate(-6deg)' }, img: MASJID_PHOTOS.minarets, slot: 'Separate Halls', tag: 'SEPARATE HALLS' },
  { side: 'left', parity: 'is-even', speed: '0.7', pos: { left: '20vw', top: '79%', width: '14rem', transform: 'rotate(4deg)' }, img: MASJID_PHOTOS.facade, slot: '30 Mins', sticker: '30 Mins', rot: '6deg' },
  { side: 'right', parity: 'is-odd', speed: '0.75', pos: { right: '3vw', top: '2%', width: '13.5rem', transform: 'rotate(4deg)' }, img: MASJID_PHOTOS.lahoreWide, slot: 'No Food', sticker: 'No Food', rot: '5deg' },
  { side: 'right', parity: 'is-even', speed: '1.25', pos: { right: '22vw', top: '17%', width: '11rem', transform: 'rotate(-5deg)' }, img: MASJID_PHOTOS.plaza, slot: 'Fountain Plaza', tag: 'FOUNTAIN PLAZA' },
  { side: 'right', parity: 'is-odd', speed: '0.9', pos: { right: '2.5vw', top: '32%', width: '14rem', transform: 'rotate(-3deg)' }, img: MASJID_PHOTOS.evening, slot: 'QR Pass', sticker: 'QR Pass', rot: '-6deg' },
  { side: 'right', parity: 'is-even', speed: '1.4', pos: { right: '23vw', top: '48%', width: '13rem', transform: 'rotate(5deg)' }, img: MASJID_PHOTOS.dusk, slot: 'Modest Dress', sticker: 'Modest', rot: '4deg' },
  { side: 'right', parity: 'is-odd', speed: '0.65', pos: { right: '3vw', top: '63%', width: '11.5rem', transform: 'rotate(6deg)' }, img: MASJID_PHOTOS.khateeb, slot: 'Khateeb Office', tag: 'KHATEEB OFFICE' },
  { side: 'right', parity: 'is-even', speed: '1.05', pos: { right: '20vw', top: '78%', width: '14rem', transform: 'rotate(-4deg)' }, img: MASJID_PHOTOS.pakistan, slot: 'Wali OK', sticker: 'Wali OK', rot: '-4deg' }
];

export const HomePage: React.FC = () => {
  const homeRef = useRef<HTMLDivElement | null>(null);
  const { navigateWithWipe } = useTransitionWipe();
  const [stageModalIdx, setStageModalIdx] = useState<number | null>(null);

  useHomeGsapAnimations(homeRef);

  const activeModal = stageModalIdx !== null ? STAGE_MODALS[stageModalIdx] : null;

  return (
    <PageShell>
      <div ref={homeRef}>
        {/* SECTION 1: HERO */}
        <section className="hero-section" id="hero" data-cursor-cards data-threshold="300">
          <div className="hero-bg">
            <MasjidPhoto
              src={MASJID_PHOTOS.heroMain}
              alt="Grand Jamia Mosque Bahria Town Lahore exterior"
              slotName="Grand Jamia Mosque Hero"
              loading="eager"
            />
            <div className="hero-scrim" />
          </div>

          <div className="hero-cursor-card" id="heroCursorCard">
            <div className="hero-cursor-media" id="heroCursorMedia">
              {HERO_SLIDES.map((s, idx) => (
                <div key={s.slot} className={`hero-cursor-slide ${idx === 0 ? 'on' : ''}`}>
                  <MasjidPhoto src={s.src} alt={s.alt} slotName={s.slot} loading="eager" />
                </div>
              ))}
            </div>
          </div>

          <div className="hero-content">
            <h1
              className="type-hero"
              data-text-reveal="chars"
              data-font-weight-hover
              data-rest="700"
              data-near="200"
              data-radius="400"
            >
              SACRED VOWS
              <br />
              MADE{' '}
              <span
                className="alt-word"
                data-font-weight-hover
                data-rest="300"
                data-near="800"
                data-radius="400"
              >
                OFFICIAL
              </span>
            </h1>

            <button
              type="button"
              className="hero-cta-link"
              onClick={() => navigateWithWipe('/book')}
            >
              <DrawUnderlineLink to="/book" className="hero-cta-text" always asSpan>
                Book your Nikah slot
              </DrawUnderlineLink>
              <span className="hero-arrow-box" aria-hidden="true">
                <span className="hero-arrow-track">
                  <span className="hero-arrow-copy">
                    <svg viewBox="0 0 14 13">
                      <path d="M12.94 5.7 9.95 8 6.9 10.37l.84 1.86V0h-2.55v12.23l.85-1.86L3 8 0 5.7V9.05l6.47 4.95 6.47-4.95z" />
                    </svg>
                  </span>
                  <span className="hero-arrow-copy">
                    <svg viewBox="0 0 14 13">
                      <path d="M12.94 5.7 9.95 8 6.9 10.37l.84 1.86V0h-2.55v12.23l.85-1.86L3 8 0 5.7V9.05l6.47 4.95 6.47-4.95z" />
                    </svg>
                  </span>
                </span>
              </span>
            </button>
          </div>

          <div className="hero-marquee" id="heroMarquee" aria-hidden="true">
            <div className="marquee-scroll-wrap" id="marqueeWrap">
              <div className="marquee-collection" id="marqueeCollection">
                <div className="marquee-item"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"><rect x="22" y="22" width="56" height="56" /><rect x="22" y="22" width="56" height="56" transform="rotate(45 50 50)" /></svg></div>
                <div className="marquee-item"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"><path d="M20 82V48C20 26 50 14 50 14C50 14 80 26 80 48V82H20Z" /><line x1="50" y1="14" x2="50" y2="82" /></svg></div>
                <div className="marquee-item"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"><path d="M64 20A32 32 0 1 0 78 68A24 24 0 1 1 64 20Z" /><line x1="72" y1="28" x2="84" y2="28" /><line x1="78" y1="22" x2="78" y2="34" /></svg></div>
                <div className="marquee-item"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="5"><polygon points="50,12 68,36 50,60 32,36" /><polygon points="50,40 68,64 50,88 32,64" /><polygon points="22,50 40,32 58,50 40,68" /><polygon points="42,50 60,32 78,50 60,68" /></svg></div>
                <div className="marquee-item"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"><path d="M26 84V34L34 18L42 34V84" /><path d="M58 84V34L66 18L74 34V84" /><line x1="16" y1="84" x2="84" y2="84" /></svg></div>
                <div className="marquee-item"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="5"><circle cx="50" cy="50" r="32" /><circle cx="50" cy="50" r="14" /><line x1="50" y1="10" x2="50" y2="90" /><line x1="10" y1="50" x2="90" y2="50" /></svg></div>
                <div className="marquee-item"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round"><polygon points="50,10 60,40 90,50 60,60 50,90 40,60 10,50 40,40" /></svg></div>
                <div className="marquee-item"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round"><polygon points="32,16 68,16 84,32 84,68 68,84 32,84 16,68 16,32" /><line x1="32" y1="32" x2="68" y2="68" /><line x1="68" y1="32" x2="32" y2="68" /></svg></div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: PINNED 3D CARD STACK (#stages) */}
        <section className="stages-section" id="stages" data-featured-stack>
          <div className="stages-pin" id="stagesPin">
            <div className="stages-left" data-scroll-reveal-group>
              <p className="eyebrow-s" data-scroll-reveal="lines">
                Reserve your date, verify your payment, and receive your certificate in one digital
                record.
              </p>
              <h2
                className="type-section"
                data-scroll-reveal="chars"
                data-font-weight-hover
                data-rest="700"
                data-near="200"
                data-radius="400"
              >
                NIKAH
                <br />
                <span
                  className="alt-word"
                  data-font-weight-hover
                  data-rest="300"
                  data-near="800"
                  data-radius="400"
                >
                  STAGES
                </span>
              </h2>
            </div>

            <div className="stages-right">
              <div className="stack-root" id="stackRoot">
                {STACK_CARDS.map((card, idx) => (
                  <div key={card.title} className="stack-slide">
                    <div
                      className="stack-card"
                      style={{ background: card.bg }}
                      data-cursor-marquee-text="Open details →"
                      onClick={() => setStageModalIdx(idx)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') setStageModalIdx(idx);
                      }}
                    >
                      <div className="stack-card-media">
                        <MasjidPhoto src={card.img} alt={card.title} slotName={card.title} />
                      </div>
                      <div className="stack-card-grad" />
                      <div className="stack-card-title">{card.title}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="stages-badge" id="stagesBadge" aria-hidden="true">
                <svg viewBox="0 0 200 200">
                  <circle cx="100" cy="100" r="98" fill="#ef4a23" />
                  <defs>
                    <path
                      id="badgeCirclePath"
                      d="M 100, 100 m -70, 0 a 70,70 0 1,1 140,0 a 70,70 0 1,1 -140,0"
                    />
                  </defs>
                  <text
                    fill="#faf3e4"
                    fontFamily="Archivo, sans-serif"
                    fontSize="22"
                    fontWeight="800"
                    style={{ fontVariationSettings: "'wght' 800, 'wdth' 80" }}
                  >
                    <textPath href="#badgeCirclePath" textLength="436" lengthAdjust="spacing">
                      APPLY · PAY · UPLOAD · ATTEND ·
                    </textPath>
                  </text>
                  <circle cx="100" cy="100" r="17" fill="none" stroke="#faf3e4" strokeWidth="5" />
                  <g stroke="#faf3e4" strokeWidth="5" strokeLinecap="round">
                    <line x1="100" y1="68" x2="100" y2="76" />
                    <line x1="100" y1="124" x2="100" y2="132" />
                    <line x1="68" y1="100" x2="76" y2="100" />
                    <line x1="124" y1="100" x2="132" y2="100" />
                    <line x1="77" y1="77" x2="83" y2="83" />
                    <line x1="117" y1="117" x2="123" y2="123" />
                    <line x1="123" y1="77" x2="117" y2="83" />
                    <line x1="83" y1="117" x2="77" y2="123" />
                  </g>
                </svg>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: DARK SANCTUARY PARALLAX (#sanctuary) */}
        <section className="sanctuary-section" id="sanctuary" data-page-theme="dark">
          <div className="sanctuary-sticky">
            <div className="sanctuary-title-wrap" data-scroll-reveal-group>
              <div className="sanctuary-stamp" data-momentum-target aria-hidden="true">
                <svg viewBox="0 0 220 130">
                  <ellipse
                    cx="110"
                    cy="65"
                    rx="102"
                    ry="56"
                    fill="#faf3e4"
                    stroke="#ef4a23"
                    strokeWidth="10"
                  />
                  <text
                    x="110"
                    y="80"
                    textAnchor="middle"
                    fill="#ef4a23"
                    fontFamily="Yellowtail, cursive"
                    fontSize="54"
                    transform="rotate(-8 110 65)"
                  >
                    Lahore
                  </text>
                </svg>
              </div>

              <p className="eyebrow-m" data-scroll-reveal="lines">
                Sanctity and etiquette inside the mosque
              </p>
              <h2
                className="type-team"
                data-scroll-reveal="chars"
                data-font-weight-hover
                data-rest="700"
                data-near="200"
                data-radius="400"
              >
                <span
                  className="alt-word"
                  data-font-weight-hover
                  data-rest="300"
                  data-near="800"
                  data-radius="400"
                >
                  RESPECT
                </span>{' '}
                THE{' '}
                <span
                  className="alt-word"
                  data-font-weight-hover
                  data-rest="300"
                  data-near="800"
                  data-radius="400"
                >
                  SANCTUARY
                </span>
              </h2>
              <p className="editorial-p" data-scroll-reveal="element">
                Parents submit the application together. Families wear modest dress, keep prayer
                halls clean, observe separate seating, and bring original CNICs.
              </p>
            </div>
          </div>

          <div className="sanctuary-photos" id="sanctuaryPhotos">
            {SANCTUARY_PHOTOS.map((p) => (
              <div
                key={p.slot}
                className={`sanctuary-photo ${p.parity}`}
                data-side={p.side}
                data-speed={p.speed}
                data-momentum-target
                style={p.pos}
              >
                <div className="sanctuary-photo-frame">
                  <MasjidPhoto src={p.img} alt={p.slot} slotName={p.slot} />
                </div>
                {p.sticker && (
                  <span
                    className="sticker-name"
                    style={{ '--sticker-rot': p.rot } as React.CSSProperties}
                  >
                    {p.sticker}
                  </span>
                )}
                {p.tag && <span className="caption-tag">{p.tag}</span>}
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 4: DEDICATED PORTAL GATEWAY */}
        <section className="portal-section" style={{ borderTop: '2px solid var(--ink)', minHeight: 'auto' }}>
          <div className="portal-container">
            <div className="portal-header">
              <div>
                <p className="eyebrow-s" style={{ color: 'var(--tomato)', marginBottom: '0.4rem' }}>
                  Grand Jame Masjid Bahria Town Lahore
                </p>
                <h2 className="portal-heading">
                  NIKAH <span className="alt-word">PORTAL</span>
                </h2>
              </div>
              <p className="editorial-p" style={{ maxWidth: '28rem' }}>
                Select a portal desk to book your 30-minute ceremony slot, track verification and
                payment status, review official mosque rules, or open administration.
              </p>
            </div>

            <div className="k-grid-4">
              <div className="k-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', justifyContent: 'space-between' }}>
                <div>
                  <span className="k-pill k-pill-tomato">Step 01</span>
                  <h3 style={{ fontVariationSettings: '"wght" 700, "wdth" 72', textTransform: 'uppercase', marginTop: '0.6rem', fontSize: '1.4rem' }}>
                    Book Nikah
                  </h3>
                  <p style={{ fontSize: '0.9rem', marginTop: '0.4rem', lineHeight: 1.45 }}>
                    Pick a 30-minute slot at least 15 days ahead and submit the official application.
                  </p>
                </div>
                <button type="button" className="k-btn" onClick={() => navigateWithWipe('/book')}>
                  Open Calendar
                </button>
              </div>

              <div className="k-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', justifyContent: 'space-between' }}>
                <div>
                  <span className="k-pill k-pill-sky">Step 02</span>
                  <h3 style={{ fontVariationSettings: '"wght" 700, "wdth" 72', textTransform: 'uppercase', marginTop: '0.6rem', fontSize: '1.4rem' }}>
                    Track Record
                  </h3>
                  <p style={{ fontSize: '0.9rem', marginTop: '0.4rem', lineHeight: 1.45 }}>
                    Upload Rs. 1,000 fee proof, 8 CNIC copies, and download your QR pass or certificate.
                  </p>
                </div>
                <button type="button" className="k-btn k-btn-ink" onClick={() => navigateWithWipe('/track')}>
                  Track Status
                </button>
              </div>

              <div className="k-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', justifyContent: 'space-between' }}>
                <div>
                  <span className="k-pill k-pill-butter">Policy</span>
                  <h3 style={{ fontVariationSettings: '"wght" 700, "wdth" 72', textTransform: 'uppercase', marginTop: '0.6rem', fontSize: '1.4rem' }}>
                    Rules &amp; FAQs
                  </h3>
                  <p style={{ fontSize: '0.9rem', marginTop: '0.4rem', lineHeight: 1.45 }}>
                    Read the 13 official mosque Nikah instructions in English and Urdu.
                  </p>
                </div>
                <button type="button" className="k-btn k-btn-white" onClick={() => navigateWithWipe('/rules')}>
                  Read Rules
                </button>
              </div>

              <div className="k-card" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', justifyContent: 'space-between' }}>
                <div>
                  <span className="k-pill k-pill-sage">Staff</span>
                  <h3 style={{ fontVariationSettings: '"wght" 700, "wdth" 72', textTransform: 'uppercase', marginTop: '0.6rem', fontSize: '1.4rem' }}>
                    Admin Desk
                  </h3>
                  <p style={{ fontSize: '0.9rem', marginTop: '0.4rem', lineHeight: 1.45 }}>
                    Manage approvals, fee proofs, 8-CNIC checks, blocked slots, and integrations.
                  </p>
                </div>
                <button type="button" className="k-btn k-btn-sage" onClick={() => navigateWithWipe('/admin')}>
                  Open Admin
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Stage Details Modal */}
      {activeModal && (
        <div
          className="k-modal-backdrop open"
          onClick={(e) => {
            if (e.target === e.currentTarget) setStageModalIdx(null);
          }}
        >
          <div className="k-modal">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
              <span className="k-pill k-pill-tomato">{activeModal.badge}</span>
              <button
                type="button"
                onClick={() => setStageModalIdx(null)}
                style={{ fontSize: '1.6rem', lineHeight: 1 }}
              >
                &times;
              </button>
            </div>
            <h3
              style={{
                fontVariationSettings: '"wght" 800, "wdth" 72',
                fontSize: '2.4rem',
                textTransform: 'uppercase',
                margin: '0.75rem 0 0.5rem'
              }}
            >
              {activeModal.title}
            </h3>
            <p className="editorial-p" style={{ marginBottom: '1.1rem' }}>
              {activeModal.body}
            </p>
            <ul
              style={{
                paddingLeft: '1.25rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.45rem',
                fontSize: '0.95rem',
                marginBottom: '1.5rem'
              }}
            >
              {activeModal.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="k-btn k-btn-white"
                onClick={() => setStageModalIdx(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="k-btn"
                onClick={() => {
                  const target = activeModal.route;
                  setStageModalIdx(null);
                  navigateWithWipe(target);
                }}
              >
                {activeModal.cta}
              </button>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  );
};
