import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Maximize2, Layers, Film } from 'lucide-react';
import type { ViewportMetrics } from '../hooks/useViewportTier.ts';

interface GallerySectionProps {
  metrics: ViewportMetrics;
  paused: boolean;
}

const STATIC_VAULT_FRAMES = [
  { id: 'v1', code: 'FRAME 01', span: 'lg:col-span-5', accent: 'lime' },
  { id: 'v2', code: 'FRAME 02', span: 'lg:col-span-4', accent: 'gold' },
  { id: 'v3', code: 'FRAME 03', span: 'lg:col-span-3', accent: 'sand' },
];

const KINETIC_STREAM_A = [
  'GALLERY SLOT 04',
  'GALLERY SLOT 05',
  'GALLERY SLOT 06',
  'GALLERY SLOT 07',
  'GALLERY SLOT 08',
];

const KINETIC_STREAM_B = [
  'GALLERY SLOT 09',
  'GALLERY SLOT 10',
  'GALLERY SLOT 11',
  'GALLERY SLOT 12',
  'GALLERY SLOT 13',
];

function TiltVaultCard({
  code,
  span,
  accent,
  isFocused,
  onSelect,
}: {
  code: string;
  span: string;
  accent: string;
  isFocused: boolean;
  onSelect: () => void;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovered: false });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    setTilt({
      rx: (0.5 - py) * 14,
      ry: (px - 0.5) * 16,
      gx: px * 100,
      gy: py * 100,
      hovered: true,
    });
  };

  const onLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hovered: false });
  };

  return (
    <motion.div
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      onClick={onSelect}
      animate={{
        rotateX: tilt.rx,
        rotateY: tilt.ry,
        scale: isFocused ? 1.02 : tilt.hovered ? 1.01 : 1,
      }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      style={{ transformStyle: 'preserve-3d' }}
      className={`${span} group relative flex min-h-[140px] cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border p-4 sm:min-h-[175px] lg:min-h-[215px] lg:p-5 ${
        isFocused
          ? 'border-[#9eff1a] bg-[#0d1512]/95 shadow-[0_18px_45px_rgba(158,255,26,0.18)]'
          : 'border-[#e4d5b7]/18 bg-[#090d16]/85 hover:border-[#f0d48a]/45'
      }`}
    >
      {/* Dynamic 3D Specular Glare Tracking Cursor */}
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(240px circle at ${tilt.gx}% ${tilt.gy}%, rgba(158, 255, 26, 0.16), rgba(240, 212, 138, 0.06) 50%, transparent 80%)`,
        }}
        aria-hidden="true"
      />

      {/* Animated Bioluminescent Scanline Sweep */}
      <motion.div
        animate={{ y: ['-100%', '220%'] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute inset-x-0 h-12 bg-gradient-to-b from-transparent via-[#9eff1a]/[0.06] to-transparent"
        aria-hidden="true"
      />

      {/* Architectural Reticle Corner Brackets */}
      <span className="pointer-events-none absolute top-2.5 left-2.5 h-3 w-3 border-t border-l border-[#f0d48a]/50" />
      <span className="pointer-events-none absolute top-2.5 right-2.5 h-3 w-3 border-t border-r border-[#f0d48a]/50" />
      <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-3 w-3 border-b border-l border-[#f0d48a]/50" />
      <span className="pointer-events-none absolute bottom-2.5 right-2.5 h-3 w-3 border-b border-r border-[#f0d48a]/50" />

      {/* Top Metadata Header */}
      <div className="relative z-10 flex items-center justify-between">
        <span className="flex items-center gap-2 font-mono text-xs tracking-[0.16em] text-[#e4d5b7]">
          <span
            className={`h-2 w-2 rounded-full ${
              accent === 'lime'
                ? 'bg-[#9eff1a] shadow-[0_0_8px_#9eff1a]'
                : accent === 'gold'
                ? 'bg-[#f0d48a] shadow-[0_0_8px_#f0d48a]'
                : 'bg-white'
            }`}
          />
          {code}
        </span>
        <Maximize2 className="h-3.5 w-3.5 text-[#f0d48a]/65 transition-transform duration-200 group-hover:scale-110 group-hover:text-[#9eff1a]" />
      </div>

      {/* Central Abstract Geometric Aperture Visual (Theme-Matched Dynamic Rings) */}
      <div className="pointer-events-none relative my-auto flex items-center justify-center py-2">
        <div className="relative flex h-16 w-16 items-center justify-center sm:h-20 sm:w-20">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 rounded-full border border-dashed border-[#f0d48a]/30"
          />
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 11, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-2.5 rounded-full border border-[#9eff1a]/35"
          />
          <img
            src="/ecell-particle.png"
            alt=""
            className="h-7 w-7 rounded-full opacity-40 transition-opacity duration-300 group-hover:opacity-85"
          />
        </div>
      </div>

      {/* Bottom Clean Structural Placeholder Tag */}
      <div className="relative z-10 flex items-center justify-between border-t border-white/[0.08] pt-2.5">
        <span className="font-mono text-[11px] tracking-wider text-white/70 uppercase">
          Media Placeholder
        </span>
        <span className="h-1.5 w-14 rounded-full bg-gradient-to-r from-[#9eff1a]/45 to-[#f0d48a]/25" />
      </div>
    </motion.div>
  );
}

/**
 * Gallery Section (placed right after Register, replacing Past Funds):
 * Combines Static 3D Tilt Architectural Vaults + Dynamic Counter-Flowing 3D Kinetic Streams
 * matching the Midnight Black / Pure White & Sand Beige / Lime Green / Energy Gold theme.
 */
export default function GallerySection({ metrics, paused }: GallerySectionProps) {
  const [viewMode, setViewMode] = useState<'hybrid' | 'static'>('hybrid');
  const [focusedId, setFocusedId] = useState<string>('v1');

  const isMobile = metrics.tier === 'mobile';

  return (
    <div className="flex h-full w-full flex-col justify-center px-3 pt-16 pb-5 sm:px-5 sm:pt-20 lg:px-7">
      {/* Header + Static / Dynamic Switcher */}
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2 sm:mb-4">
        <div>
          <div className="mb-1 flex items-center gap-2.5">
            <span className="rounded border border-[#f0d48a]/35 bg-[#f0d48a]/10 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-[0.18em] text-[#f0d48a]">
              04
            </span>
            <span className="h-[1px] w-12 bg-gradient-to-r from-[#f0d48a] via-[#9eff1a] to-transparent" />
            <span className="font-mono text-[11px] tracking-[0.16em] text-[#9eff1a] uppercase">
              Static & Kinetic Vault
            </span>
          </div>
          <h2 className="font-['Syne'] text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
            Gallery
          </h2>
        </div>

        {/* Mode Toggle: Hybrid (Static + Dynamic Kinetic Streams) vs Full Static Matrix */}
        <div className="flex items-center gap-1 rounded-full border border-[#f0d48a]/25 bg-[#080c14]/90 p-1">
          <button
            type="button"
            onClick={() => setViewMode('hybrid')}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] transition-all ${
              viewMode === 'hybrid'
                ? 'bg-[#9eff1a] font-semibold text-[#05060a]'
                : 'text-[#e4d5b7] hover:text-white'
            }`}
          >
            <Film className="h-3 w-3" />
            <span>Dynamic + Static</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('static')}
            className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] transition-all ${
              viewMode === 'static'
                ? 'bg-white font-semibold text-[#05060a]'
                : 'text-[#e4d5b7] hover:text-white'
            }`}
          >
            <Layers className="h-3 w-3" />
            <span>Static Grid</span>
          </button>
        </div>
      </div>

      {/* Top Row: Interactive 3D Magnetic-Tilt Static Bento Frames */}
      <div
        className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-12 lg:gap-4"
        style={{ perspective: '1000px' }}
      >
        {STATIC_VAULT_FRAMES.map((frame) => (
          <TiltVaultCard
            key={frame.id}
            code={frame.code}
            span={frame.span}
            accent={frame.accent}
            isFocused={focusedId === frame.id}
            onSelect={() => setFocusedId(frame.id)}
          />
        ))}
      </div>

      {/* Bottom Zone: Either Dual Counter-Flowing 3D Kinetic Filmstrip Streams OR Additional Static Vault Row */}
      {viewMode === 'hybrid' ? (
        <div className="mt-3 flex w-full flex-col gap-2.5 overflow-hidden lg:mt-4">
          {/* Stream A: Leftward Continuous 3D Kinetic Ribbon */}
          <div className="relative w-full overflow-hidden rounded-xl border border-white/[0.07] bg-[#070a12]/70 py-2.5">
            <motion.div
              animate={paused ? { x: '0%' } : { x: ['0%', '-50%'] }}
              transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
              className="flex w-max items-center gap-3 px-2"
            >
              {[...KINETIC_STREAM_A, ...KINETIC_STREAM_A].map((label, idx) => (
                <div
                  key={`sa-${idx}`}
                  className="group flex h-20 w-52 flex-shrink-0 flex-col justify-between rounded-xl border border-[#f0d48a]/20 bg-gradient-to-br from-[#0e1422]/90 to-[#080b13]/95 p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#9eff1a]/70 sm:h-24 sm:w-64"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] tracking-[0.15em] text-[#f0d48a]">
                      {label}
                    </span>
                    <span className="h-1.5 w-1.5 rounded-full bg-[#9eff1a] shadow-[0_0_6px_#9eff1a]" />
                  </div>
                  {/* Animated Equalizer / Sonar Telemetry Bars */}
                  <div className="flex items-end gap-1" aria-hidden="true">
                    {[40, 75, 55, 90, 45, 70, 60].map((h, bIdx) => (
                      <span
                        key={bIdx}
                        style={{ height: `${Math.round(h * 0.22)}px` }}
                        className="w-1.5 rounded-full bg-gradient-to-t from-[#9eff1a]/50 to-[#e4d5b7]/35 transition-all group-hover:from-[#9eff1a]"
                      />
                    ))}
                    <span className="ml-auto font-mono text-[10px] text-white/45">
                      KINETIC
                    </span>
                  </div>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Stream B: Rightward Counter-Flowing 3D Kinetic Ribbon (hidden on tiny portrait heights to stay clean) */}
          {!isMobile && (
            <div className="relative w-full overflow-hidden rounded-xl border border-white/[0.07] bg-[#070a12]/70 py-2.5">
              <motion.div
                animate={paused ? { x: '-50%' } : { x: ['-50%', '0%'] }}
                transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}
                className="flex w-max items-center gap-3 px-2"
              >
                {[...KINETIC_STREAM_B, ...KINETIC_STREAM_B].map((label, idx) => (
                  <div
                    key={`sb-${idx}`}
                    className="group flex h-20 w-60 flex-shrink-0 flex-col justify-between rounded-xl border border-[#e4d5b7]/15 bg-gradient-to-br from-[#0b101b]/95 to-[#070a11]/95 p-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#f0d48a]/65"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] tracking-[0.15em] text-[#e4d5b7]">
                        {label}
                      </span>
                      <span className="h-1.5 w-1.5 rounded-full bg-[#f0d48a]" />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 flex-1 rounded-full bg-white/10" />
                      <span className="h-1.5 w-10 rounded-full bg-[#9eff1a]/35" />
                    </div>
                  </div>
                ))}
              </motion.div>
            </div>
          )}
        </div>
      ) : (
        /* Static Architectural Matrix Second Row */
        <div
          className="mt-3 grid w-full grid-cols-2 gap-3 sm:grid-cols-4 lg:mt-4 lg:gap-4"
          style={{ perspective: '1000px' }}
        >
          {['FRAME 04', 'FRAME 05', 'FRAME 06', 'FRAME 07'].map((code, idx) => (
            <TiltVaultCard
              key={code}
              code={code}
              span="col-span-1"
              accent={idx % 2 === 0 ? 'lime' : 'gold'}
              isFocused={focusedId === code}
              onSelect={() => setFocusedId(code)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
