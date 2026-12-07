import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import type { ViewportMetrics } from '../hooks/useViewportTier.ts';

interface SharkTimelineProps {
  metrics: ViewportMetrics;
  paused: boolean;
}

const TIMELINE_PHASES = [
  { id: 1, code: '01', label: 'Timeline Phase 01' },
  { id: 2, code: '02', label: 'Timeline Phase 02' },
  { id: 3, code: '03', label: 'Timeline Phase 03' },
  { id: 4, code: '04', label: 'Timeline Phase 04' },
  { id: 5, code: '05', label: 'Timeline Phase 05' },
];

// Evaluates sinusoidal current curve in SVG coordinate space (1000 x 220)
function evalCurrentWave(u: number): { x: number; y: number; angleDeg: number } {
  const clamped = Math.max(0.02, Math.min(0.98, u));
  const x = 60 + clamped * 880;
  const wavePhase = clamped * Math.PI * 2.5;
  const y = 110 + Math.sin(wavePhase) * 44;
  // Derivative dy/dx for exact shark swimming heading
  const dydx = (Math.cos(wavePhase) * 44 * (Math.PI * 2.5)) / 880;
  const angleDeg = (Math.atan2(dydx, 1) * 180) / Math.PI;
  return { x, y, angleDeg };
}

/**
 * Extraordinary Animated Shark-Driven MAS Timeline:
 * - Bioluminescent ocean current wave spanning edge-to-edge
 * - Detailed top/3D-shaded Great White Shark (pectoral side fins, dorsal fin, glowing eyes, undulating tail, wake trail)
 *   actively patrolling & darting between milestone nodes with sonar pulse shockwaves!
 */
export default function SharkTimelineSection({ metrics, paused }: SharkTimelineProps) {
  const [activePhase, setActivePhase] = useState(0); // 0..4
  const [lockedByUser, setLockedByUser] = useState(false);

  const sharkGroupRef = useRef<SVGGElement | null>(null);
  const tailPathRef = useRef<SVGPathElement | null>(null);
  const wakeRingRef = useRef<SVGCircleElement | null>(null);
  const progressGlowRef = useRef<SVGPathElement | null>(null);
  const mobileSharkRef = useRef<HTMLDivElement | null>(null);

  const animStateRef = useRef({
    u: 0.08,
    targetU: 0.08,
    dir: 1,
    time: 0,
  });

  const nodeUs = [0.08, 0.29, 0.5, 0.71, 0.92];

  // Auto-advance patrol target when not manually locked by hover/click
  useEffect(() => {
    if (paused || lockedByUser) return;
    const timer = window.setInterval(() => {
      setActivePhase((prev) => (prev + 1) % TIMELINE_PHASES.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [paused, lockedByUser]);

  useEffect(() => {
    animStateRef.current.targetU = nodeUs[activePhase];
  }, [activePhase]);

  // Zero-lag 60-120fps direct SVG transform animation for the swimming Timeline Shark!
  useEffect(() => {
    let rafId: number | null = null;
    let lastNow = performance.now();

    // Build smooth SVG wave path string once
    const samples = 80;
    let d = '';
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const pt = evalCurrentWave(u);
      d += i === 0 ? `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}` : ` L ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
    }
    if (progressGlowRef.current) {
      progressGlowRef.current.setAttribute('d', d);
    }

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.04, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      if (paused) return;

      const st = animStateRef.current;
      st.time += dt;

      const diff = st.targetU - st.u;
      if (Math.abs(diff) > 0.001) {
        st.dir = diff >= 0 ? 1 : -1;
      }
      // Smooth spring-damped pursuit along the ocean current
      const speed = Math.min(1, dt * 3.8);
      st.u += diff * speed;

      const pos = evalCurrentWave(st.u);
      const heading = st.dir === 1 ? pos.angleDeg : pos.angleDeg + 180;
      const flipY = st.dir === 1 ? 1 : -1;

      if (sharkGroupRef.current) {
        sharkGroupRef.current.setAttribute(
          'transform',
          `translate(${pos.x.toFixed(2)}, ${pos.y.toFixed(2)}) rotate(${heading.toFixed(2)}) scale(1, ${flipY})`
        );
      }

      // Live sinusoidal shark caudal tail wag!
      if (tailPathRef.current) {
        const swimAmp = Math.abs(diff) > 0.02 ? 12 : 6.5;
        const wag = Math.sin(st.time * (Math.abs(diff) > 0.02 ? 15 : 8.5)) * swimAmp;
        tailPathRef.current.setAttribute(
          'd',
          `M -22 0 Q -34 ${(wag * 0.45).toFixed(1)} -48 ${(wag - 11).toFixed(1)} L -40 ${wag.toFixed(1)} L -48 ${(wag + 11).toFixed(1)} Q -34 ${(wag * 0.45).toFixed(1)} -22 0 Z`
        );
      }

      if (wakeRingRef.current) {
        const pulse = 18 + ((st.time * 24) % 26);
        const alpha = Math.max(0, 0.55 - (pulse - 18) / 48);
        wakeRingRef.current.setAttribute('cx', pos.x.toFixed(1));
        wakeRingRef.current.setAttribute('cy', pos.y.toFixed(1));
        wakeRingRef.current.setAttribute('r', pulse.toFixed(1));
        wakeRingRef.current.setAttribute('stroke-opacity', alpha.toFixed(2));
      }

      if (mobileSharkRef.current) {
        const pct = st.u * 100;
        mobileSharkRef.current.style.top = `calc(${pct.toFixed(2)}% - 18px)`;
        mobileSharkRef.current.style.transform = `rotate(${st.dir === 1 ? 90 : -90}deg)`;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [paused]);

  const isMobile = metrics.tier === 'mobile';

  return (
    <div className="flex h-full w-full flex-col justify-center px-3 pt-16 pb-6 sm:px-5 sm:pt-20 lg:px-7">
      {/* Header Row */}
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2 sm:mb-4">
        <div>
          <div className="mb-1 flex items-center gap-2.5">
            <span className="rounded border border-[#f0d48a]/35 bg-[#f0d48a]/10 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-[0.18em] text-[#f0d48a]">
              02
            </span>
            <span className="h-[1px] w-12 bg-gradient-to-r from-[#f0d48a] via-[#9eff1a] to-transparent" />
            <span className="font-mono text-[11px] tracking-[0.16em] text-[#9eff1a] uppercase">
              Predator Current Track
            </span>
          </div>
          <h2 className="font-['Syne'] text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
            MAS Timeline
          </h2>
        </div>

        {/* Interactive Phase Selector Pills */}
        <div className="flex items-center gap-1.5">
          {TIMELINE_PHASES.map((ph, idx) => (
            <button
              key={ph.id}
              type="button"
              onClick={() => {
                setLockedByUser(true);
                setActivePhase(idx);
              }}
              onMouseEnter={() => {
                setLockedByUser(true);
                setActivePhase(idx);
              }}
              onMouseLeave={() => setLockedByUser(false)}
              className={`cursor-pointer rounded-full border px-2.5 py-1 font-mono text-[11px] transition-all ${
                activePhase === idx
                  ? 'border-[#9eff1a] bg-[#9eff1a] font-semibold text-[#05060a] shadow-[0_0_16px_rgba(158,255,26,0.45)]'
                  : 'border-white/15 bg-white/[0.03] text-[#e4d5b7] hover:border-[#f0d48a]/45'
              }`}
            >
              {ph.code}
            </button>
          ))}
        </div>
      </div>

      {/* DESKTOP & TABLET: Full-Bleed Animated Swimming Shark Sinusoidal Wave + 5 Interactive Milestone Vaults */}
      {!isMobile ? (
        <div className="relative flex w-full flex-col gap-3">
          {/* Interactive Ocean Current SVG Canvas with Live Swimming 3D-Shaded Great White Shark */}
          <div className="relative h-36 w-full overflow-hidden rounded-2xl border border-[#f0d48a]/20 bg-gradient-to-b from-[#080c15]/90 via-[#060911]/95 to-[#080c15]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] lg:h-44">
            <svg
              viewBox="0 0 1000 220"
              className="h-full w-full"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="mas-current-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#f0d48a" stopOpacity="0.3" />
                  <stop offset="50%" stopColor="#9eff1a" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#f0d48a" stopOpacity="0.3" />
                </linearGradient>
                <linearGradient id="mas-shark-body-grad" x1="100%" y1="0%" x2="0%" y2="0%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="45%" stopColor="#e4d5b7" />
                  <stop offset="100%" stopColor="#9eff1a" />
                </linearGradient>
                <filter id="mas-shark-glow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Background bathymetric sonar grid lines */}
              {[45, 110, 175].map((gy) => (
                <line
                  key={gy}
                  x1="0"
                  y1={gy}
                  x2="1000"
                  y2={gy}
                  stroke="rgba(240,212,138,0.07)"
                  strokeDasharray="6 8"
                />
              ))}

              {/* Glowing Sinusoidal Ocean Current Path */}
              <path
                ref={progressGlowRef}
                fill="none"
                stroke="url(#mas-current-grad)"
                strokeWidth="3.5"
                filter="url(#mas-shark-glow)"
              />

              {/* Milestone Sonar Beacon Nodes along the Wave */}
              {nodeUs.map((u, idx) => {
                const pt = evalCurrentWave(u);
                const isAct = activePhase === idx;
                return (
                  <g
                    key={idx}
                    className="cursor-pointer"
                    onClick={() => {
                      setLockedByUser(true);
                      setActivePhase(idx);
                    }}
                    onMouseEnter={() => {
                      setLockedByUser(true);
                      setActivePhase(idx);
                    }}
                    onMouseLeave={() => setLockedByUser(false)}
                  >
                    {isAct && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="24"
                        fill="rgba(158, 255, 26, 0.12)"
                        stroke="#9eff1a"
                        strokeWidth="1.2"
                        strokeDasharray="4 3"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isAct ? 11 : 8}
                      fill={isAct ? '#9eff1a' : '#090d16'}
                      stroke={isAct ? '#ffffff' : '#f0d48a'}
                      strokeWidth="2"
                    />
                  </g>
                );
              })}

              {/* Expanding Sonar Wake Ring around Swimming Shark */}
              <circle
                ref={wakeRingRef}
                cx="140"
                cy="110"
                r="20"
                fill="none"
                stroke="#9eff1a"
                strokeWidth="1.5"
              />

              {/* LIVE SWIMMING GREAT WHITE SHARK (Snout +X, Swept Side Pectoral Fins, Dorsal Ridge, Glowing Eyes, Undulating Caudal Tail!) */}
              <g ref={sharkGroupRef} filter="url(#mas-shark-glow)">
                {/* Swept Left & Right Side Pectoral Fins */}
                <path
                  d="M 4 -6 Q -6 -26 -18 -30 Q -12 -15 -8 -5 Z"
                  fill="#e4d5b7"
                  opacity="0.92"
                />
                <path
                  d="M 4 6 Q -6 26 -18 30 Q -12 15 -8 5 Z"
                  fill="#e4d5b7"
                  opacity="0.92"
                />
                {/* Pelvic secondary fins */}
                <path d="M -14 -4 L -22 -13 L -19 -3 Z" fill="#e4d5b7" opacity="0.75" />
                <path d="M -14 4 L -22 13 L -19 3 Z" fill="#e4d5b7" opacity="0.75" />

                {/* Live Articulated Caudal Tail Fin */}
                <path
                  ref={tailPathRef}
                  d="M -22 0 L -46 -11 L -39 0 L -46 11 Z"
                  fill="#9eff1a"
                />

                {/* Hydrodynamic Fusiform Torpedo Body & Pointed Snout */}
                <path
                  d="M 32 0 C 24 -9, 10 -12, -4 -10 C -14 -8, -22 -4, -25 0 C -22 4, -14 8, -4 10 C 10 12, 24 9, 32 0 Z"
                  fill="url(#mas-shark-body-grad)"
                  stroke="#ffffff"
                  strokeWidth="0.8"
                />

                {/* Sharp Dorsal Fin Ridge cutting the water along spine */}
                <path
                  d="M 6 0 L -10 -4 L -15 0 L -10 4 Z"
                  fill="#05060a"
                  stroke="#9eff1a"
                  strokeWidth="1"
                />

                {/* Glowing Predator Eyes on both sides of snout */}
                <circle cx="20" cy="-5.2" r="1.9" fill="#05060a" />
                <circle cx="20.4" cy="-5.2" r="1.1" fill="#9eff1a" />
                <circle cx="20" cy="5.2" r="1.9" fill="#05060a" />
                <circle cx="20.4" cy="5.2" r="1.1" fill="#9eff1a" />
              </g>
            </svg>
          </div>

          {/* 5 Edge-to-Edge Milestone Cards Synchronized with the Swimming Shark */}
          <div className="grid w-full grid-cols-5 gap-3 lg:gap-4">
            {TIMELINE_PHASES.map((ph, idx) => {
              const isAct = activePhase === idx;
              return (
                <motion.div
                  key={ph.id}
                  onMouseEnter={() => {
                    setLockedByUser(true);
                    setActivePhase(idx);
                  }}
                  onMouseLeave={() => setLockedByUser(false)}
                  onClick={() => {
                    setLockedByUser(true);
                    setActivePhase(idx);
                  }}
                  animate={{
                    y: isAct ? -6 : 0,
                    scale: isAct ? 1.015 : 1,
                  }}
                  transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                  className={`relative flex min-h-[165px] cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border p-4 transition-colors lg:min-h-[195px] lg:p-5 ${
                    isAct
                      ? 'border-[#9eff1a]/80 bg-gradient-to-b from-[#111a14]/95 to-[#0a0e17]/95 shadow-[0_16px_40px_rgba(158,255,26,0.16)]'
                      : 'border-[#e4d5b7]/15 bg-[#0a0e17]/80 hover:border-[#f0d48a]/40'
                  }`}
                >
                  {/* Top Shark-Fin Corner Accent */}
                  <div className="flex items-center justify-between">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold ${
                        isAct
                          ? 'bg-[#9eff1a] text-[#05060a]'
                          : 'border border-[#f0d48a]/25 bg-[#f0d48a]/10 text-[#f0d48a]'
                      }`}
                    >
                      {ph.code}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isAct
                          ? 'bg-[#9eff1a] shadow-[0_0_10px_#9eff1a]'
                          : 'bg-white/20'
                      }`}
                    />
                  </div>

                  <div>
                    <p className="mb-3 font-mono text-xs tracking-wider text-[#e4d5b7] uppercase">
                      {ph.label}
                    </p>
                    <div className="space-y-2" aria-hidden="true">
                      <span className="block h-2 w-11/12 rounded-full bg-white/15" />
                      <span className="block h-2 w-3/4 rounded-full bg-[#e4d5b7]/15" />
                      <span className="block h-2 w-1/2 rounded-full bg-[#9eff1a]/20" />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      ) : (
        /* MOBILE: Vertical Abyssal Current Rail with Live Vertical Swimming Shark */
        <div className="relative flex w-full gap-3 pl-2">
          {/* Vertical Glowing Current Spine + Swimming Shark */}
          <div className="relative w-8 flex-shrink-0">
            <div className="absolute top-3 bottom-3 left-1/2 w-[2px] -translate-x-1/2 bg-gradient-to-b from-[#f0d48a] via-[#9eff1a] to-[#f0d48a]" />
            <div
              ref={mobileSharkRef}
              className="absolute left-1/2 -ml-4 flex h-8 w-8 items-center justify-center transition-transform"
            >
              <svg viewBox="-35 -25 70 50" className="h-8 w-8 drop-shadow-[0_0_8px_#9eff1a]">
                <path d="M 4 -5 L -14 -20 L -8 -4 Z" fill="#e4d5b7" />
                <path d="M 4 5 L -14 20 L -8 4 Z" fill="#e4d5b7" />
                <path d="M -18 0 L -32 -9 L -27 0 L -32 9 Z" fill="#9eff1a" />
                <path
                  d="M 24 0 C 16 -7, 4 -9, -18 0 C 4 9, 16 7, 24 0 Z"
                  fill="#ffffff"
                />
              </svg>
            </div>
          </div>

          {/* Stacked Mobile Milestone Cards */}
          <div className="flex flex-1 flex-col gap-2">
            {TIMELINE_PHASES.map((ph, idx) => {
              const isAct = activePhase === idx;
              return (
                <button
                  key={ph.id}
                  type="button"
                  onClick={() => {
                    setLockedByUser(true);
                    setActivePhase(idx);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                    isAct
                      ? 'border-[#9eff1a] bg-[#101914]/95 shadow-[0_0_20px_rgba(158,255,26,0.16)]'
                      : 'border-white/12 bg-[#0a0e17]/80'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                        isAct ? 'bg-[#9eff1a] text-[#05060a]' : 'text-[#f0d48a]'
                      }`}
                    >
                      {ph.code}
                    </span>
                    <span className="font-mono text-xs tracking-wider text-[#e4d5b7] uppercase">
                      {ph.label}
                    </span>
                  </div>
                  <span className="h-2 w-12 rounded-full bg-white/15" />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
