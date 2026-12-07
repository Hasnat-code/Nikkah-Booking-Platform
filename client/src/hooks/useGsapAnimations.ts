import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { InertiaPlugin } from 'gsap/InertiaPlugin';

gsap.registerPlugin(ScrollTrigger, SplitText, InertiaPlugin);

export function useHomeGsapAnimations(containerRef: React.RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasFineHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const cleanups: Array<() => void> = [];

    const ctx = gsap.context(() => {
      // 1. Reveals
      if (!prefersReduced) {
        root.querySelectorAll<HTMLElement>('[data-text-reveal]').forEach((el) => {
          el.style.visibility = 'visible';
          const split = new SplitText(el, {
            type: 'chars,words,lines',
            linesClass: 'line',
            charsClass: 'char',
            mask: 'lines'
          });
          gsap.from(split.chars, {
            yPercent: 135,
            duration: 1,
            delay: 0.25,
            ease: 'expo.out',
            stagger: 0.0175
          });
        });

        root.querySelectorAll<HTMLElement>('[data-scroll-reveal-group]').forEach((group) => {
          const tl = gsap.timeline({
            scrollTrigger: { trigger: group, start: 'top 85%', once: true }
          });
          group.querySelectorAll<HTMLElement>('[data-scroll-reveal]').forEach((el, idx) => {
            const mode = el.getAttribute('data-scroll-reveal');
            el.style.visibility = 'visible';
            if (mode === 'element') {
              tl.from(el, { y: 24, autoAlpha: 0, duration: 0.8, ease: 'expo.out' }, idx * 0.12);
            } else {
              const split = new SplitText(el, {
                type: mode === 'chars' ? 'chars,words,lines' : 'lines,words',
                linesClass: 'line',
                charsClass: 'char',
                mask: 'lines'
              });
              const targets = mode === 'chars' ? split.chars : split.lines;
              tl.from(
                targets,
                {
                  yPercent: 135,
                  duration: 1,
                  ease: 'expo.out',
                  stagger: mode === 'chars' ? 0.0175 : 0.07
                },
                idx * 0.12
              );
            }
          });
        });
      }

      // 2. Hero Geometric Marquee
      if (!prefersReduced) {
        const wrap = root.querySelector<HTMLElement>('#marqueeWrap');
        const col = root.querySelector<HTMLElement>('#marqueeCollection');
        if (wrap && col) {
          if (wrap.children.length === 1) {
            wrap.appendChild(col.cloneNode(true));
            wrap.appendChild(col.cloneNode(true));
          }
          const cols = wrap.querySelectorAll('.marquee-collection');
          const f = window.innerWidth <= 479 ? 0.25 : window.innerWidth <= 991 ? 0.5 : 1;
          const dur = Math.max(8, 30 * (col.offsetWidth / window.innerWidth) * f);
          gsap.set(cols, { xPercent: 0 });
          const tween = gsap
            .to(cols, { xPercent: -100, repeat: -1, duration: dur, ease: 'none' })
            .totalProgress(0.5);

          ScrollTrigger.create({
            trigger: '#heroMarquee',
            onUpdate: (self) =>
              gsap.to(tween, { timeScale: self.direction === 1 ? 1 : -1, duration: 0.3 })
          });
          gsap.fromTo(
            wrap,
            { x: '10vw' },
            {
              x: '-10vw',
              ease: 'none',
              scrollTrigger: {
                trigger: '#heroMarquee',
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0
              }
            }
          );
        }
      }

      // 3. Pinned 3D Card Stack
      const mm = gsap.matchMedia();
      mm.add('(min-width: 992px)', () => {
        const slides = gsap.utils.toArray<HTMLElement>('#stackRoot .stack-slide');
        const count = slides.length;
        if (!count) return;
        const depth = 120;
        const offset = 40;
        slides.forEach((s, b) =>
          gsap.set(s, { z: -b * depth, y: -b * offset, zIndex: count - b, autoAlpha: 1 })
        );

        const tl = gsap.timeline({ paused: true });
        for (let b = 0; b < count - 1; b++) {
          tl.to(
            slides[b],
            { y: '+=' + window.innerHeight * 0.9, duration: 1, ease: 'power2.in' },
            b
          );
          tl.to(slides[b], { autoAlpha: 0, duration: 0.25, ease: 'none' }, b + 0.7);
          for (let j = b + 1; j < count; j++) {
            const C = j - b - 1;
            tl.to(slides[j], { z: -C * depth, y: -C * offset, duration: 1, ease: 'none' }, b);
          }
        }
        tl.to('#stagesBadge', { rotation: 180, duration: count - 1, ease: 'none' }, 0);

        ScrollTrigger.create({
          trigger: '#stages',
          start: 'top top',
          end: () => '+=' + window.innerHeight * 1.2 * (count - 1),
          pin: '#stagesPin',
          pinSpacing: true,
          scrub: 0.3,
          refreshPriority: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => tl.progress(self.progress)
        });

        if (!prefersReduced && hasFineHover) {
          const pin = root.querySelector<HTMLElement>('#stagesPin');
          const stackRoot = root.querySelector<HTMLElement>('#stackRoot');
          if (pin && stackRoot) {
            const qRX = gsap.quickTo(stackRoot, 'rotationX', { duration: 0.6, ease: 'power3' });
            const qRY = gsap.quickTo(stackRoot, 'rotationY', { duration: 0.6, ease: 'power3' });
            const onMove = (e: MouseEvent) => {
              const r = pin.getBoundingClientRect();
              qRX(-((e.clientY - r.top) / r.height - 0.5) * 6);
              qRY(((e.clientX - r.left) / r.width - 0.5) * 10);
            };
            const onLeave = () => {
              qRX(0);
              qRY(0);
            };
            pin.addEventListener('mousemove', onMove);
            pin.addEventListener('mouseleave', onLeave);
            cleanups.push(() => {
              pin.removeEventListener('mousemove', onMove);
              pin.removeEventListener('mouseleave', onLeave);
            });
          }
        }
      });

      // 4. Sanctuary Dark Theme & Parallax
      root.querySelectorAll<HTMLElement>('[data-page-theme]').forEach((el) => {
        ScrollTrigger.create({
          trigger: el,
          start: 'top 55%',
          end: 'bottom 45%',
          refreshPriority: -1,
          onEnter: () =>
            document.documentElement.setAttribute('data-theme', el.dataset.pageTheme || 'dark'),
          onEnterBack: () =>
            document.documentElement.setAttribute('data-theme', el.dataset.pageTheme || 'dark'),
          onLeave: () => document.documentElement.removeAttribute('data-theme'),
          onLeaveBack: () => document.documentElement.removeAttribute('data-theme')
        });
      });

      if (!prefersReduced) {
        const pmm = gsap.matchMedia();
        const setupParallax = (k: number) => {
          const dist = 320 * k;
          root.querySelectorAll<HTMLElement>('.sanctuary-photo').forEach((p) => {
            const spd = Number(p.dataset.speed || 1);
            gsap.fromTo(
              p,
              { y: dist * spd },
              {
                y: -dist * spd,
                ease: 'none',
                scrollTrigger: {
                  trigger: '#sanctuary',
                  start: 'clamp(top bottom)',
                  end: 'clamp(bottom top)',
                  scrub: true,
                  invalidateOnRefresh: true,
                  refreshPriority: -1
                }
              }
            );
          });
        };
        pmm.add('(min-width: 992px)', () => setupParallax(1));
        pmm.add('(min-width: 480px) and (max-width: 991px)', () => setupParallax(0.5));
        pmm.add('(max-width: 479px)', () => setupParallax(0.3));
      }

      // 5. Inertia Momentum Hover
      if (hasFineHover && !prefersReduced) {
        let lx = 0;
        let ly = 0;
        let vx = 0;
        let vy = 0;
        const onPointerMove = (e: PointerEvent) => {
          vx = e.clientX - lx;
          vy = e.clientY - ly;
          lx = e.clientX;
          ly = e.clientY;
        };
        window.addEventListener('pointermove', onPointerMove);
        cleanups.push(() => window.removeEventListener('pointermove', onPointerMove));

        root.querySelectorAll<HTMLElement>('[data-momentum-target]').forEach((target) => {
          const onEnter = (e: PointerEvent) => {
            const r = target.getBoundingClientRect();
            const F = e.clientX - (r.left + r.width / 2);
            const R = e.clientY - (r.top + r.height / 2);
            const torque = (F * vy - R * vx) / (Math.hypot(F, R) || 1);
            gsap.to(target, {
              inertia: {
                x: { velocity: gsap.utils.clamp(-1080, 1080, vx * 30), end: 0 },
                y: { velocity: gsap.utils.clamp(-1080, 1080, vy * 30), end: 0 },
                rotation: { velocity: gsap.utils.clamp(-60, 60, torque * 20), end: 0 },
                resistance: 200
              }
            });
          };
          target.addEventListener('pointerenter', onEnter);
          cleanups.push(() => target.removeEventListener('pointerenter', onEnter));
        });
      }
    }, root);

    // 6. Hero Cursor Photo Card
    if (hasFineHover && window.innerWidth >= 992) {
      const hero = root.querySelector<HTMLElement>('#hero');
      const card = root.querySelector<HTMLElement>('#heroCursorCard');
      const media = root.querySelector<HTMLElement>('#heroCursorMedia');
      const slides = media ? Array.from(media.querySelectorAll<HTMLElement>('.hero-cursor-slide')) : [];

      if (hero && card && media && slides.length) {
        const qX = gsap.quickTo(card, 'x', { duration: 1, ease: 'power4' });
        const qY = gsap.quickTo(card, 'y', { duration: 1, ease: 'power4' });
        const qR = gsap.quickTo(card, 'rotation', { duration: 1, ease: 'power4' });
        const qMX = gsap.quickTo(media, 'xPercent', { duration: 0.6, ease: 'power2' });
        const qMY = gsap.quickTo(media, 'yPercent', { duration: 0.7, ease: 'power2' });
        let started = false;
        let lastX = 0;
        let lastY = 0;
        let travel = 0;
        let idx = 0;
        let settleTimer: ReturnType<typeof setTimeout> | null = null;

        const onHeroMove = (e: MouseEvent) => {
          const targetEl = e.target as HTMLElement | null;
          if (targetEl?.closest('a, button')) {
            gsap.to(card, { autoAlpha: 0, duration: 0.25, ease: 'power2.out' });
            return;
          }
          const rect = hero.getBoundingClientRect();
          const x = e.clientX - window.innerWidth / 2;
          const y = e.clientY - window.innerHeight / 2 - rect.top;

          if (!started) {
            started = true;
            lastX = x;
            lastY = y;
            gsap.set(card, { x, y });
            gsap.to(card, { autoAlpha: 1, duration: 0.3 });
            return;
          }
          gsap.to(card, { autoAlpha: 1, duration: 0.25, overwrite: 'auto' });

          const dx = (x - lastX) / 2;
          const dy = (y - lastY) / 2;
          qX(x);
          qY(y);
          qR((x - lastX) / 4);
          qMX(-gsap.utils.clamp(-8, 8, dx));
          qMY(-gsap.utils.clamp(-8, 8, dy));

          travel += Math.abs(dx) + Math.abs(dy);
          if (travel > 300) {
            travel = 0;
            slides[idx].classList.remove('on');
            idx = (idx + 1) % slides.length;
            slides[idx].classList.add('on');
          }
          lastX = x;
          lastY = y;

          if (settleTimer) clearTimeout(settleTimer);
          settleTimer = setTimeout(() => {
            qR(0);
            qMX(0);
            qMY(0);
          }, 66);
        };

        const onHeroLeave = () => {
          started = false;
          travel = 0;
          gsap.to(card, { autoAlpha: 0, duration: 0.3 });
        };

        hero.addEventListener('mousemove', onHeroMove);
        hero.addEventListener('mouseleave', onHeroLeave);
        cleanups.push(() => {
          hero.removeEventListener('mousemove', onHeroMove);
          hero.removeEventListener('mouseleave', onHeroLeave);
          if (settleTimer) clearTimeout(settleTimer);
        });
      }
    }

    // 7. Variable Font Weight Proximity Hover
    if (hasFineHover && !prefersReduced) {
      const charsData: Array<{
        el: HTMLElement;
        rest: number;
        near: number;
        radius: number;
        last: number;
        q: gsap.QuickToFunc;
        cx: number;
        cy: number;
      }> = [];

      const timer = setTimeout(() => {
        root.querySelectorAll<HTMLElement>('[data-font-weight-hover]').forEach((el) => {
          if (el.parentElement?.closest('[data-font-weight-hover]')) return;
          let chars = Array.from(el.querySelectorAll<HTMLElement>('.char'));
          if (!chars.length) {
            const split = new SplitText(el, { type: 'chars,words', charsClass: 'char' });
            chars = split.chars as HTMLElement[];
          }
          chars.forEach((ch) => {
            const host = ch.closest<HTMLElement>('[data-font-weight-hover]');
            if (!host) return;
            const rest = Number(host.dataset.rest || 700);
            const near = Number(host.dataset.near || 200);
            const radius = Number(host.dataset.radius || 400);
            const isAlt = host.classList.contains('alt-word');
            ch.style.setProperty('--wght', String(rest));
            ch.style.fontVariationSettings = isAlt
              ? `'wght' var(--wght), 'wdth' 87.5, 'opsz' 120`
              : `'wght' var(--wght), 'wdth' 72`;
            charsData.push({
              el: ch,
              rest,
              near,
              radius,
              last: rest,
              q: gsap.quickTo(ch, '--wght', { duration: 0.4, ease: 'power2.out' }),
              cx: 0,
              cy: 0
            });
          });
        });

        const measure = () => {
          const sx = window.scrollX;
          const sy = window.scrollY;
          charsData.forEach((c) => {
            const r = c.el.getBoundingClientRect();
            c.cx = r.left + r.width / 2 + sx;
            c.cy = r.top + r.height / 2 + sy;
          });
        };
        measure();

        let px = -9999;
        let py = -9999;
        let lastSy = window.scrollY;
        const onMove = (e: PointerEvent) => {
          px = e.clientX + window.scrollX;
          py = e.clientY + window.scrollY;
        };
        const onScroll = () => {
          const dy = window.scrollY - lastSy;
          lastSy = window.scrollY;
          py += dy;
          measure();
        };

        window.addEventListener('pointermove', onMove);
        window.addEventListener('resize', measure);
        window.addEventListener('scroll', onScroll, { passive: true });

        const tick = () => {
          for (let i = 0; i < charsData.length; i++) {
            const c = charsData[i];
            const d = Math.hypot(px - c.cx, py - c.cy);
            const f = d >= c.radius ? 0 : 1 - d / c.radius;
            const target = c.rest + (c.near - c.rest) * f;
            if (Math.abs(target - c.last) >= 1) {
              c.last = target;
              c.q(target);
            }
          }
        };
        gsap.ticker.add(tick);

        cleanups.push(() => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('resize', measure);
          window.removeEventListener('scroll', onScroll);
          gsap.ticker.remove(tick);
        });
      }, 900);

      cleanups.push(() => clearTimeout(timer));
    }

    return () => {
      document.documentElement.removeAttribute('data-theme');
      cleanups.forEach((fn) => fn());
      ctx.revert();
    };
  }, [containerRef]);
}
