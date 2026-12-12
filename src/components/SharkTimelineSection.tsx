import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Radio, Trophy } from 'lucide-react';
import type { ViewportMetrics } from '../hooks/useViewportTier.ts';
import { MAS_TIMELINE_MILESTONES } from '../data/masContent.ts';

interface SharkTimelineProps {
  metrics: ViewportMetrics;
  paused: boolean;
}

const NODE_US = [0.16, 0.5, 0.84];
const PHASE_ICONS = [Calendar, Radio, Trophy];

// Evaluates sinusoidal current curve in SVG coordinate space (1000 x 210)
function evalCurrentWave(u: number): { x: number; y: number; angleDeg: number } {
  const clamped = Math.max(0.02, Math.min(0.98, u));
  const x = 60 + clamped * 880;
  const wavePhase = clamped * Math.PI * 2.2;
  const y = 105 + Math.sin(wavePhase) * 42;
  const dydx = (Math.cos(wavePhase) * 42 * (Math.PI * 2.2)) / 880;
  const angleDeg = (Math.atan2(dydx, 1) * 180) / Math.PI;
  return { x, y, angleDeg };
}

export default function SharkTimelineSection({ metrics, paused }: SharkTimelineProps) {
  const [activePhase, setActivePhase] = useState(0); // 0..2
  const [lockedByUser, setLockedByUser] = useState(false);

  const sharkGroupRef = useRef<SVGGElement | null>(null);
  const tailPathRef = useRef<SVGPathElement | null>(null);
  const wakeRingRef = useRef<SVGCircleElement | null>(null);
  const progressGlowRef = useRef<SVGPathElement | null>(null);
  const mobileSharkRef = useRef<HTMLDivElement | null>(null);

  const animStateRef = useRef({
    u: NODE_US[0],
    targetU: NODE_US[0],
    dir: 1,
    time: 0,
  });

  useEffect(() => {
    if (paused || lockedByUser) return;
    const timer = window.setInterval(() => {
      setActivePhase((prev) => (prev + 1) % MAS_TIMELINE_MILESTONES.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [paused, lockedByUser]);

  useEffect(() => {
    animStateRef.current.targetU = NODE_US[activePhase];
  }, [activePhase]);

  useEffect(() => {
    let rafId: number | null = null;
    let lastNow = performance.now();

    const samples = 80;
    let d = '';
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const pt = evalCurrentWave(u);
      d +=
        i === 0
          ? `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`
          : ` L ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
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
      const speed = Math.min(1, dt * 3.6);
      st.u += diff * speed;

      const pos = evalCurrentWave(st.u);
      const heading = st.dir === 1 ? pos.angleDeg : pos.angleDeg + 180;
      const flipY = st.dir === 1 ? 1 : -1;

      if (sharkGroupRef.current) {
        sharkGroupRef.current.setAttribute(
          'transform',
          `translate(${pos.x.toFixed(2)}, ${pos.y.toFixed(2)}) rotate(${heading.toFixed(
            2
          )}) scale(1, ${flipY})`
        );
      }

      if (tailPathRef.current) {
        const swimAmp = Math.abs(diff) > 0.02 ? 12 : 6.5;
        const wag = Math.sin(st.time * (Math.abs(diff) > 0.02 ? 15 : 8.5)) * swimAmp;
        tailPathRef.current.setAttribute(
          'd',
          `M -22 0 Q -34 ${(wag * 0.45).toFixed(1)} -48 ${(wag - 11).toFixed(
            1
          )} L -40 ${wag.toFixed(1)} L -48 ${(wag + 11).toFixed(1)} Q -34 ${(
            wag * 0.45
          ).toFixed(1)} -22 0 Z`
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
    <div
      data-mas-scrollable="true"
      className="flex h-full w-full flex-col justify-center overflow-y-auto px-3 pt-16 pb-6 sm:px-5 sm:pt-20 lg:overflow-hidden lg:px-7"
    >
      {/* Header Row */}
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2 sm:mb-4">
        <div>
          <div className="mb-1 flex items-center gap-2.5">
            <span className="rounded border border-[#f0d48a]/35 bg-[#f0d48a]/10 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-[0.18em] text-[#f0d48a]">
              02
            </span>
            <span className="h-[1px] w-12 bg-gradient-to-r from-[#f0d48a] via-[#9eff1a] to-transparent" />
            <span className="font-mono text-[11px] tracking-[0.16em] text-[#9eff1a] uppercase">
              GES 2027 · Official Schedule
            </span>
          </div>
          <h2 className="font-['Syne'] text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
            MAS Timeline
          </h2>
        </div>

        {/* Interactive Date Selector Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {MAS_TIMELINE_MILESTONES.map((ms, idx) => (
            <button
              key={ms.id}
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
              className={`cursor-pointer rounded-full border px-3 py-1 font-mono text-[11px] transition-all ${
                activePhase === idx
                  ? 'border-[#9eff1a] bg-[#9eff1a] font-semibold text-[#05060a] shadow-[0_0_16px_rgba(158,255,26,0.45)]'
                  : 'border-white/15 bg-white/[0.03] text-[#e4d5b7] hover:border-[#f0d48a]/45'
              }`}
            >
              {ms.date}
            </button>
          ))}
        </div>
      </div>

      {/* DESKTOP & TABLET: Swimming Shark Ocean Current + 3 Rich Official Milestone Vaults */}
      {!isMobile ? (
        <div className="relative flex w-full flex-col gap-3.5">
          <div className="relative h-32 w-full overflow-hidden rounded-2xl border border-[#f0d48a]/20 bg-gradient-to-b from-[#080c15]/90 via-[#060911]/95 to-[#080c15]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] lg:h-40">
            <svg
              viewBox="0 0 1000 210"
              className="h-full w-full"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="mas-current-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#f0d48a" stopOpacity="0.35" />
                  <stop offset="50%" stopColor="#9eff1a" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#f0d48a" stopOpacity="0.35" />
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

              {[45, 105, 165].map((gy) => (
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

              <path
                ref={progressGlowRef}
                fill="none"
                stroke="url(#mas-current-grad)"
                strokeWidth="3.8"
                filter="url(#mas-shark-glow)"
              />

              {/* 3 Official January Sonar Beacons */}
              {NODE_US.map((u, idx) => {
                const pt = evalCurrentWave(u);
                const isAct = activePhase === idx;
                const ms = MAS_TIMELINE_MILESTONES[idx];
                return (
                  <g
                    key={ms.id}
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
                        r="26"
                        fill="rgba(158, 255, 26, 0.14)"
                        stroke="#9eff1a"
                        strokeWidth="1.4"
                        strokeDasharray="4 3"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isAct ? 12 : 9}
                      fill={isAct ? '#9eff1a' : '#090d16'}
                      stroke={isAct ? '#ffffff' : '#f0d48a'}
                      strokeWidth="2.2"
                    />
                    <text
                      x={pt.x}
                      y={pt.y > 108 ? pt.y - 24 : pt.y + 32}
                      textAnchor="middle"
                      fill={isAct ? '#9eff1a' : '#e4d5b7'}
                      fontSize="13"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="600"
                    >
                      {ms.date.toUpperCase()}
                    </text>
                  </g>
                );
              })}

              <circle
                ref={wakeRingRef}
                cx="200"
                cy="105"
                r="20"
                fill="none"
                stroke="#9eff1a"
                strokeWidth="1.5"
              />

              {/* Live Swimming Great White Shark */}
              <g ref={sharkGroupRef} filter="url(#mas-shark-glow)">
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
                <path d="M -14 -4 L -22 -13 L -19 -3 Z" fill="#e4d5b7" opacity="0.75" />
                <path d="M -14 4 L -22 13 L -19 3 Z" fill="#e4d5b7" opacity="0.75" />
                <path
                  ref={tailPathRef}
                  d="M -22 0 L -46 -11 L -39 0 L -46 11 Z"
                  fill="#9eff1a"
                />
                <path
                  d="M 32 0 C 24 -9, 10 -12, -4 -10 C -14 -8, -22 -4, -25 0 C -22 4, -14 8, -4 10 C 10 12, 24 9, 32 0 Z"
                  fill="url(#mas-shark-body-grad)"
                  stroke="#ffffff"
                  strokeWidth="0.8"
                />
                <path
                  d="M 6 0 L -10 -4 L -15 0 L -10 4 Z"
                  fill="#05060a"
                  stroke="#9eff1a"
                  strokeWidth="1"
                />
                <circle cx="20" cy="-5.2" r="1.9" fill="#05060a" />
                <circle cx="20.4" cy="-5.2" r="1.1" fill="#9eff1a" />
                <circle cx="20" cy="5.2" r="1.9" fill="#05060a" />
                <circle cx="20.4" cy="5.2" r="1.1" fill="#9eff1a" />
              </g>
            </svg>
          </div>

          {/* 3 Detailed Milestone Vault Cards */}
          <div className="grid w-full grid-cols-3 gap-3.5 lg:gap-5">
            {MAS_TIMELINE_MILESTONES.map((ms, idx) => {
              const isAct = activePhase === idx;
              const Icon = PHASE_ICONS[idx % PHASE_ICONS.length];
              return (
                <motion.div
                  key={ms.id}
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
                  className={`relative flex min-h-[195px] cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border p-5 transition-colors lg:min-h-[220px] lg:p-6 ${
                    isAct
                      ? 'border-[#9eff1a]/85 bg-gradient-to-b from-[#111b15]/95 to-[#090d16]/95 shadow-[0_18px_44px_rgba(158,255,26,0.18)]'
                      : 'border-[#e4d5b7]/16 bg-[#0a0e17]/85 hover:border-[#f0d48a]/45'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-md px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase ${
                        isAct
                          ? 'bg-[#9eff1a] text-[#05060a]'
                          : 'border border-[#f0d48a]/30 bg-[#f0d48a]/10 text-[#f0d48a]'
                      }`}
                    >
                      {ms.statusTag}
                    </span>
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-xl border ${
                        isAct
                          ? 'border-[#9eff1a]/45 bg-[#9eff1a]/15 text-[#9eff1a]'
                          : 'border-white/10 bg-white/[0.03] text-[#e4d5b7]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>

                  <div className="my-2">
                    <div className="font-['Syne'] text-2xl font-extrabold text-[#f0d48a] lg:text-3xl">
                      {ms.date}
                    </div>
                    <h3 className="mt-1 font-sans text-base font-bold text-white lg:text-lg">
                      {ms.title}
                    </h3>
                    <p className="font-mono text-[11px] text-[#9eff1a]/85">
                      {ms.subtitle}
                    </p>
                  </div>

                  <p className="text-xs leading-relaxed text-white/72 lg:text-[13px]">
                    {ms.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      ) : (
        /* MOBILE: Vertical Abyssal Current Rail with Live Vertical Swimming Shark + 3 Detailed Milestone Cards */
        <div className="relative flex w-full gap-3 pl-1">
          <div className="relative w-8 flex-shrink-0">
            <div className="absolute top-4 bottom-4 left-1/2 w-[2px] -translate-x-1/2 bg-gradient-to-b from-[#f0d48a] via-[#9eff1a] to-[#f0d48a]" />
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

          <div className="flex flex-1 flex-col gap-2.5">
            {MAS_TIMELINE_MILESTONES.map((ms, idx) => {
              const isAct = activePhase === idx;
              return (
                <button
                  key={ms.id}
                  type="button"
                  onClick={() => {
                    setLockedByUser(true);
                    setActivePhase(idx);
                  }}
                  className={`flex w-full flex-col gap-1.5 rounded-2xl border p-3.5 text-left transition-all ${
                    isAct
                      ? 'border-[#9eff1a] bg-[#101914]/95 shadow-[0_0_22px_rgba(158,255,26,0.16)]'
                      : 'border-white/12 bg-[#0a0e17]/85'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="font-['Syne'] text-lg font-extrabold text-[#f0d48a]">
                      {ms.date}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                        isAct
                          ? 'bg-[#9eff1a] text-[#05060a]'
                          : 'border border-white/15 text-[#e4d5b7]'
                      }`}
                    >
                      {ms.code}
                    </span>
                  </div>
                  <div className="font-sans text-sm font-bold text-white">
                    {ms.title}
                  </div>
                  <p className="text-xs leading-relaxed text-white/70">
                    {ms.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
