import React, { useState, useEffect, useRef, useCallback } from 'react';
import { HOME_SECTIONS, renderHomeSectionContent } from './HomeSections.jsx';

// Quintic smoothstep for ultra-smooth highway acceleration & deceleration
function quinticEaseInOut(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function cubicOut(t) {
  return 1 - Math.pow(1 - t, 3);
}

export default function PageRoadHomePage({ metrics, isRevealed }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [ambientPaused, setAmbientPaused] = useState(false);

  // Render state driven at 60-120fps during Page Road Genie transitions
  const [renderRoad, setRenderRoad] = useState({
    pos: 0, // continuous float 0..(N-1)
    tilt: 0, // 0 = upright flat screen, 1 = dropped flat into 3D road
    geniePinch: 0, // sinuous Genie funnel pinch envelope during drop & rise
    direction: 1, // +1 forward down road, -1 backward up road
    isMoving: false,
  });

  const animRef = useRef({
    rafId: null,
    pos: 0,
    tilt: 0,
    targetIndex: 0,
    isMoving: false,
    wheelLockUntil: 0,
    touchStartY: null,
    touchStartX: null,
  });

  const navigateToSection = useCallback(
    (rawTarget) => {
      const maxIdx = HOME_SECTIONS.length - 1;
      const targetIndex = Math.max(0, Math.min(maxIdx, rawTarget));
      const st = animRef.current;

      if (!st.isMoving && Math.abs(st.pos - targetIndex) < 0.001) {
        return;
      }

      if (st.rafId) {
        cancelAnimationFrame(st.rafId);
        st.rafId = null;
      }

      setActiveIndex(targetIndex);

      // Respect reduced motion preference cleanly
      if (metrics.reducedMotion) {
        st.pos = targetIndex;
        st.tilt = 0;
        st.targetIndex = targetIndex;
        st.isMoving = false;
        setRenderRoad({
          pos: targetIndex,
          tilt: 0,
          geniePinch: 0,
          direction: 1,
          isMoving: false,
        });
        return;
      }

      const startPos = st.pos;
      const startTilt = st.tilt;
      const distance = Math.abs(targetIndex - startPos);
      const direction = targetIndex >= startPos ? 1 : -1;

      st.targetIndex = targetIndex;
      st.isMoving = true;

      // Scale duration smoothly with section jump distance (e.g. 1->2 vs 1->3 vs 5->3 vs 1->7)
      const alreadyTilted = startTilt > 0.35;
      const dropPhase = alreadyTilted ? 0.12 : 0.25;
      const risePhase = 0.25;
      const totalDuration =
        (alreadyTilted ? 0.72 : 0.96) + Math.min(1.05, Math.pow(distance, 0.68) * 0.28);

      const t0 = performance.now();

      const step = (now) => {
        const u = Math.min(1, (now - t0) / (totalDuration * 1000));

        // 1. Genie Drop Flat -> Highway Cruise -> Genie Rise Upright
        let tilt = 1;
        let geniePinch = 0;

        if (u < dropPhase) {
          const p = u / dropPhase;
          tilt = startTilt + (1 - startTilt) * cubicOut(p);
          // Classic Genie funnel waist curve peaking mid-drop
          geniePinch = Math.sin(p * Math.PI) * (1 - startTilt * 0.6);
        } else if (u > 1 - risePhase) {
          const p = (u - (1 - risePhase)) / risePhase;
          tilt = 1 - quinticEaseInOut(p);
          // Reverse Genie funnel curve peaking mid-rise
          geniePinch = -Math.sin(p * Math.PI) * 0.92;
        } else {
          tilt = 1;
          geniePinch = 0;
        }

        // 2. Camera position traveling over the flat-dropped road across all intermediate sections
        const travelStart = dropPhase * 0.52;
        const travelEnd = 1 - risePhase * 0.48;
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
          setRenderRoad({
            pos: targetIndex,
            tilt: 0,
            geniePinch: 0,
            direction,
            isMoving: false,
          });
          return;
        }

        setRenderRoad({
          pos,
          tilt,
          geniePinch,
          direction,
          isMoving: true,
        });

        st.rafId = requestAnimationFrame(step);
      };

      st.rafId = requestAnimationFrame(step);
    },
    [metrics.reducedMotion]
  );

  // Wheel, Keyboard, and Touch gesture bindings for forward & backward road scrolling
  useEffect(() => {
    if (!isRevealed) return;

    const handleWheel = (e) => {
      if (Math.abs(e.deltaY) < 18) return;
      const now = performance.now();
      const st = animRef.current;
      if (now < st.wheelLockUntil) return;

      const stepDir = e.deltaY > 0 ? 1 : -1;
      const baseIdx = st.isMoving ? st.targetIndex : Math.round(st.pos);
      const nextIdx = Math.max(0, Math.min(HOME_SECTIONS.length - 1, baseIdx + stepDir));

      if (nextIdx !== baseIdx) {
        st.wheelLockUntil = now + 460;
        navigateToSection(nextIdx);
      }
    };

    const handleKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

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
      } else if (e.key >= '1' && e.key <= '7') {
        navigateToSection(Number(e.key) - 1);
      }
    };

    const handleTouchStart = (e) => {
      if (e.touches.length !== 1) return;
      animRef.current.touchStartY = e.touches[0].clientY;
      animRef.current.touchStartX = e.touches[0].clientX;
    };

    const handleTouchEnd = (e) => {
      const st = animRef.current;
      if (st.touchStartY === null || !e.changedTouches.length) return;
      const dy = st.touchStartY - e.changedTouches[0].clientY;
      const dx = Math.abs(st.touchStartX - e.changedTouches[0].clientX);
      st.touchStartY = null;
      st.touchStartX = null;

      // Ignore horizontal dock swipes or tiny taps (e.g. MAS scatter touches)
      if (Math.abs(dy) < 52 || dx > Math.abs(dy)) return;

      const stepDir = dy > 0 ? 1 : -1;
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
      if (animRef.current.rafId) {
        cancelAnimationFrame(animRef.current.rafId);
      }
    };
  }, []);

  // Compute 3D Highway World & Genie Deformation Transforms
  const isMobile = metrics.tier === 'mobile';
  const roadPitch = metrics.height + (isMobile ? 76 : 110);
  const maxTiltDeg = isMobile ? 56 : 63;
  const tiltDeg = renderRoad.tilt * maxTiltDeg;
  const pullBackZ = renderRoad.tilt * (isMobile ? -220 : -340);
  const dropY = renderRoad.tilt * (isMobile ? 32 : 52);

  // Genie funnel waist pinch + dynamic trapezium clip-path during drop & rise
  const pinchAbs = Math.abs(renderRoad.geniePinch);
  const worldScaleX = 1 - renderRoad.tilt * 0.12 - pinchAbs * 0.08;

  const worldTransform =
    renderRoad.tilt === 0 && !renderRoad.isMoving
      ? 'none'
      : `translate3d(0px, ${dropY.toFixed(1)}px, ${pullBackZ.toFixed(1)}px) rotateX(${tiltDeg.toFixed(2)}deg) scaleX(${worldScaleX.toFixed(4)})`;

  return (
    <div className="mas-home-root">
      {/* Executive Top Navigation */}
      <nav className="mas-top-nav" aria-label="Home Page Sections">
        <button
          type="button"
          className="mas-brand"
          onClick={() => navigateToSection(0)}
          title="Return to Hero section"
        >
          <img
            src="/ecell-logo-circle.png"
            alt="E-Cell IIT Kharagpur"
            className="mas-brand__logo"
          />
          <span className="mas-brand__text">
            <span className="mas-brand__name">MAS</span>
            <span className="mas-brand__sub">IIT Kharagpur</span>
          </span>
        </button>

        <div className="mas-nav-links">
          {HOME_SECTIONS.map((sec, idx) => (
            <button
              key={sec.id}
              type="button"
              className={`mas-nav-btn ${activeIndex === idx ? 'is-active' : ''}`}
              onClick={() => navigateToSection(idx)}
            >
              {sec.label}
            </button>
          ))}
        </div>

        <div className="mas-nav-controls">
          <button
            type="button"
            className="mas-motion-toggle"
            onClick={() => setAmbientPaused((p) => !p)}
          >
            {ambientPaused ? 'Play Motion' : 'Pause Motion'}
          </button>
        </div>
      </nav>

      {/* Desktop Right Road Milestone Rail (supports instant multi-section jumps like 1->3 or 5->3) */}
      <div className="mas-road-rail" role="navigation" aria-label="Road Milestones">
        {HOME_SECTIONS.map((sec, idx) => (
          <button
            key={sec.id}
            type="button"
            className={`mas-rail-dot ${activeIndex === idx ? 'is-active' : ''}`}
            onClick={() => navigateToSection(idx)}
            title={`${sec.number} — ${sec.title}`}
            aria-label={`Go to section ${sec.number}: ${sec.title}`}
          />
        ))}
      </div>

      {/* Tablet & Mobile Bottom Floating Road Dock */}
      <div className="mas-mobile-dock" role="navigation" aria-label="Mobile Section Dock">
        {HOME_SECTIONS.map((sec, idx) => (
          <button
            key={sec.id}
            type="button"
            className={`mas-dock-pill ${activeIndex === idx ? 'is-active' : ''}`}
            onClick={() => navigateToSection(idx)}
          >
            {sec.number} {sec.label}
          </button>
        ))}
      </div>

      {/* Subtle Road HUD Status Pill */}
      <div className="mas-road-hud-status" aria-live="polite">
        <span className="mas-road-hud-status__dot" />
        <span>
          {renderRoad.isMoving
            ? `ROAD SCROLL ${renderRoad.direction > 0 ? 'FORWARD' : 'REVERSE'} → ${HOME_SECTIONS[activeIndex].number}`
            : `${HOME_SECTIONS[activeIndex].number} / 07 — ${HOME_SECTIONS[activeIndex].label.toUpperCase()}`}
        </span>
      </div>

      {/* 3D Page Road Viewport */}
      <div className="mas-road-viewport">
        <div
          className="mas-road-horizon"
          style={{ opacity: Math.min(1, renderRoad.tilt * 1.15) }}
          aria-hidden="true"
        />

        <div className="mas-road-world" style={{ transform: worldTransform }}>
          {HOME_SECTIONS.map((sec, idx) => {
            // Relative road distance from camera:
            // rel > 0 => ahead in the 3D horizon (-Y in rotated road plane)
            // rel < 0 => behind/passed beneath the camera (+Y in rotated road plane)
            const rel = idx - renderRoad.pos;
            const absRel = Math.abs(rel);

            // Cull far-off slabs only when completely resting upright
            if (!renderRoad.isMoving && renderRoad.tilt === 0 && idx !== activeIndex) {
              return null;
            }
            if (absRel > 4.6) {
              return null;
            }

            // Road coordinate along local Y: negative Y stretches forward into 3D horizon!
            const slabY = -rel * roadPitch;

            // Subtle Genie ribbon wave curve along the highway + funnel pinch on the active slab
            const genieCurveZ =
              renderRoad.tilt > 0.01
                ? Math.sin(rel * 0.85) * 34 * renderRoad.tilt +
                  renderRoad.geniePinch * 55 * Math.exp(-absRel * 1.4)
                : 0;

            const genieLocalScaleX =
              1 - pinchAbs * 0.14 * Math.exp(-absRel * 1.8);
            const genieSkewX =
              renderRoad.geniePinch * 2.6 * Math.exp(-absRel * 1.5);

            // Smooth distance fog fade far down the horizon or behind camera
            let slabOpacity = 1;
            if (rel < -0.55) {
              slabOpacity = Math.max(0, 1 - (-rel - 0.55) * 1.55);
            } else if (rel > 2.6) {
              slabOpacity = Math.max(0.15, 1 - (rel - 2.6) * 0.45);
            }

            const slabTransform =
              renderRoad.tilt === 0 && !renderRoad.isMoving
                ? 'none'
                : `translate3d(0px, ${slabY.toFixed(1)}px, ${genieCurveZ.toFixed(1)}px) scaleX(${genieLocalScaleX.toFixed(4)}) skewX(${genieSkewX.toFixed(2)}deg)`;

            const isHeroActive =
              idx === 0 &&
              (activeIndex === 0 || (renderRoad.isMoving && absRel < 1.8));

            return (
              <section
                key={sec.id}
                id={`mas-sec-${sec.id}`}
                className={`mas-road-slab ${
                  renderRoad.tilt > 0.08 ? 'mas-road-slab--tilted' : ''
                }`}
                style={{
                  transform: slabTransform,
                  opacity: slabOpacity,
                  pointerEvents:
                    !renderRoad.isMoving && idx === activeIndex ? 'auto' : 'none',
                }}
                aria-label={sec.title}
              >
                <span className="mas-road-slab__lane-left" aria-hidden="true" />
                <span className="mas-road-slab__lane-right" aria-hidden="true" />
                {idx < HOME_SECTIONS.length - 1 && (
                  <div className="mas-road-slab__connector" aria-hidden="true" />
                )}
                <div className="mas-road-slab__badge" aria-hidden="true">
                  {sec.number} · {sec.label}
                </div>

                {renderHomeSectionContent({
                  section: sec,
                  metrics,
                  isHeroActive,
                  ambientPaused,
                })}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
