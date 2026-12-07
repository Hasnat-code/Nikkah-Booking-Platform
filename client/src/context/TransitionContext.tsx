import React, { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(DrawSVGPlugin, ScrollTrigger);

interface TransitionContextValue {
  navigateWithWipe: (to: string) => void;
  registerOverlay: (overlay: HTMLDivElement | null, path: SVGPathElement | null) => void;
  setLenisInstance: (lenis: Lenis | null) => void;
  scrollToTarget: (target: string | number) => void;
}

const TransitionContext = createContext<TransitionContextValue | null>(null);

export const TransitionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const isWipingRef = useRef(false);
  const initialPlayedRef = useRef(false);

  const setLenisInstance = useCallback((lenis: Lenis | null) => {
    lenisRef.current = lenis;
  }, []);

  const registerOverlay = useCallback(
    (overlay: HTMLDivElement | null, path: SVGPathElement | null) => {
      overlayRef.current = overlay;
      pathRef.current = path;
    },
    []
  );

  // Initial page load unwind animation
  useEffect(() => {
    if (initialPlayedRef.current) return;
    initialPlayedRef.current = true;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const overlay = overlayRef.current;
    const path = pathRef.current;

    document.documentElement.setAttribute('data-page-ready', 'true');
    document.documentElement.setAttribute('data-revealed', 'true');

    if (prefersReduced || !overlay || !path) {
      return;
    }

    overlay.style.display = 'block';
    overlay.style.pointerEvents = 'auto';
    gsap.set(path, { drawSVG: '0% 100%', strokeWidth: '30%' });
    gsap.to(path, {
      drawSVG: '100% 100%',
      strokeWidth: '5%',
      duration: 1.05,
      delay: 0.15,
      ease: 'power1.inOut',
      onComplete: () => {
        overlay.style.display = 'none';
        overlay.style.pointerEvents = 'none';
        gsap.set(path, { strokeWidth: 0 });
      }
    });
  }, []);

  const scrollToTarget = useCallback((target: string | number) => {
    if (typeof target === 'number') {
      if (lenisRef.current) lenisRef.current.scrollTo(target, { duration: 1.1 });
      else window.scrollTo({ top: target, behavior: 'smooth' });
      return;
    }
    const el = document.querySelector(target);
    if (!el) return;
    if (lenisRef.current) lenisRef.current.scrollTo(el as HTMLElement, { duration: 1.2 });
    else el.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const navigateWithWipe = useCallback(
    (to: string) => {
      if (isWipingRef.current) return;

      // Handle hash links on the home page cleanly
      if (to.startsWith('/#') && location.pathname === '/') {
        scrollToTarget(to.slice(1));
        return;
      }

      if (to === location.pathname) {
        scrollToTarget(0);
        return;
      }

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const overlay = overlayRef.current;
      const path = pathRef.current;

      if (prefersReduced || !overlay || !path) {
        document.documentElement.removeAttribute('data-theme');
        navigate(to);
        window.scrollTo(0, 0);
        setTimeout(() => {
          ScrollTrigger.refresh();
          lenisRef.current?.resize();
        }, 60);
        return;
      }

      isWipingRef.current = true;
      overlay.style.display = 'block';
      overlay.style.pointerEvents = 'auto';
      gsap.set(path, { drawSVG: '0% 0%', strokeWidth: '5%' });

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(path, { strokeWidth: 0 });
          overlay.style.display = 'none';
          overlay.style.pointerEvents = 'none';
          isWipingRef.current = false;
        }
      });

      tl.to(path, {
        drawSVG: '0% 100%',
        strokeWidth: '35%',
        duration: 0.6,
        ease: 'power2.inOut'
      });

      tl.add(() => {
        document.documentElement.removeAttribute('data-theme');
        navigate(to);
        if (lenisRef.current) {
          lenisRef.current.scrollTo(0, { immediate: true });
        } else {
          window.scrollTo(0, 0);
        }
        requestAnimationFrame(() => {
          ScrollTrigger.refresh();
          lenisRef.current?.resize();
        });
      });

      tl.to({}, { duration: 0.1 });

      tl.to(path, {
        drawSVG: '100% 100%',
        strokeWidth: '5%',
        duration: 0.95,
        ease: 'power1.inOut'
      });
    },
    [location.pathname, navigate, scrollToTarget]
  );

  return (
    <TransitionContext.Provider
      value={{ navigateWithWipe, registerOverlay, setLenisInstance, scrollToTarget }}
    >
      {children}
    </TransitionContext.Provider>
  );
};

export function useTransitionWipe(): TransitionContextValue {
  const ctx = useContext(TransitionContext);
  if (!ctx) throw new Error('useTransitionWipe must be used inside TransitionProvider');
  return ctx;
}
