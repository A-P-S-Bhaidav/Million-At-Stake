import React, { useState, useEffect, useRef } from 'react';
import type { ViewportMetrics } from '../hooks/useViewportTier.ts';
import { MAS_TIMELINE_MILESTONES } from '../data/masContent.ts';

interface SharkTimelineProps {
  metrics: ViewportMetrics;
  paused: boolean;
}

// Exact centers of the 3 columns / rows (1/6, 3/6, 5/6)
const NODE_POSITIONS = [1 / 6, 0.5, 5 / 6];

interface WakeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

// Half-width profile of a top-down great white shark along normalized spine s in [0..1]
function sharkHalfWidth(s: number): number {
  if (s < 0.08) {
    // Pointed hydrodynamic snout
    return Math.pow(s / 0.08, 0.72) * 0.48;
  }
  if (s < 0.28) {
    // Widening head to pectoral girdle
    const t = (s - 0.08) / 0.2;
    return 0.48 + Math.sin(t * Math.PI * 0.5) * 0.52;
  }
  if (s < 0.78) {
    // Smooth muscular taper toward caudal peduncle
    const t = (s - 0.28) / 0.5;
    return 1.0 * (1 - 0.84 * Math.pow(t, 1.25));
  }
  if (s < 0.86) {
    // Narrow caudal peduncle keel
    return 0.16;
  }
  // Caudal fin base flare
  const t = (s - 0.86) / 0.14;
  return 0.16 + t * 0.12;
}

function evalTrackPoint(
  u: number,
  width: number,
  height: number,
  vertical: boolean,
  time: number
): { x: number; y: number; tx: number; ty: number; nx: number; ny: number } {
  const eps = 0.002;
  const sample = (param: number) => {
    const c = Math.max(0.02, Math.min(0.98, param));
    const wave = Math.sin(c * Math.PI * 2.0 + time * 0.25);
    if (!vertical) {
      const x = c * width;
      const amp = Math.min(26, height * 0.16);
      const y = height * 0.5 + wave * amp;
      return { x, y };
    } else {
      const y = c * height;
      const amp = Math.min(11, width * 0.18);
      const x = width * 0.5 + wave * amp;
      return { x, y };
    }
  };

  const p = sample(u);
  const pPrev = sample(u - eps);
  const pNext = sample(u + eps);
  const dx = pNext.x - pPrev.x;
  const dy = pNext.y - pPrev.y;
  const len = Math.hypot(dx, dy) || 1;
  const tx = dx / len;
  const ty = dy / len;
  return { x: p.x, y: p.y, tx, ty, nx: -ty, ny: tx };
}

export default function SharkTimelineSection({ metrics, paused }: SharkTimelineProps) {
  const [activePhase, setActivePhase] = useState(0);
  const [lockedByUser, setLockedByUser] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const isMobile = metrics.tier === 'mobile';

  const simRef = useRef({
    u: NODE_POSITIONS[0],
    vel: 0,
    targetU: NODE_POSITIONS[0],
    dir: 1,
    headingSign: 1,
    time: 0,
    swimPhase: 0,
    wake: [] as WakeParticle[],
    emitAcc: 0,
  });

  useEffect(() => {
    if (paused || lockedByUser) return;
    const timer = window.setInterval(() => {
      setActivePhase((prev) => (prev + 1) % MAS_TIMELINE_MILESTONES.length);
    }, 3800);
    return () => window.clearInterval(timer);
  }, [paused, lockedByUser]);

  useEffect(() => {
    simRef.current.targetU = NODE_POSITIONS[activePhase];
  }, [activePhase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = containerRef.current;
    if (!canvas || !wrap) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;

    const syncSize = () => {
      const rect = wrap.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(wrap);

    let rafId: number | null = null;
    let lastNow = performance.now();

    const drawArticulatedShark = (
      headU: number,
      direction: number,
      speedNorm: number,
      swimPhase: number,
      t: number
    ) => {
      const trackSpan = isMobile ? height : width;
      const sharkLengthPx = isMobile
        ? Math.min(68, Math.max(50, height * 0.13))
        : Math.min(126, Math.max(84, width * 0.095));
      const maxHalfGirth = sharkLengthPx * 0.135;
      const duTotal = (sharkLengthPx / Math.max(120, trackSpan)) * direction;

      const N = 18;
      const spine: Array<{
        x: number;
        y: number;
        tx: number;
        ty: number;
        nx: number;
        ny: number;
        s: number;
      }> = [];

      for (let i = 0; i < N; i++) {
        const s = i / (N - 1); // 0 = snout, 1 = tail tip
        const uSample = Math.max(0.025, Math.min(0.975, headU - duTotal * s));
        const base = evalTrackPoint(uSample, width, height, isMobile, t);

        // Forward tangent points in travel direction
        const ftx = base.tx * direction;
        const fty = base.ty * direction;
        const fnx = -fty;
        const fny = ftx;

        // Travelling S-wave lateral undulation (minimal at head, strong at caudal peduncle/tail)
        const waveEnvelope = (0.04 + 0.96 * Math.pow(s, 1.75)) * sharkLengthPx * (0.055 + speedNorm * 0.055);
        const lateral = Math.sin(swimPhase - s * 4.4) * waveEnvelope;

        spine.push({
          x: base.x + fnx * lateral,
          y: base.y + fny * lateral,
          tx: ftx,
          ty: fty,
          nx: fnx,
          ny: fny,
          s,
        });
      }

      // Recompute local tangents/normals along actual undulating spine for smooth hull contours
      for (let i = 0; i < N; i++) {
        const prev = spine[Math.max(0, i - 1)];
        const next = spine[Math.min(N - 1, i + 1)];
        // Vector pointing from tail -> snout (forward)
        const dx = prev.x - next.x;
        const dy = prev.y - next.y;
        const len = Math.hypot(dx, dy) || 1;
        spine[i].tx = dx / len;
        spine[i].ty = dy / len;
        spine[i].nx = -spine[i].ty;
        spine[i].ny = spine[i].tx;
      }

      // 1. Swept Falcate Pectoral Fins (at s ~ 0.27)
      const pect = spine[5];
      const pectBack = spine[8];
      if (pect && pectBack) {
        const finSpan = sharkLengthPx * 0.36;
        for (const side of [-1, 1]) {
          const rootX = pect.x + pect.nx * side * (maxHalfGirth * 0.72);
          const rootY = pect.y + pect.ny * side * (maxHalfGirth * 0.72);
          const tipX =
            pect.x +
            pect.nx * side * finSpan -
            pect.tx * (sharkLengthPx * 0.19);
          const tipY =
            pect.y +
            pect.ny * side * finSpan -
            pect.ty * (sharkLengthPx * 0.19);
          const trailX =
            pectBack.x + pectBack.nx * side * (maxHalfGirth * 0.55);
          const trailY =
            pectBack.y + pectBack.ny * side * (maxHalfGirth * 0.55);
          const leadCtrlX =
            rootX + pect.nx * side * (finSpan * 0.52) + pect.tx * (sharkLengthPx * 0.02);
          const leadCtrlY =
            rootY + pect.ny * side * (finSpan * 0.52) + pect.ty * (sharkLengthPx * 0.02);

          ctx.beginPath();
          ctx.moveTo(rootX, rootY);
          ctx.quadraticCurveTo(leadCtrlX, leadCtrlY, tipX, tipY);
          ctx.quadraticCurveTo(
            (tipX + trailX) * 0.5 - pect.tx * (sharkLengthPx * 0.02),
            (tipY + trailY) * 0.5 - pect.ty * (sharkLengthPx * 0.02),
            trailX,
            trailY
          );
          ctx.closePath();
          ctx.fillStyle = 'rgba(228, 213, 183, 0.72)';
          ctx.fill();
        }
      }

      // 2. Pelvic Fins (subtle secondary pair at s ~ 0.64)
      const pelv = spine[11];
      const pelvBack = spine[13];
      if (pelv && pelvBack) {
        const pSpan = sharkLengthPx * 0.13;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(
            pelv.x + pelv.nx * side * (maxHalfGirth * 0.25),
            pelv.y + pelv.ny * side * (maxHalfGirth * 0.25)
          );
          ctx.lineTo(
            pelv.x + pelv.nx * side * pSpan - pelv.tx * (sharkLengthPx * 0.08),
            pelv.y + pelv.ny * side * pSpan - pelv.ty * (sharkLengthPx * 0.08)
          );
          ctx.lineTo(
            pelvBack.x + pelvBack.nx * side * (maxHalfGirth * 0.18),
            pelvBack.y + pelvBack.ny * side * (maxHalfGirth * 0.18)
          );
          ctx.closePath();
          ctx.fillStyle = 'rgba(228, 213, 183, 0.48)';
          ctx.fill();
        }
      }

      // 3. Crescent Caudal Tail Fin (anchored at peduncle spine[15]..spine[17])
      const tailRoot = spine[14];
      const tailTip = spine[17];
      if (tailRoot && tailTip) {
        const lobeSpread = sharkLengthPx * 0.24;
        const forkX = tailTip.x + tailTip.tx * (sharkLengthPx * 0.045);
        const forkY = tailTip.y + tailTip.ty * (sharkLengthPx * 0.045);
        const lobeAX =
          tailTip.x + tailTip.nx * lobeSpread - tailTip.tx * (sharkLengthPx * 0.07);
        const lobeAY =
          tailTip.y + tailTip.ny * lobeSpread - tailTip.ty * (sharkLengthPx * 0.07);
        const lobeBX =
          tailTip.x - tailTip.nx * (lobeSpread * 0.88) - tailTip.tx * (sharkLengthPx * 0.06);
        const lobeBY =
          tailTip.y - tailTip.ny * (lobeSpread * 0.88) - tailTip.ty * (sharkLengthPx * 0.06);

        ctx.beginPath();
        ctx.moveTo(tailRoot.x, tailRoot.y);
        ctx.quadraticCurveTo(
          tailTip.x + tailTip.nx * (lobeSpread * 0.55),
          tailTip.y + tailTip.ny * (lobeSpread * 0.55),
          lobeAX,
          lobeAY
        );
        ctx.quadraticCurveTo(forkX, forkY, lobeBX, lobeBY);
        ctx.quadraticCurveTo(
          tailTip.x - tailTip.nx * (lobeSpread * 0.5),
          tailTip.y - tailTip.ny * (lobeSpread * 0.5),
          tailRoot.x,
          tailRoot.y
        );
        ctx.closePath();
        ctx.fillStyle = '#9eff1a';
        ctx.fill();
      }

      // 4. Sculpted Main Body Hull
      const leftPts: Array<{ x: number; y: number }> = [];
      const rightPts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= 15; i++) {
        const node = spine[i];
        const hw = sharkHalfWidth(node.s) * maxHalfGirth;
        leftPts.push({ x: node.x + node.nx * hw, y: node.y + node.ny * hw });
        rightPts.push({ x: node.x - node.nx * hw, y: node.y - node.ny * hw });
      }

      const nose = spine[0];
      const peduncle = spine[15];
      const bodyGrad = ctx.createLinearGradient(
        nose.x,
        nose.y,
        peduncle.x,
        peduncle.y
      );
      bodyGrad.addColorStop(0, '#ffffff');
      bodyGrad.addColorStop(0.55, '#e8dec8');
      bodyGrad.addColorStop(1, '#b9e86b');

      ctx.save();
      ctx.shadowColor = 'rgba(158, 255, 26, 0.28)';
      ctx.shadowBlur = 16;

      ctx.beginPath();
      ctx.moveTo(nose.x + nose.tx * (maxHalfGirth * 0.28), nose.y + nose.ty * (maxHalfGirth * 0.28));
      for (let i = 0; i < leftPts.length; i++) {
        ctx.lineTo(leftPts[i].x, leftPts[i].y);
      }
      for (let i = rightPts.length - 1; i >= 0; i--) {
        ctx.lineTo(rightPts[i].x, rightPts[i].y);
      }
      ctx.closePath();
      ctx.fillStyle = bodyGrad;
      ctx.fill();
      ctx.restore();

      // 5. Dorsal Fin Spine Ridge & Gill Accents
      ctx.beginPath();
      for (let i = 4; i <= 10; i++) {
        const n = spine[i];
        const swoop = Math.sin(((i - 4) / 6) * Math.PI) * (maxHalfGirth * 0.34);
        const rx = n.x + n.nx * swoop * 0.35;
        const ry = n.y + n.ny * swoop * 0.35;
        if (i === 4) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.strokeStyle = '#05060a';
      ctx.lineWidth = Math.max(1.5, maxHalfGirth * 0.26);
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.strokeStyle = '#9eff1a';
      ctx.lineWidth = Math.max(0.9, maxHalfGirth * 0.11);
      ctx.stroke();

      // Eyes near snout
      const eyeNode = spine[2];
      if (eyeNode) {
        const eyeOffset = sharkHalfWidth(eyeNode.s) * maxHalfGirth * 0.72;
        const eyeR = Math.max(1.2, maxHalfGirth * 0.16);
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(
            eyeNode.x + eyeNode.nx * side * eyeOffset,
            eyeNode.y + eyeNode.ny * side * eyeOffset,
            eyeR,
            0,
            Math.PI * 2
          );
          ctx.fillStyle = '#05060a';
          ctx.fill();
        }
      }

      return tailTip;
    };

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const st = simRef.current;
      if (!paused) {
        st.time += dt;

        const diff = st.targetU - st.u;
        if (Math.abs(diff) > 0.004) {
          st.dir = diff > 0 ? 1 : -1;
        }
        // Critically damped smooth spring motion along spline
        const stiffness = 8.5;
        const damping = 5.2;
        const accel = diff * stiffness - st.vel * damping;
        st.vel += accel * dt;
        st.u = Math.max(0.05, Math.min(0.95, st.u + st.vel * dt));

        const speedNorm = Math.min(1, Math.abs(st.vel) * 3.4);
        st.swimPhase += dt * (4.8 + speedNorm * 10.5);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Subtle architectural baseline grid hairlines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.lineWidth = 1;
      if (!isMobile) {
        for (const frac of NODE_POSITIONS) {
          const nx = Math.round(frac * width) + 0.5;
          ctx.beginPath();
          ctx.moveTo(nx, 0);
          ctx.lineTo(nx, height);
          ctx.stroke();
        }
      } else {
        for (const frac of NODE_POSITIONS) {
          const ny = Math.round(frac * height) + 0.5;
          ctx.beginPath();
          ctx.moveTo(0, ny);
          ctx.lineTo(width, ny);
          ctx.stroke();
        }
      }

      // Base Spline Track
      const steps = 96;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = 0.04 + (i / steps) * 0.92;
        const pt = evalTrackPoint(u, width, height, isMobile, st.time);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.strokeStyle = 'rgba(228, 213, 183, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Illuminated Progress Spline up to Shark Position
      const progSteps = Math.max(4, Math.round(st.u * steps));
      ctx.beginPath();
      for (let i = 0; i <= progSteps; i++) {
        const u = 0.04 + (i / progSteps) * Math.max(0.01, st.u - 0.04);
        const pt = evalTrackPoint(u, width, height, isMobile, st.time);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      const progGrad = !isMobile
        ? ctx.createLinearGradient(0, 0, Math.max(10, st.u * width), 0)
        : ctx.createLinearGradient(0, 0, 0, Math.max(10, st.u * height));
      progGrad.addColorStop(0, 'rgba(240, 212, 138, 0.2)');
      progGrad.addColorStop(1, 'rgba(158, 255, 26, 0.85)');
      ctx.strokeStyle = progGrad;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Milestone Beacons on the Spline
      NODE_POSITIONS.forEach((nu, idx) => {
        const pt = evalTrackPoint(nu, width, height, isMobile, st.time);
        const isAct = idx === activePhase;
        const isPassed = st.u >= nu - 0.02;

        if (isAct) {
          const pulse = (st.time * 0.85) % 1;
          const ringR = 8 + pulse * 20;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, ringR, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(158, 255, 26, ${(1 - pulse) * 0.45})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isAct ? 6 : 4.5, 0, Math.PI * 2);
        ctx.fillStyle = isAct ? '#9eff1a' : isPassed ? '#f0d48a' : '#12151c';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = isAct ? '#ffffff' : 'rgba(228, 213, 183, 0.45)';
        ctx.stroke();
      });

      // Wake Particles Update & Render
      const speedNorm = Math.min(1, Math.abs(st.vel) * 3.4);
      const tailPos = drawArticulatedShark(
        st.u,
        st.dir,
        speedNorm,
        st.swimPhase,
        st.time
      );

      if (!paused && tailPos) {
        st.emitAcc += dt * (10 + speedNorm * 26);
        while (st.emitAcc >= 1) {
          st.emitAcc -= 1;
          const spread = (Math.random() - 0.5) * 8;
          st.wake.push({
            x: tailPos.x + tailPos.nx * spread,
            y: tailPos.y + tailPos.ny * spread,
            vx: -tailPos.tx * (10 + Math.random() * 18) + (Math.random() - 0.5) * 8,
            vy: -tailPos.ty * (10 + Math.random() * 18) + (Math.random() - 0.5) * 8,
            life: 0,
            maxLife: 0.7 + Math.random() * 0.6,
            size: 1 + Math.random() * 1.6,
          });
        }
      }

      for (let i = st.wake.length - 1; i >= 0; i--) {
        const p = st.wake[i];
        if (!paused) {
          p.life += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
        if (p.life >= p.maxLife) {
          st.wake.splice(i, 1);
          continue;
        }
        const alpha = (1 - p.life / p.maxLife) * 0.45;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(158, 255, 26, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      ctx.restore();
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      ro.disconnect();
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, [isMobile, paused, activePhase]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const frac = isMobile
      ? (e.clientY - rect.top) / Math.max(1, rect.height)
      : (e.clientX - rect.left) / Math.max(1, rect.width);

    let bestIdx = 0;
    let bestDist = Infinity;
    NODE_POSITIONS.forEach((pos, idx) => {
      const d = Math.abs(frac - pos);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    setLockedByUser(true);
    setActivePhase(bestIdx);
  };

  return (
    <div
      data-mas-scrollable="true"
      className="flex h-full w-full flex-col overflow-y-auto px-3 pt-[76px] pb-4 sm:px-5 sm:pt-[82px] lg:px-6"
    >
      <div className="flex w-full flex-1 flex-col justify-between gap-4">
        {/* Editorial Header & Quick Date Switcher */}
        <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] pb-3.5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.04em] text-[#e4d5b7]/75">
              Schedule of Events — January 2027
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl lg:text-[34px]">
              MAS{' '}
              <span className="font-editorial font-normal italic text-[#f0d48a]">
                Timeline
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {MAS_TIMELINE_MILESTONES.map((ms, idx) => {
              const active = activePhase === idx;
              return (
                <button
                  key={ms.id}
                  type="button"
                  onClick={() => {
                    setLockedByUser(true);
                    setActivePhase(idx);
                  }}
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs tabular-nums transition-colors ${
                    active
                      ? 'border-white bg-white font-semibold text-[#05060a]'
                      : 'border-white/10 bg-[#0a0c10] font-normal text-zinc-400 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {ms.date}
                </button>
              );
            })}
          </div>
        </div>

        {/* Unified Timeline Frame: Undistorted HiDPI Shark Canvas + Aligned Milestone Stages */}
        {!isMobile ? (
          <div className="flex w-full flex-1 flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0c10]/92">
            {/* Top Horizontal HiDPI Shark Horizon Track */}
            <div
              ref={containerRef}
              onClick={handleCanvasClick}
              onMouseLeave={() => setLockedByUser(false)}
              className="relative min-h-[165px] w-full flex-[0.45] cursor-pointer border-b border-white/[0.08] bg-gradient-to-b from-[#07090e] via-[#090c12] to-[#0a0c10]"
            >
              <canvas
                ref={canvasRef}
                className="block h-full w-full"
                aria-label="Interactive Million At Stake shark timeline track"
              />

              {/* Crisp HTML Date Anchors aligned at 1/6, 3/6, 5/6 */}
              <div className="pointer-events-none absolute inset-x-0 top-3.5 grid grid-cols-3 text-center">
                {MAS_TIMELINE_MILESTONES.map((ms, idx) => {
                  const isAct = activePhase === idx;
                  return (
                    <div key={ms.id} className="flex flex-col items-center">
                      <span
                        className={`font-mono text-[11px] tracking-[0.06em] transition-colors ${
                          isAct ? 'font-semibold text-[#9eff1a]' : 'text-zinc-500'
                        }`}
                      >
                        STAGE 0{idx + 1} — {ms.date.toUpperCase()}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom 3 Aligned Architectural Columns */}
            <div className="grid flex-[0.55] grid-cols-3 gap-px bg-white/[0.08]">
              {MAS_TIMELINE_MILESTONES.map((ms, idx) => {
                const isAct = activePhase === idx;
                return (
                  <div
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
                    className={`relative flex cursor-pointer flex-col justify-between p-5 transition-colors lg:p-7 ${
                      isAct ? 'bg-[#0e1218]' : 'bg-[#0a0c10] hover:bg-[#0c0f14]'
                    }`}
                  >
                    {/* Crisp 2px active top indicator */}
                    <span
                      className={`absolute inset-x-0 top-0 h-[2px] transition-opacity ${
                        isAct ? 'bg-[#9eff1a] opacity-100' : 'opacity-0'
                      }`}
                    />

                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="tabular-nums text-2xl font-semibold tracking-[-0.03em] text-white lg:text-3xl">
                          {ms.date}
                        </span>
                        <span className="font-mono text-xs text-[#e4d5b7]/50">
                          0{idx + 1}
                        </span>
                      </div>

                      <h3 className="mt-2.5 text-base font-medium tracking-[-0.01em] text-white lg:text-lg">
                        {ms.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#e4d5b7]/75">
                        {ms.subtitle}
                      </p>
                    </div>

                    <p className="mt-4 text-xs leading-relaxed text-zinc-400 lg:text-[13.5px]">
                      {ms.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Mobile: True 1:1 HiDPI Vertical Shark Track on Left + 3 Clean Aligned Stages on Right */
          <div className="flex w-full flex-1 overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0c10]/92">
            <div
              ref={containerRef}
              onClick={handleCanvasClick}
              className="relative w-18 shrink-0 cursor-pointer border-r border-white/[0.08] bg-[#07090e]"
            >
              <canvas
                ref={canvasRef}
                className="block h-full w-full"
                aria-label="Interactive vertical shark timeline"
              />
            </div>

            <div className="grid flex-1 grid-rows-3 divide-y divide-white/[0.08]">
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
                    className={`relative flex w-full cursor-pointer flex-col justify-center px-4 py-3.5 text-left transition-colors ${
                      isAct ? 'bg-[#0e1218]' : 'bg-[#0a0c10]'
                    }`}
                  >
                    <span
                      className={`absolute inset-y-0 left-0 w-[2px] ${
                        isAct ? 'bg-[#9eff1a]' : 'bg-transparent'
                      }`}
                    />
                    <div className="flex items-baseline justify-between">
                      <span className="tabular-nums text-base font-semibold tracking-[-0.02em] text-white">
                        {ms.date}
                      </span>
                      <span className="font-mono text-[11px] text-[#e4d5b7]/50">
                        0{idx + 1}
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-medium text-zinc-100">
                      {ms.title}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                      {ms.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
