import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTransitionWipe } from '../../context/TransitionContext';
import { DrawUnderlineLink } from '../motion/DrawUnderlineLink';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { navigateWithWipe } = useTransitionWipe();
  const location = useLocation();

  return (
    <>
      <header className="site-nav">
        <div className="nav-left">
          <button
            type="button"
            className="nav-logo"
            onClick={() => navigateWithWipe('/')}
          >
            Grand Masjid
          </button>
          <div className="nav-auth">
            {user ? (
              <>
                <button
                  type="button"
                  className="nav-auth-login"
                  onClick={() => navigateWithWipe(user.role === 'Applicant' ? '/track' : '/admin')}
                >
                  {user.fullName}
                </button>
                <button
                  type="button"
                  className="nav-auth-signup"
                  onClick={() => void logout()}
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="nav-auth-login"
                  onClick={() => navigateWithWipe('/login')}
                >
                  Login
                </button>
                <button
                  type="button"
                  className="nav-auth-signup"
                  onClick={() => navigateWithWipe('/signup')}
                >
                  Sign Up
                </button>
              </>
            )}
          </div>
        </div>

        <nav className="nav-center-pill" aria-label="Primary navigation">
          <DrawUnderlineLink to="/#stages">Stages</DrawUnderlineLink>
          <DrawUnderlineLink to="/#sanctuary">Sanctuary</DrawUnderlineLink>
          <DrawUnderlineLink to="/track">Track</DrawUnderlineLink>
          <DrawUnderlineLink to="/rules">Rules</DrawUnderlineLink>
          <DrawUnderlineLink to="/admin">Admin</DrawUnderlineLink>
        </nav>

        <button
          type="button"
          className="nav-cta-pill"
          onClick={() => navigateWithWipe('/book')}
        >
          <span className="nav-dot" />
          <span>Book Nikah</span>
        </button>
      </header>

      <nav className="mobile-dock" aria-label="Mobile quick portal">
        <button
          type="button"
          className={location.pathname === '/book' ? 'is-active' : ''}
          onClick={() => navigateWithWipe('/book')}
        >
          Book
        </button>
        <button
          type="button"
          className={location.pathname === '/track' ? 'is-active' : ''}
          onClick={() => navigateWithWipe('/track')}
        >
          Track
        </button>
        <button
          type="button"
          className={location.pathname === '/rules' ? 'is-active' : ''}
          onClick={() => navigateWithWipe('/rules')}
        >
          Rules
        </button>
        <button
          type="button"
          className={location.pathname === '/admin' ? 'is-active' : ''}
          onClick={() => navigateWithWipe('/admin')}
        >
          Admin
        </button>
      </nav>
    </>
  );
};
