import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import type { ViewportMetrics } from '../hooks/useViewportTier.ts';
import { HOME_SECTIONS, renderHomeSectionContent } from './HomeSections.tsx';
import Navbar from './Navbar.tsx';
import UnderwaterAmbientShark from './UnderwaterAmbientShark.tsx';

interface PageRoadHomePageProps {
  metrics: ViewportMetrics;
  isRevealed: boolean;
  onOpenAdmin?: () => void;
}

function canInnerContainerScroll(target: EventTarget | null, stepDir: number): boolean {
  let node = target instanceof HTMLElement ? target : null;
  while (node && node !== document.body) {
    if (node.dataset.masModal === 'true') {
      return true;
    }
    const style = window.getComputedStyle(node);
    const overflowY = style.overflowY;
    const isScrollable =
      node.dataset.masScrollable === 'true' ||
      overflowY === 'auto' ||
      overflowY === 'scroll';

    if (isScrollable && node.scrollHeight > node.clientHeight + 3) {
      if (stepDir > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 3) {
        return true;
      }
      if (stepDir < 0 && node.scrollTop > 3) {
        return true;
      }
    }
    node = node.parentElement;
  }
  return false;
}

function quinticEaseInOut(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function cubicOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Zero-Lag 120fps 3D Page Road with Genie Scroll + Ambient Underwater Roaming 3D Shark:
 * - Direct GPU DOM-ref transforms inside requestAnimationFrame (ZERO React re-renders per frame!)
 * - Natural Scroll Direction: scrolling DOWN moves current page UP into the 3D road and brings
 *   the lower section UP from below; scrolling UP brings upper sections DOWN from above!
 * - Supports any forward or backward multi-section jump (e.g. 1st -> 3rd, 5th -> 3rd).
 */
export default function PageRoadHomePage({
  metrics,
  isRevealed,
  onOpenAdmin,
}: PageRoadHomePageProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [heroSimActive, setHeroSimActive] = useState(true);
  const [ambientPaused, setAmbientPaused] = useState(false);

  const worldRef = useRef<HTMLDivElement | null>(null);
  const horizonRef = useRef<HTMLDivElement | null>(null);
  const slabRefs = useRef<(HTMLElement | null)[]>([]);

  const animRef = useRef({
    rafId: null as number | null,
    pos: 0,
    tilt: 0,
    targetIndex: 0,
    isMoving: false,
    wheelLockUntil: 0,
    touchStartY: null as number | null,
    touchStartX: null as number | null,
    touchTarget: null as EventTarget | null,
  });

  // Apply 3D Page Road & Genie Funnel Transforms directly on GPU compositor refs (0ms React overhead!)
  const applyTransformsToDOM = useCallback(
    (pos: number, tilt: number, geniePinch: number, isMoving: boolean, targetIdx: number) => {
      const isMobile = metrics.tier === 'mobile';
      const roadPitch = metrics.height + (isMobile ? 54 : 84);
      const maxTiltDeg = isMobile ? 46 : 54;
      const tiltDeg = tilt * maxTiltDeg;
      const pullBackZ = tilt * (isMobile ? -240 : -380);
      const liftY = tilt * (isMobile ? -18 : -28);
      const pinchAbs = Math.abs(geniePinch);
      const worldScaleX = 1 - tilt * 0.1 - pinchAbs * 0.08;

      if (horizonRef.current) {
        horizonRef.current.style.opacity = Math.min(1, tilt * 1.15).toFixed(3);
      }

      if (worldRef.current) {
        if (tilt < 0.001 && !isMoving) {
          worldRef.current.style.transform = 'none';
        } else {
          worldRef.current.style.transform = `translate3d(0px, ${liftY.toFixed(
            1
          )}px, ${pullBackZ.toFixed(1)}px) rotateX(${tiltDeg.toFixed(
            2
          )}deg) scaleX(${worldScaleX.toFixed(4)})`;
        }
      }

      for (let idx = 0; idx < HOME_SECTIONS.length; idx++) {
        const el = slabRefs.current[idx];
        if (!el) continue;

        // NATURAL SCROLL DIRECTION:
        // idx > pos => below current section (+Y). When scrolling DOWN (pos increases 0 -> 1),
        // current section moves UP (-Y) and next section rises UP from +Y -> 0!
        const rel = idx - pos;
        const absRel = Math.abs(rel);

        if (!isMoving && tilt < 0.001) {
          if (idx === targetIdx) {
            el.style.display = 'block';
            el.style.opacity = '1';
            el.style.transform = 'none';
            el.style.pointerEvents = 'auto';
            el.classList.remove('is-road-tilted');
          } else {
            el.style.display = 'none';
            el.style.pointerEvents = 'none';
          }
          continue;
        }

        // Cull very distant sections to keep GPU fill-rate ultra fast
        if (absRel > 3.6) {
          el.style.display = 'none';
          continue;
        }

        el.style.display = 'block';
        el.style.pointerEvents = 'none';

        if (tilt > 0.08) {
          el.classList.add('is-road-tilted');
        } else {
          el.classList.remove('is-road-tilted');
        }

        const slabY = rel * roadPitch;
        const genieWaveZ =
          Math.sin(rel * 0.9) * 28 * tilt +
          geniePinch * 52 * Math.exp(-absRel * 1.5);
        const localScaleX = 1 - pinchAbs * 0.13 * Math.exp(-absRel * 1.7);
        const localSkewX = geniePinch * 2.2 * Math.exp(-absRel * 1.5);

        let opacity = 1;
        if (absRel > 1.8) {
          opacity = Math.max(0.12, 1 - (absRel - 1.8) * 0.52);
        }

        el.style.opacity = opacity.toFixed(3);
        el.style.transform = `translate3d(0px, ${slabY.toFixed(
          1
        )}px, ${genieWaveZ.toFixed(1)}px) scaleX(${localScaleX.toFixed(
          4
        )}) skewX(${localSkewX.toFixed(2)}deg)`;
      }
    },
    [metrics.height, metrics.tier]
  );

  // Initialize resting layout on mount / resize
  useEffect(() => {
    const st = animRef.current;
    if (!st.isMoving) {
      applyTransformsToDOM(st.pos, 0, 0, false, st.targetIndex);
    }
  }, [applyTransformsToDOM]);

  const navigateToSection = useCallback(
    (rawTarget: number) => {
      const maxIdx = HOME_SECTIONS.length - 1;
      const targetIndex = Math.max(0, Math.min(maxIdx, rawTarget));
      const st = animRef.current;

      if (!st.isMoving && Math.abs(st.pos - targetIndex) < 0.001) {
        return;
      }

      if (st.rafId !== null) {
        cancelAnimationFrame(st.rafId);
        st.rafId = null;
      }

      setActiveIndex(targetIndex);
      if (targetIndex === 0 || st.pos < 1.2) {
        setHeroSimActive(true);
      }

      if (metrics.reducedMotion) {
        st.pos = targetIndex;
        st.tilt = 0;
        st.targetIndex = targetIndex;
        st.isMoving = false;
        applyTransformsToDOM(targetIndex, 0, 0, false, targetIndex);
        setHeroSimActive(targetIndex === 0);
        return;
      }

      const startPos = st.pos;
      const startTilt = st.tilt;
      const distance = Math.abs(targetIndex - startPos);

      st.targetIndex = targetIndex;
      st.isMoving = true;

      const alreadyTilted = startTilt > 0.35;
      const dropPhase = alreadyTilted ? 0.12 : 0.24;
      const risePhase = 0.24;
      const totalDuration =
        (alreadyTilted ? 0.66 : 0.88) + Math.min(0.95, Math.pow(distance, 0.65) * 0.24);

      const t0 = performance.now();

      const step = (now: number) => {
        const u = Math.min(1, (now - t0) / (totalDuration * 1000));

        let tilt = 1;
        let geniePinch = 0;

        if (u < dropPhase) {
          const p = u / dropPhase;
          tilt = startTilt + (1 - startTilt) * cubicOut(p);
          geniePinch = Math.sin(p * Math.PI) * (1 - startTilt * 0.6);
        } else if (u > 1 - risePhase) {
          const p = (u - (1 - risePhase)) / risePhase;
          tilt = 1 - quinticEaseInOut(p);
          geniePinch = -Math.sin(p * Math.PI) * 0.9;
        } else {
          tilt = 1;
          geniePinch = 0;
        }

        const travelStart = dropPhase * 0.48;
        const travelEnd = 1 - risePhase * 0.46;
        let pos = startPos;
        if (u <= travelStart) {
          pos = startPos;
        } else if (u >= travelEnd) {
          pos = targetIndex;
        } else {
          const tp = (u - travelStart) / (travelEnd - travelStart);
          pos = startPos + (targetIndex - startPos) * quinticEaseInOut(tp);
        }

        st.pos = pos;
        st.tilt = tilt;

        if (u >= 1) {
          st.pos = targetIndex;
          st.tilt = 0;
          st.isMoving = false;
          st.rafId = null;
          applyTransformsToDOM(targetIndex, 0, 0, false, targetIndex);
          setHeroSimActive(targetIndex === 0);
          return;
        }

        applyTransformsToDOM(pos, tilt, geniePinch, true, targetIndex);
        st.rafId = requestAnimationFrame(step);
      };

      st.rafId = requestAnimationFrame(step);
    },
    [applyTransformsToDOM, metrics.reducedMotion]
  );

  // Wheel, Keyboard, and Touch listeners
  useEffect(() => {
    if (!isRevealed) return;

    const handleWheel = (e: WheelEvent) => {
      if (document.querySelector('[data-mas-modal="true"]')) return;
      if (Math.abs(e.deltaY) < 18) return;
      const stepDir = e.deltaY > 0 ? 1 : -1;
      if (canInnerContainerScroll(e.target, stepDir)) return;

      const now = performance.now();
      const st = animRef.current;
      if (now < st.wheelLockUntil) return;

      // Scroll down (deltaY > 0) -> next section below (+1); Scroll up (deltaY < 0) -> previous section above (-1)
      const baseIdx = st.isMoving ? st.targetIndex : Math.round(st.pos);
      const nextIdx = Math.max(0, Math.min(HOME_SECTIONS.length - 1, baseIdx + stepDir));

      if (nextIdx !== baseIdx) {
        st.wheelLockUntil = now + 420;
        navigateToSection(nextIdx);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.querySelector('[data-mas-modal="true"]')) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const st = animRef.current;
      const baseIdx = st.isMoving ? st.targetIndex : Math.round(st.pos);

      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        navigateToSection(baseIdx + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        navigateToSection(baseIdx - 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        navigateToSection(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        navigateToSection(HOME_SECTIONS.length - 1);
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      animRef.current.touchStartY = e.touches[0].clientY;
      animRef.current.touchStartX = e.touches[0].clientX;
      animRef.current.touchTarget = e.target;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (document.querySelector('[data-mas-modal="true"]')) return;
      const st = animRef.current;
      if (st.touchStartY === null || !e.changedTouches.length) return;
      const dy = st.touchStartY - e.changedTouches[0].clientY;
      const dx = Math.abs((st.touchStartX ?? 0) - e.changedTouches[0].clientX);
      const startTarget = st.touchTarget;
      st.touchStartY = null;
      st.touchStartX = null;
      st.touchTarget = null;

      if (Math.abs(dy) < 50 || dx > Math.abs(dy)) return;
      const stepDir = dy > 0 ? 1 : -1;
      if (canInnerContainerScroll(startTarget, stepDir)) return;

      const baseIdx = st.isMoving ? st.targetIndex : Math.round(st.pos);
      navigateToSection(baseIdx + stepDir);
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isRevealed, navigateToSection]);

  useEffect(() => {
    return () => {
      if (animRef.current.rafId !== null) {
        cancelAnimationFrame(animRef.current.rafId);
      }
    };
  }, []);

  const navItems = useMemo(
    () =>
      HOME_SECTIONS.map((sec, index) => ({ ...sec, index })).filter(
        (item) => item.showInNavbar
      ),
    []
  );

  return (
    <div className="fixed inset-0 z-10 h-[100dvh] w-full overflow-hidden bg-[#05060a]">
      {/* Subtle 5% Light Energy Gold + Midnight atmospheric backdrop */}
      <div
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, rgba(240, 212, 138, 0.085) 0%, transparent 52%), radial-gradient(circle at 85% 90%, rgba(158, 255, 26, 0.045) 0%, transparent 46%)',
        }}
        aria-hidden="true"
      />

      {/* Ambient Underwater Blurred Roaming 3D Shark following user across the Home Page (idle when on Hero)! */}
      <UnderwaterAmbientShark
        metrics={metrics}
        visibleOpacity={activeIndex === 0 ? 0 : 0.36}
        paused={ambientPaused}
      />

      {/* Redesigned Executive Navbar (MAS Logo on left, Hero removed, Gallery added after Register) */}
      <Navbar
        navItems={navItems}
        activeIndex={activeIndex}
        ambientPaused={ambientPaused}
        onSelectSection={navigateToSection}
        onToggleMotion={() => setAmbientPaused((p) => !p)}
        onOpenAdmin={onOpenAdmin}
      />

      {/* Discreet Right-Edge Road Milestone Dots on Large Screens */}
      <div
        className="fixed top-1/2 right-2.5 z-30 hidden -translate-y-1/2 flex-col gap-2.5 rounded-full border border-[#f0d48a]/18 bg-[#070a12]/70 px-1.5 py-3 backdrop-blur-md xl:flex"
        role="navigation"
        aria-label="Section Milestones"
      >
        {HOME_SECTIONS.map((sec, idx) => (
          <button
            key={sec.id}
            type="button"
            onClick={() => navigateToSection(idx)}
            title={`${sec.number} — ${sec.title}`}
            aria-label={`Jump to ${sec.title}`}
            className={`h-2 w-2 cursor-pointer rounded-full transition-all duration-200 ${
              activeIndex === idx
                ? 'scale-125 bg-[#9eff1a] shadow-[0_0_8px_#9eff1a]'
                : 'border border-[#e4d5b7]/45 bg-transparent hover:border-[#f0d48a]'
            }`}
          />
        ))}
      </div>

      {/* 3D Page Road with Genie Scroll Stage */}
      <div
        className="relative z-10 h-[100dvh] w-full overflow-hidden"
        style={{
          perspective: metrics.tier === 'mobile' ? '920px' : '1280px',
          perspectiveOrigin: '50% 24%',
        }}
      >
        {/* 3D Highway Perspective Grid visible while dropped flat onto the road */}
        <div
          ref={horizonRef}
          className="mas-road-horizon"
          style={{ opacity: 0 }}
          aria-hidden="true"
        />

        <div
          ref={worldRef}
          className="absolute inset-0 h-full w-full will-change-transform"
          style={{
            transformStyle: 'preserve-3d',
            transformOrigin: '50% 22%',
          }}
        >
          {HOME_SECTIONS.map((sec, idx) => (
            <section
              key={sec.id}
              ref={(el) => {
                slabRefs.current[idx] = el;
              }}
              className="mas-road-slab-v2 absolute inset-0 h-full w-full overflow-hidden"
              style={{
                display: idx === 0 ? 'block' : 'none',
                backfaceVisibility: 'hidden',
              }}
              aria-label={sec.title}
            >
              <span className="mas-road-lane mas-road-lane--left" aria-hidden="true" />
              <span className="mas-road-lane mas-road-lane--right" aria-hidden="true" />

              {renderHomeSectionContent({
                section: sec,
                metrics,
                isHeroActive: idx === 0 && heroSimActive,
                isSectionActive: activeIndex === idx,
                ambientPaused,
                onNavigateToSection: navigateToSection,
                onOpenAdmin,
              })}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
