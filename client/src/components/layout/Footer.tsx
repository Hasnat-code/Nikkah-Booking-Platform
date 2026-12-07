import React from 'react';
import { MASJID_PHOTOS } from '../../constants/masjidPhotos';
import { useTransitionWipe } from '../../context/TransitionContext';
import { MasjidPhoto } from '../common/MasjidPhoto';
import { DrawUnderlineLink } from '../motion/DrawUnderlineLink';

interface FooterProps {
  onOpenAssistant: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenAssistant }) => {
  const { navigateWithWipe } = useTransitionWipe();

  return (
    <footer className="site-footer">
      <MasjidPhoto
        className="footer-photo"
        src={MASJID_PHOTOS.heroMain}
        alt="Grand Jamia Mosque Bahria Town Lahore"
        slotName="Grand Jamia Mosque Footer"
      />
      <div className="footer-veil" aria-hidden="true" />
      <div className="footer-wordmark" aria-hidden="true">
        BAHRIA
      </div>

      <div className="footer-content">
        <div className="footer-column footer-brand">
          <div className="footer-lockup">
            <span className="footer-dome" aria-hidden="true">
              <svg viewBox="0 0 36 36" fill="none">
                <path
                  d="M7 26V20C7 13.9 11.1 9.4 18 6C24.9 9.4 29 13.9 29 20V26H7Z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="M18 6V3M15.5 6.5H20.5M5 26H31M10 30H26"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span>Grand Jamia</span>
          </div>

          <p className="footer-subheading">Official Nikah Desk for Bahria Town Lahore</p>
          <p className="footer-description">
            Submit your Nikah application, reserve a 30-minute ceremony slot, verify the Rs. 1,000
            fee, and download your QR pass and certificate from one record.
          </p>

          <button
            type="button"
            className="footer-cta"
            onClick={() => navigateWithWipe('/book')}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect
                x="3"
                y="5"
                width="18"
                height="16"
                rx="2"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <path
                d="M7 3V7M17 3V7M3 10H21"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
            <span>Book Nikah Slot</span>
          </button>

          <div className="footer-meta">
            <span>© 2026 Grand Jame Masjid, Bahria Town Lahore.</span>
            <span>Managed by Mosque Administration · Sector E, Lahore</span>
          </div>

          <div className="footer-status-pills" aria-label="Nikah booking status">
            <span className="footer-status-pill">
              <span className="footer-live-dot" />
              <span>30-min slots open</span>
            </span>
            <span className="footer-status-pill">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect
                  x="3"
                  y="5"
                  width="18"
                  height="16"
                  rx="2"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
                <path
                  d="M7 3V7M17 3V7M3 10H21"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
              15-day advance rule
            </span>
            <span className="footer-status-pill">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M4 6H20V18H4V6Z" stroke="currentColor" strokeWidth="1.8" />
                <path
                  d="M7 9H17M7 12H13M16 14.5H17.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
              Rs. 1,000 official fee
            </span>
          </div>
        </div>

        <nav className="footer-column footer-links" aria-label="Portal links">
          <h3>Portal</h3>
          <DrawUnderlineLink to="/" className="footer-office-link">
            Home
          </DrawUnderlineLink>
          <DrawUnderlineLink to="/rules" className="footer-office-link">
            Mosque Rules
          </DrawUnderlineLink>
          <DrawUnderlineLink to="/book" className="footer-office-link">
            Book Nikah
          </DrawUnderlineLink>
          <DrawUnderlineLink to="/track" className="footer-office-link">
            Track Application
          </DrawUnderlineLink>
          <DrawUnderlineLink to="/admin" className="footer-office-link">
            Admin Dashboard
          </DrawUnderlineLink>
        </nav>

        <nav className="footer-column footer-links" aria-label="Nikah requirements">
          <h3>Requirements</h3>
          <DrawUnderlineLink to="/rules" className="footer-office-link">
            8 CNIC Checklist
          </DrawUnderlineLink>
          <DrawUnderlineLink to="/track" className="footer-office-link">
            Fee &amp; Payment Proof
          </DrawUnderlineLink>
          <DrawUnderlineLink to="/track" className="footer-office-link">
            QR Gate Pass
          </DrawUnderlineLink>
          <DrawUnderlineLink to="/track" className="footer-office-link">
            Certificate Download
          </DrawUnderlineLink>
          <button
            type="button"
            className="footer-account-link"
            onClick={() => navigateWithWipe('/login')}
          >
            Account Login
          </button>
        </nav>

        <div className="footer-column footer-office">
          <h3>Mosque Office</h3>
          <p>Sector E, Bahria Town</p>
          <p>Hours: 9:00 AM to 5:00 PM</p>
          <p>Khateeb &amp; Registrar</p>
          <button
            type="button"
            className="footer-office-link"
            onClick={onOpenAssistant}
          >
            Ask Mosque Assistant
          </button>
          <a
            href="https://wa.me/924235341800"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-office-link"
          >
            WhatsApp Support Desk
          </a>
        </div>
      </div>
    </footer>
  );
};
