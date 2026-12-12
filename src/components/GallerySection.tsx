import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Maximize2,
  Layers,
  Film,
  X,
  ChevronLeft,
  ChevronRight,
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
  onOpenLightbox,
}: {
  photo: MasPhotoItem;
  span: string;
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
      className={`${span} group relative flex h-full min-h-[175px] cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-[#e4d5b7]/20 bg-[#090d16] p-3.5 shadow-[0_14px_35px_rgba(0,0,0,0.55)] transition-colors hover:border-[#9eff1a]/65 sm:min-h-[205px]`}
    >
      <img
        src={photo.src}
        alt={photo.alt}
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
      />

      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05060a]/92 via-[#05060a]/25 to-transparent"
        aria-hidden="true"
      />

      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(240px circle at ${tilt.gx}% ${tilt.gy}%, rgba(158, 255, 26, 0.18), rgba(240, 212, 138, 0.08) 50%, transparent 80%)`,
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 flex justify-end">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-[#05060a]/75 text-[#f0d48a] opacity-0 transition-all group-hover:opacity-100 group-hover:border-[#9eff1a] group-hover:text-[#9eff1a]">
          <Maximize2 className="h-3.5 w-3.5" />
        </span>
      </div>

      <div className="relative z-10 text-left">
        <p className="font-['Syne'] text-sm font-bold leading-snug text-white drop-shadow sm:text-base">
          {photo.title}
        </p>
        <p className="line-clamp-1 text-[11px] text-[#e4d5b7]/80">{photo.alt}</p>
      </div>
    </motion.div>
  );
}

export default function GallerySection({ metrics, paused }: GallerySectionProps) {
  const [viewMode, setViewMode] = useState<'featured' | 'all'>('featured');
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
        className="flex h-full w-full flex-col overflow-y-auto px-2 pt-[76px] pb-2.5 sm:px-2.5 sm:pt-[80px] lg:px-3 lg:pt-[84px]"
      >
        <div className="flex w-full flex-1 flex-col">
          {/* Centered Header + Filters + Mode Switcher */}
          <div className="mb-3 flex flex-col items-center gap-2 text-center">
            <h2 className="font-['Syne'] text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Gallery
            </h2>

            <div className="flex flex-wrap items-center justify-center gap-2">
              {/* Category Filter Pills */}
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {PHOTO_CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`cursor-pointer rounded-full border px-3 py-1 font-sans text-xs font-medium transition-all ${
                        active
                          ? 'border-[#9eff1a] bg-[#9eff1a]/15 font-semibold text-[#9eff1a]'
                          : 'border-white/12 bg-[#080c14]/75 text-[#e4d5b7]/85 hover:border-[#f0d48a]/40 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              {/* View Switcher */}
              <div className="flex items-center gap-1 rounded-full border border-[#f0d48a]/25 bg-[#080c14]/95 p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('featured')}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 font-sans text-xs transition-all ${
                    viewMode === 'featured'
                      ? 'bg-[#9eff1a] font-semibold text-[#05060a]'
                      : 'text-[#e4d5b7] hover:text-white'
                  }`}
                >
                  <Film className="h-3 w-3" />
                  <span>Showcase</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('all')}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 font-sans text-xs transition-all ${
                    viewMode === 'all'
                      ? 'bg-white font-semibold text-[#05060a]'
                      : 'text-[#e4d5b7] hover:text-white'
                  }`}
                >
                  <Layers className="h-3 w-3" />
                  <span>All Photos</span>
                </button>
              </div>
            </div>
          </div>

          {viewMode === 'featured' ? (
            <div className="flex w-full flex-1 flex-col gap-2.5">
              <div
                className="grid w-full flex-1 grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-12 lg:gap-3"
                style={{ perspective: '1000px' }}
              >
                {featuredVaultPhotos.map(({ photo, span }) => (
                  <TiltPhotoVaultCard
                    key={photo.id}
                    photo={photo}
                    span={span}
                    onOpenLightbox={(item) => setLightboxPhotoId(item.id)}
                  />
                ))}
              </div>

              <div className="flex w-full flex-col gap-2.5 overflow-hidden">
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
                        className="group relative flex h-28 w-52 flex-shrink-0 cursor-pointer flex-col justify-end overflow-hidden rounded-xl border border-[#f0d48a]/25 bg-[#0a0f1a] p-2.5 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-[#9eff1a] sm:h-32 sm:w-64"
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
                        <span className="relative z-10 line-clamp-1 font-sans text-xs font-semibold text-white">
                          {photo.title}
                        </span>
                      </button>
                    ))}
                  </motion.div>
                </div>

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
                          className="group relative flex h-28 w-56 flex-shrink-0 cursor-pointer flex-col justify-end overflow-hidden rounded-xl border border-[#e4d5b7]/20 bg-[#0a0f1a] p-2.5 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-[#f0d48a] sm:h-32 sm:w-64"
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
                          <span className="relative z-10 line-clamp-1 font-sans text-xs font-semibold text-white">
                            {photo.title}
                          </span>
                        </button>
                      ))}
                    </motion.div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="grid w-full flex-1 grid-cols-2 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-4 lg:gap-3 xl:grid-cols-6">
              {filteredPhotos.map((photo) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setLightboxPhotoId(photo.id)}
                  className="group relative flex aspect-[4/3] cursor-pointer flex-col justify-end overflow-hidden rounded-xl border border-[#e4d5b7]/18 bg-[#090d16] p-2.5 text-left transition-all hover:-translate-y-0.5 hover:border-[#9eff1a]"
                >
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-108"
                  />
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05060a]/92 via-transparent to-transparent"
                    aria-hidden="true"
                  />
                  <p className="relative z-10 line-clamp-1 font-sans text-xs font-semibold text-white">
                    {photo.title}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox Modal */}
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
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 sm:px-5">
                <h3 className="font-['Syne'] text-base font-bold text-white">
                  {activeLightboxPhoto.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setLightboxPhotoId(null)}
                  aria-label="Close photo preview"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition-colors hover:border-[#9eff1a] hover:text-[#9eff1a]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="relative flex min-h-[260px] flex-1 items-center justify-center bg-[#040508] p-2 sm:min-h-[420px] sm:p-4">
                <img
                  src={activeLightboxPhoto.src}
                  alt={activeLightboxPhoto.alt}
                  className="max-h-[68dvh] w-auto rounded-lg object-contain"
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

              <div className="border-t border-white/10 px-4 py-2.5 text-center sm:px-5">
                <p className="text-xs text-[#e4d5b7]/85 sm:text-sm">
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
