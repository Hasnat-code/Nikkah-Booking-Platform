import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { useTransitionWipe } from '../context/TransitionContext';

gsap.registerPlugin(ScrollTrigger);

export function useLenis(): void {
  const { setLenisInstance } = useTransitionWipe();

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setLenisInstance(null);
      return;
    }

    const lenis = new Lenis({ lerp: 0.165, wheelMultiplier: 1.25 });
    setLenisInstance(lenis);
    lenis.on('scroll', ScrollTrigger.update);

    const tickerCb = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerCb);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tickerCb);
      lenis.destroy();
      setLenisInstance(null);
    };
  }, [setLenisInstance]);
}
