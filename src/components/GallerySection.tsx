import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Maximize2,
  Layers,
  Film,
  X,
  ChevronLeft,
  ChevronRight,
  Camera,
} from 'lucide-react';
import type { ViewportMetrics } from '../hooks/useViewportTier.ts';
import { MAS_GALLERY_PHOTOS, type MasPhotoItem } from '../data/masContent.ts';

interface GallerySectionProps {
  metrics: ViewportMetrics;
  paused: boolean;
}

const PHOTO_CATEGORIES: Array<'All' | MasPhotoItem['category']> = [
  'All',
  'Awards',
  'Live Pitches',
  'Investor Panel',
  'Recognition',
  'Showcase',
];

function TiltPhotoVaultCard({
  photo,
  span,
  accent,
  onOpenLightbox,
}: {
  photo: MasPhotoItem;
  span: string;
  accent: 'lime' | 'gold' | 'sand';
  onOpenLightbox: (photo: MasPhotoItem) => void;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovered: false });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    setTilt({
      rx: (0.5 - py) * 11,
      ry: (px - 0.5) * 13,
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
      onClick={() => onOpenLightbox(photo)}
      animate={{
        rotateX: tilt.rx,
        rotateY: tilt.ry,
        scale: tilt.hovered ? 1.015 : 1,
      }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      style={{ transformStyle: 'preserve-3d' }}
      className={`${span} group relative flex h-[155px] cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-[#e4d5b7]/20 bg-[#090d16] p-3.5 shadow-[0_14px_35px_rgba(0,0,0,0.55)] transition-colors hover:border-[#9eff1a]/65 sm:h-[185px] lg:h-[220px] lg:p-4`}
    >
      {/* Full-bleed Event Photograph */}
      <img
        src={photo.src}
        alt={photo.alt}
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
      />

      {/* Cinema Vignette Overlay for Readable Typography */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05060a]/95 via-[#05060a]/35 to-[#05060a]/55"
        aria-hidden="true"
      />

      {/* Dynamic 3D Specular Glare Tracking Cursor */}
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(240px circle at ${tilt.gx}% ${tilt.gy}%, rgba(158, 255, 26, 0.2), rgba(240, 212, 138, 0.08) 50%, transparent 80%)`,
        }}
        aria-hidden="true"
      />

      {/* Architectural Reticle Corner Brackets */}
      <span className="pointer-events-none absolute top-2.5 left-2.5 h-3 w-3 border-t border-l border-[#f0d48a]/65" />
      <span className="pointer-events-none absolute top-2.5 right-2.5 h-3 w-3 border-t border-r border-[#f0d48a]/65" />
      <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-3 w-3 border-b border-l border-[#f0d48a]/65" />
      <span className="pointer-events-none absolute bottom-2.5 right-2.5 h-3 w-3 border-b border-r border-[#f0d48a]/65" />

      {/* Top Metadata Header */}
      <div className="relative z-10 flex items-center justify-between">
        <span className="flex items-center gap-2 rounded-full border border-white/15 bg-[#05060a]/75 px-2.5 py-0.5 font-mono text-[10px] tracking-[0.14em] text-[#e4d5b7] uppercase">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              accent === 'lime'
                ? 'bg-[#9eff1a] shadow-[0_0_8px_#9eff1a]'
                : accent === 'gold'
                ? 'bg-[#f0d48a] shadow-[0_0_8px_#f0d48a]'
                : 'bg-white'
            }`}
          />
          {photo.category}
        </span>
        <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-[#05060a]/75 text-[#f0d48a] transition-colors group-hover:border-[#9eff1a] group-hover:text-[#9eff1a]">
          <Maximize2 className="h-3.5 w-3.5" />
        </span>
      </div>

      {/* Bottom Title & Frame Index */}
      <div className="relative z-10 flex items-end justify-between gap-2 pt-2">
        <div>
          <p className="font-['Syne'] text-sm font-bold leading-snug text-white drop-shadow sm:text-base">
            {photo.title}
          </p>
          <p className="line-clamp-1 text-[11px] text-[#e4d5b7]/80">{photo.alt}</p>
        </div>
        <span className="shrink-0 font-mono text-[10px] tracking-widest text-[#9eff1a]">
          #{String(photo.id).padStart(2, '0')}
        </span>
      </div>
    </motion.div>
  );
}

/**
 * Gallery Section (24 Curated GES Million At Stake Event Photographs):
 * Combines Static 3D Magnetic-Tilt Photo Vaults + Dual Counter-Flowing Kinetic Filmstrips
 * + Full 24-Photo Archive Matrix + Keyboard-Accessible Glass Lightbox.
 */
export default function GallerySection({ metrics, paused }: GallerySectionProps) {
  const [viewMode, setViewMode] = useState<'hybrid' | 'archive'>('hybrid');
  const [selectedCategory, setSelectedCategory] = useState<'All' | MasPhotoItem['category']>(
    'All'
  );
  const [lightboxPhotoId, setLightboxPhotoId] = useState<number | null>(null);

  const isMobile = metrics.tier === 'mobile';

  const filteredPhotos = useMemo(() => {
    if (selectedCategory === 'All') return MAS_GALLERY_PHOTOS;
    return MAS_GALLERY_PHOTOS.filter((p) => p.category === selectedCategory);
  }, [selectedCategory]);

  const featuredVaultPhotos = useMemo(() => {
    const base = filteredPhotos.slice(0, 3);
    return base.map((photo, idx) => ({
      photo,
      span:
        idx === 0
          ? 'lg:col-span-5'
          : idx === 1
          ? 'lg:col-span-4'
          : 'lg:col-span-3',
      accent: (idx === 0 ? 'lime' : idx === 1 ? 'gold' : 'sand') as
        | 'lime'
        | 'gold'
        | 'sand',
    }));
  }, [filteredPhotos]);

  const { streamA, streamB } = useMemo(() => {
    const rest =
      filteredPhotos.length > 3 ? filteredPhotos.slice(3) : filteredPhotos;
    const mid = Math.ceil(rest.length / 2);
    const a = rest.slice(0, Math.max(1, mid));
    const b = rest.slice(mid).length > 0 ? rest.slice(mid) : a;
    return { streamA: a, streamB: b };
  }, [filteredPhotos]);

  const activeLightboxIndex = useMemo(() => {
    if (lightboxPhotoId === null) return -1;
    return filteredPhotos.findIndex((p) => p.id === lightboxPhotoId);
  }, [filteredPhotos, lightboxPhotoId]);

  const activeLightboxPhoto =
    activeLightboxIndex >= 0 ? filteredPhotos[activeLightboxIndex] : null;

  useEffect(() => {
    if (lightboxPhotoId === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setLightboxPhotoId(null);
      } else if (e.key === 'ArrowRight' && filteredPhotos.length > 0) {
        e.stopPropagation();
        const nextIdx = (activeLightboxIndex + 1) % filteredPhotos.length;
        setLightboxPhotoId(filteredPhotos[nextIdx].id);
      } else if (e.key === 'ArrowLeft' && filteredPhotos.length > 0) {
        e.stopPropagation();
        const prevIdx =
          (activeLightboxIndex - 1 + filteredPhotos.length) % filteredPhotos.length;
        setLightboxPhotoId(filteredPhotos[prevIdx].id);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [lightboxPhotoId, activeLightboxIndex, filteredPhotos]);

  return (
    <>
      <div
        data-mas-scrollable="true"
        className="flex h-full w-full flex-col overflow-y-auto px-3 pt-16 pb-6 sm:px-5 sm:pt-20 lg:px-8 xl:px-10"
      >
        <div className="mx-auto my-auto flex w-full max-w-[1440px] flex-col">
        {/* Header + Category Filter Pills + Mode Switcher */}
        <div className="mb-2.5 flex flex-col gap-2 sm:mb-3.5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="mb-1 flex items-center gap-2.5">
                <span className="rounded border border-[#f0d48a]/35 bg-[#f0d48a]/10 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-[0.18em] text-[#f0d48a]">
                  04
                </span>
                <span className="h-[1px] w-10 bg-gradient-to-r from-[#f0d48a] via-[#9eff1a] to-transparent" />
                <span className="flex items-center gap-1.5 font-mono text-[11px] tracking-[0.16em] text-[#9eff1a] uppercase">
                  <Camera className="h-3 w-3" />
                  <span>{MAS_GALLERY_PHOTOS.length} GES Moments</span>
                </span>
              </div>
              <h2 className="font-['Syne'] text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
                Gallery
              </h2>
            </div>

            {/* Mode Toggle: Dynamic + Static vs Full 24-Photo Archive Grid */}
            <div className="flex items-center gap-1 rounded-full border border-[#f0d48a]/25 bg-[#080c14]/95 p-1">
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
                onClick={() => setViewMode('archive')}
                className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] transition-all ${
                  viewMode === 'archive'
                    ? 'bg-white font-semibold text-[#05060a]'
                    : 'text-[#e4d5b7] hover:text-white'
                }`}
              >
                <Layers className="h-3 w-3" />
                <span>Full Archive ({filteredPhotos.length})</span>
              </button>
            </div>
          </div>

          {/* Category Filter Strip */}
          <div className="flex flex-wrap items-center gap-1.5">
            {PHOTO_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              const count =
                cat === 'All'
                  ? MAS_GALLERY_PHOTOS.length
                  : MAS_GALLERY_PHOTOS.filter((p) => p.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`cursor-pointer rounded-full border px-2.5 py-0.5 font-mono text-[10px] tracking-wider uppercase transition-all sm:text-[11px] ${
                    active
                      ? 'border-[#9eff1a] bg-[#9eff1a]/15 font-semibold text-[#9eff1a]'
                      : 'border-white/10 bg-[#080c14]/75 text-[#e4d5b7]/80 hover:border-[#f0d48a]/40 hover:text-white'
                  }`}
                >
                  {cat} <span className="opacity-65">({count})</span>
                </button>
              );
            })}
          </div>
        </div>

        {viewMode === 'hybrid' ? (
          <>
            {/* Top Row: Interactive 3D Magnetic-Tilt Featured Event Photographs */}
            <div
              className="grid w-full grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-12 lg:gap-3.5"
              style={{ perspective: '1000px' }}
            >
              {featuredVaultPhotos.map(({ photo, span, accent }) => (
                <TiltPhotoVaultCard
                  key={photo.id}
                  photo={photo}
                  span={span}
                  accent={accent}
                  onOpenLightbox={(item) => setLightboxPhotoId(item.id)}
                />
              ))}
            </div>

            {/* Bottom Zone: Dual Counter-Flowing 3D Kinetic Filmstrip Streams */}
            <div className="mt-2.5 flex w-full flex-col gap-2.5 overflow-hidden lg:mt-3.5">
              {/* Stream A: Leftward Continuous Kinetic Photo Filmstrip */}
              <div className="relative w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#070a12]/80 py-2">
                <motion.div
                  animate={paused ? { x: '0%' } : { x: ['0%', '-50%'] }}
                  transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
                  className="flex w-max items-center gap-3 px-2"
                >
                  {[...streamA, ...streamA].map((photo, idx) => (
                    <button
                      key={`sa-${photo.id}-${idx}`}
                      type="button"
                      onClick={() => setLightboxPhotoId(photo.id)}
                      className="group relative flex h-24 w-48 flex-shrink-0 cursor-pointer flex-col justify-end overflow-hidden rounded-xl border border-[#f0d48a]/25 bg-[#0a0f1a] p-2.5 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-[#9eff1a] sm:h-28 sm:w-56"
                    >
                      <img
                        src={photo.src}
                        alt={photo.alt}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                      <div
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05060a]/90 via-[#05060a]/20 to-transparent"
                        aria-hidden="true"
                      />
                      <div className="relative z-10 flex items-center justify-between gap-1">
                        <span className="line-clamp-1 font-sans text-xs font-semibold text-white">
                          {photo.title}
                        </span>
                        <span className="shrink-0 font-mono text-[9px] text-[#9eff1a]">
                          #{String(photo.id).padStart(2, '0')}
                        </span>
                      </div>
                    </button>
                  ))}
                </motion.div>
              </div>

              {/* Stream B: Rightward Counter-Flowing Kinetic Photo Filmstrip */}
              {!isMobile && (
                <div className="relative w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#070a12]/80 py-2">
                  <motion.div
                    animate={paused ? { x: '-50%' } : { x: ['-50%', '0%'] }}
                    transition={{ duration: 34, repeat: Infinity, ease: 'linear' }}
                    className="flex w-max items-center gap-3 px-2"
                  >
                    {[...streamB, ...streamB].map((photo, idx) => (
                      <button
                        key={`sb-${photo.id}-${idx}`}
                        type="button"
                        onClick={() => setLightboxPhotoId(photo.id)}
                        className="group relative flex h-24 w-52 flex-shrink-0 cursor-pointer flex-col justify-end overflow-hidden rounded-xl border border-[#e4d5b7]/20 bg-[#0a0f1a] p-2.5 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-[#f0d48a] sm:h-28 sm:w-60"
                      >
                        <img
                          src={photo.src}
                          alt={photo.alt}
                          loading="lazy"
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                        <div
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05060a]/90 via-[#05060a]/20 to-transparent"
                          aria-hidden="true"
                        />
                        <div className="relative z-10 flex items-center justify-between gap-1">
                          <span className="line-clamp-1 font-sans text-xs font-semibold text-white">
                            {photo.title}
                          </span>
                          <span className="shrink-0 font-mono text-[9px] text-[#f0d48a]">
                            {photo.category}
                          </span>
                        </div>
                      </button>
                    ))}
                  </motion.div>
                </div>
              )}
            </div>
          </>
        ) : (
          /* Full Scrollable 24-Photo Archive Matrix */
          <div className="grid max-h-[66dvh] w-full grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-4 lg:gap-3.5 xl:grid-cols-6">
            {filteredPhotos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setLightboxPhotoId(photo.id)}
                className="group relative flex aspect-[4/3] cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-[#e4d5b7]/18 bg-[#090d16] p-2.5 text-left transition-all hover:-translate-y-0.5 hover:border-[#9eff1a]"
              >
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-108"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05060a]/92 via-transparent to-[#05060a]/45"
                  aria-hidden="true"
                />
                <div className="relative z-10 flex items-center justify-between">
                  <span className="rounded bg-[#05060a]/75 px-1.5 py-0.5 font-mono text-[9px] tracking-wider text-[#f0d48a] uppercase">
                    {photo.category}
                  </span>
                  <Maximize2 className="h-3 w-3 text-white/80 group-hover:text-[#9eff1a]" />
                </div>
                <div className="relative z-10">
                  <p className="line-clamp-1 font-sans text-xs font-semibold text-white">
                    {photo.title}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
        </div>
      </div>

      {/* Full-Screen Glass Lightbox Modal */}
      <AnimatePresence>
        {activeLightboxPhoto && (
          <motion.div
            data-mas-modal="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setLightboxPhotoId(null)}
            role="dialog"
            aria-modal="true"
            aria-label={activeLightboxPhoto.title}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#05060a]/92 p-3 backdrop-blur-lg sm:p-6"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#f0d48a]/35 bg-[#080c15] shadow-[0_30px_90px_rgba(0,0,0,0.9)]"
            >
              {/* Lightbox Header */}
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 sm:px-5">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-full border border-[#9eff1a]/40 bg-[#9eff1a]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#9eff1a] uppercase">
                    {activeLightboxPhoto.category}
                  </span>
                  <span className="font-mono text-xs text-[#e4d5b7]/75">
                    Frame {activeLightboxIndex + 1} of {filteredPhotos.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxPhotoId(null)}
                  aria-label="Close photo preview"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition-colors hover:border-[#9eff1a] hover:text-[#9eff1a]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Main Image Stage */}
              <div className="relative flex min-h-[260px] flex-1 items-center justify-center bg-[#040508] p-2 sm:min-h-[420px] sm:p-4">
                <img
                  src={activeLightboxPhoto.src}
                  alt={activeLightboxPhoto.alt}
                  className="max-h-[66dvh] w-auto rounded-lg object-contain"
                />

                {filteredPhotos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const prevIdx =
                          (activeLightboxIndex - 1 + filteredPhotos.length) %
                          filteredPhotos.length;
                        setLightboxPhotoId(filteredPhotos[prevIdx].id);
                      }}
                      aria-label="Previous photograph"
                      className="absolute top-1/2 left-3 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#f0d48a]/35 bg-[#05060a]/85 text-white transition-all hover:border-[#9eff1a] hover:text-[#9eff1a]"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nextIdx = (activeLightboxIndex + 1) % filteredPhotos.length;
                        setLightboxPhotoId(filteredPhotos[nextIdx].id);
                      }}
                      aria-label="Next photograph"
                      className="absolute top-1/2 right-3 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#f0d48a]/35 bg-[#05060a]/85 text-white transition-all hover:border-[#9eff1a] hover:text-[#9eff1a]"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                )}
              </div>

              {/* Caption Footer */}
              <div className="border-t border-white/10 px-4 py-3 sm:px-5">
                <h3 className="font-['Syne'] text-base font-bold text-white sm:text-lg">
                  {activeLightboxPhoto.title}
                </h3>
                <p className="mt-0.5 text-xs text-[#e4d5b7]/85 sm:text-sm">
                  {activeLightboxPhoto.alt}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
