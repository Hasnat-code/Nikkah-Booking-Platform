import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTransitionWipe } from '../../context/TransitionContext';

interface SlidingAuthCardProps {
  initialMode: 'login' | 'signup';
}

function formatCnic(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 13);
  if (d.length <= 5) return d;
  if (d.length <= 12) return `${d.slice(0, 5)}-${d.slice(5)}`;
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`;
}

export const SlidingAuthCard: React.FC<SlidingAuthCardProps> = ({ initialMode }) => {
  const { login, register, showToast } = useAuth();
  const { navigateWithWipe } = useTransitionWipe();

  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [showSignupPw, setShowSignupPw] = useState(false);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginMsg, setLoginMsg] = useState<{ text: string; ok: boolean }>({ text: '', ok: false });
  const [busy, setBusy] = useState(false);

  // Signup state
  const [fullName, setFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [cnic, setCnic] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupMsg, setSignupMsg] = useState<{ text: string; ok: boolean }>({ text: '', ok: false });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword) {
      setLoginMsg({ text: 'Enter your email address and password.', ok: false });
      return;
    }
    setBusy(true);
    try {
      const user = await login(loginEmail.trim(), loginPassword);
      setLoginMsg({ text: 'Sign-in successful.', ok: true });
      showToast(`Signed in as ${user.fullName}.`);
      setTimeout(() => {
        navigateWithWipe(user.role === 'Applicant' ? '/book' : '/admin');
      }, 350);
    } catch (err) {
      setLoginMsg({
        text: err instanceof Error ? err.message : 'Unable to sign in.',
        ok: false
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !signupEmail.trim() || !phone.trim() || signupPassword.length < 8) {
      setSignupMsg({
        text: 'Complete every field and use a password with at least 8 characters.',
        ok: false
      });
      return;
    }
    setBusy(true);
    try {
      await register({
        fullName: fullName.trim(),
        email: signupEmail.trim(),
        phone: phone.trim(),
        cnic: cnic.trim() || undefined,
        password: signupPassword
      });
      setSignupMsg({ text: 'Account created successfully.', ok: true });
      showToast('Account created. Redirecting to booking calendar.');
      setTimeout(() => navigateWithWipe('/book'), 350);
    } catch (err) {
      setSignupMsg({
        text: err instanceof Error ? err.message : 'Unable to create account.',
        ok: false
      });
    } finally {
      setBusy(false);
    }
  };

  const marqueeRows = Array.from({ length: 7 });

  return (
    <div className="auth-overlay open" aria-hidden="false">
      <div className="auth-marquee" aria-hidden="true">
        <div className="auth-marquee-track">
          {[0, 1].map((block) => (
            <div key={block} className="auth-marquee-block">
              {marqueeRows.map((_, rowIdx) => (
                <div key={rowIdx} className="auth-marquee-row">
                  BAHRIA BAHRIA BAHRIA BAHRIA
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        className="auth-back"
        onClick={() => navigateWithWipe('/')}
      >
        &larr; Back to Website
      </button>

      <div className="auth-card" data-auth-mode={mode}>
        <div className="auth-brand-panel">
          <span className="auth-brand-badge" aria-hidden="true">
            <svg viewBox="0 0 36 36" fill="none">
              <path
                d="M7 26V20C7 13.9 11.1 9.4 18 6C24.9 9.4 29 13.9 29 20V26H7Z"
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
          <h2>Bahria Nikah Portal</h2>
          <p>
            Manage your Grand Jame Masjid Bahria Town Lahore Nikah application, slot schedule, fee
            verification, and official certificate in one account.
          </p>
          <div className="auth-feature-list">
            <div>
              <span>&#9733;</span> Reserve 30-minute slots at least 15 days ahead
            </div>
            <div>
              <span>&#9733;</span> Upload Rs. 1,000 fee proof and 8 CNIC copies
            </div>
            <div>
              <span>&#9733;</span> Download your verified QR pass and certificate
            </div>
          </div>
        </div>

        <div className="auth-form-side">
          <form
            className={`auth-form ${mode === 'login' ? 'active' : ''}`}
            onSubmit={handleLogin}
            noValidate
          >
            <h3>Sign in to Bahria Portal</h3>
            <p className="auth-subtitle">Access your application status, receipt, and documents.</p>
            <label htmlFor="loginEmail">Email Address</label>
            <input
              type="email"
              id="loginEmail"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="applicant@example.com"
              autoComplete="email"
              tabIndex={mode === 'login' ? 0 : -1}
            />
            <label htmlFor="loginPassword">Password</label>
            <div className="auth-password">
              <input
                type={showLoginPw ? 'text' : 'password'}
                id="loginPassword"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter password"
                autoComplete="current-password"
                tabIndex={mode === 'login' ? 0 : -1}
              />
              <button
                type="button"
                onClick={() => setShowLoginPw((v) => !v)}
                aria-label={showLoginPw ? 'Hide password' : 'Show password'}
                tabIndex={mode === 'login' ? 0 : -1}
              >
                {showLoginPw ? 'Hide' : 'Show'}
              </button>
            </div>
            <div className="auth-row">
              <label className="auth-check">
                <input type="checkbox" tabIndex={mode === 'login' ? 0 : -1} /> Remember me
              </label>
              <button
                type="button"
                className="auth-link"
                onClick={() =>
                  setLoginMsg({
                    text: 'Contact the Mosque Office or use the WhatsApp Support Desk to reset your account.',
                    ok: false
                  })
                }
                tabIndex={mode === 'login' ? 0 : -1}
              >
                Forgot password?
              </button>
            </div>
            <p className={`auth-message ${loginMsg.ok ? 'success' : ''}`} aria-live="polite">
              {loginMsg.text}
            </p>
            <button
              type="submit"
              className="auth-submit"
              disabled={busy}
              tabIndex={mode === 'login' ? 0 : -1}
            >
              Sign in
            </button>
            <p className="auth-switch">
              Need an account?{' '}
              <button
                type="button"
                onClick={() => setMode('signup')}
                tabIndex={mode === 'login' ? 0 : -1}
              >
                Create account
              </button>
            </p>
          </form>

          <form
            className={`auth-form ${mode === 'signup' ? 'active' : ''}`}
            onSubmit={handleSignup}
            noValidate
          >
            <h3>Create your Bahria account</h3>
            <p className="auth-subtitle">Register once to submit and track your Nikah ceremony.</p>
            <label htmlFor="signupName">Full Name (as on CNIC)</label>
            <input
              type="text"
              id="signupName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full name"
              autoComplete="name"
              tabIndex={mode === 'signup' ? 0 : -1}
            />
            <label htmlFor="signupEmail">Email Address</label>
            <input
              type="email"
              id="signupEmail"
              value={signupEmail}
              onChange={(e) => setSignupEmail(e.target.value)}
              placeholder="applicant@example.com"
              autoComplete="email"
              tabIndex={mode === 'signup' ? 0 : -1}
            />
            <div className="auth-grid">
              <div>
                <label htmlFor="signupMobile">Mobile Number</label>
                <input
                  type="tel"
                  id="signupMobile"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  autoComplete="tel"
                  tabIndex={mode === 'signup' ? 0 : -1}
                />
              </div>
              <div>
                <label htmlFor="signupCnic">CNIC Number</label>
                <input
                  type="text"
                  id="signupCnic"
                  value={cnic}
                  onChange={(e) => setCnic(formatCnic(e.target.value))}
                  placeholder="35202-XXXXXXX-X"
                  autoComplete="off"
                  maxLength={15}
                  tabIndex={mode === 'signup' ? 0 : -1}
                />
              </div>
            </div>
            <label htmlFor="signupPassword">Password</label>
            <div className="auth-password">
              <input
                type={showSignupPw ? 'text' : 'password'}
                id="signupPassword"
                value={signupPassword}
                onChange={(e) => setSignupPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                autoComplete="new-password"
                tabIndex={mode === 'signup' ? 0 : -1}
              />
              <button
                type="button"
                onClick={() => setShowSignupPw((v) => !v)}
                aria-label={showSignupPw ? 'Hide password' : 'Show password'}
                tabIndex={mode === 'signup' ? 0 : -1}
              >
                {showSignupPw ? 'Hide' : 'Show'}
              </button>
            </div>
            <p className={`auth-message ${signupMsg.ok ? 'success' : ''}`} aria-live="polite">
              {signupMsg.text}
            </p>
            <button
              type="submit"
              className="auth-submit"
              disabled={busy}
              tabIndex={mode === 'signup' ? 0 : -1}
            >
              Create account
            </button>
            <p className="auth-switch">
              Already registered?{' '}
              <button
                type="button"
                onClick={() => setMode('login')}
                tabIndex={mode === 'signup' ? 0 : -1}
              >
                Sign in
              </button>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};
