import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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

function TiltPhotoFrame({
  photo,
  span,
  onOpenLightbox,
}: {
  photo: MasPhotoItem;
  span: string;
  onOpenLightbox: (photo: MasPhotoItem) => void;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, hovered: false });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    setTilt({
      rx: (0.5 - py) * 7,
      ry: (px - 0.5) * 9,
      hovered: true,
    });
  };

  const onLeave = () => {
    setTilt({ rx: 0, ry: 0, hovered: false });
  };

  return (
    <motion.div
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      onClick={() => onOpenLightbox(photo)}
      animate={{
        rotateX: tilt.rx,
        rotateY: tilt.ry,
      }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      style={{ transformStyle: 'preserve-3d' }}
      className={`${span} group relative flex h-full min-h-[175px] cursor-pointer flex-col justify-end overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0c10] p-4 transition-colors hover:border-white/25 sm:min-h-[205px]`}
    >
      <img
        src={photo.src}
        alt={photo.alt}
        width={1280}
        height={853}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05060a]/92 via-[#05060a]/20 to-transparent"
        aria-hidden="true"
      />
      <div className="relative z-10 text-left">
        <span className="text-[11px] font-medium text-[#e4d5b7]/80">
          {photo.category}
        </span>
        <p className="mt-0.5 text-sm font-medium tracking-[-0.01em] text-white sm:text-[15px]">
          {photo.title}
        </p>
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
        className="flex h-full w-full flex-col overflow-y-auto px-3 pt-[76px] pb-4 sm:px-5 sm:pt-[82px] lg:px-6"
      >
        <div className="flex w-full flex-1 flex-col justify-between gap-4">
          {/* Editorial Header + Category & View Controls */}
          <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] pb-3.5 lg:flex-row lg:items-end">
            <div>
              <p className="text-xs font-medium tracking-[0.04em] text-[#e4d5b7]/75">
                Summit Archive — Past Editions
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl lg:text-[34px]">
                Event{' '}
                <span className="font-editorial font-normal italic text-[#f0d48a]">
                  Gallery
                </span>
              </h2>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
              <div className="flex flex-wrap items-center gap-1">
                {PHOTO_CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                        active
                          ? 'border-white bg-white font-semibold text-[#05060a]'
                          : 'border-white/10 bg-[#0a0c10] text-zinc-400 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              <div className="flex rounded-lg border border-white/10 bg-[#0a0c10] p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode('featured')}
                  className={`cursor-pointer rounded-md px-3 py-1 text-xs transition-colors ${
                    viewMode === 'featured'
                      ? 'bg-[#9eff1a] font-semibold text-[#05060a]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Motion
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('all')}
                  className={`cursor-pointer rounded-md px-3 py-1 text-xs transition-colors ${
                    viewMode === 'all'
                      ? 'bg-white font-semibold text-[#05060a]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Grid ({filteredPhotos.length})
                </button>
              </div>
            </div>
          </div>

          {viewMode === 'featured' ? (
            <div className="flex w-full flex-1 flex-col gap-3">
              <div
                className="grid w-full flex-1 grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-12"
                style={{ perspective: '1000px' }}
              >
                {featuredVaultPhotos.map(({ photo, span }) => (
                  <TiltPhotoFrame
                    key={photo.id}
                    photo={photo}
                    span={span}
                    onOpenLightbox={(item) => setLightboxPhotoId(item.id)}
                  />
                ))}
              </div>

              <div className="flex w-full flex-col gap-2.5 overflow-hidden">
                <div className="relative w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#08090d] py-2">
                  <motion.div
                    animate={paused ? { x: '0%' } : { x: ['0%', '-50%'] }}
                    transition={{ duration: 34, repeat: Infinity, ease: 'linear' }}
                    className="flex w-max items-center gap-2.5 px-2"
                  >
                    {[...streamA, ...streamA].map((photo, idx) => (
                      <button
                        key={`sa-${photo.id}-${idx}`}
                        type="button"
                        onClick={() => setLightboxPhotoId(photo.id)}
                        className="group relative flex h-28 w-52 flex-shrink-0 cursor-pointer flex-col justify-end overflow-hidden rounded-lg border border-white/[0.08] bg-[#0a0c10] p-3 text-left transition-colors hover:border-white/30 sm:h-31 sm:w-64"
                      >
                        <img
                          src={photo.src}
                          alt={photo.alt}
                          width={640}
                          height={427}
                          loading="lazy"
                          decoding="async"
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05060a]/90 via-transparent to-transparent"
                          aria-hidden="true"
                        />
                        <span className="relative z-10 line-clamp-1 text-xs font-medium text-white">
                          {photo.title}
                        </span>
                      </button>
                    ))}
                  </motion.div>
                </div>

                {!isMobile && (
                  <div className="relative w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#08090d] py-2">
                    <motion.div
                      animate={paused ? { x: '-50%' } : { x: ['-50%', '0%'] }}
                      transition={{ duration: 38, repeat: Infinity, ease: 'linear' }}
                      className="flex w-max items-center gap-2.5 px-2"
                    >
                      {[...streamB, ...streamB].map((photo, idx) => (
                        <button
                          key={`sb-${photo.id}-${idx}`}
                          type="button"
                          onClick={() => setLightboxPhotoId(photo.id)}
                          className="group relative flex h-28 w-56 flex-shrink-0 cursor-pointer flex-col justify-end overflow-hidden rounded-lg border border-white/[0.08] bg-[#0a0c10] p-3 text-left transition-colors hover:border-white/30 sm:h-31 sm:w-64"
                        >
                          <img
                            src={photo.src}
                            alt={photo.alt}
                            loading="lazy"
                            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05060a]/90 via-transparent to-transparent"
                            aria-hidden="true"
                          />
                          <span className="relative z-10 line-clamp-1 text-xs font-medium text-white">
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
            <div className="grid w-full flex-1 grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {filteredPhotos.map((photo) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setLightboxPhotoId(photo.id)}
                  className="group relative flex aspect-[4/3] cursor-pointer flex-col justify-end overflow-hidden rounded-lg border border-white/[0.08] bg-[#0a0c10] p-3 text-left transition-colors hover:border-white/30"
                >
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    width={640}
                    height={480}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05060a]/90 via-transparent to-transparent"
                    aria-hidden="true"
                  />
                  <p className="relative z-10 line-clamp-1 text-xs font-medium text-white">
                    {photo.title}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Minimal Darkroom Lightbox */}
      <AnimatePresence>
        {activeLightboxPhoto && (
          <motion.div
            data-mas-modal="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setLightboxPhotoId(null)}
            role="dialog"
            aria-modal="true"
            aria-label={activeLightboxPhoto.title}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#05060a]/94 p-4 backdrop-blur-md sm:p-8"
          >
            <motion.div
              initial={{ scale: 0.98, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.98, opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0a0c10]"
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3">
                <div>
                  <h3 className="text-sm font-medium text-white">
                    {activeLightboxPhoto.title}
                  </h3>
                  <p className="text-xs text-zinc-500">
                    {activeLightboxPhoto.category} — {activeLightboxIndex + 1} of{' '}
                    {filteredPhotos.length}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxPhotoId(null)}
                  className="cursor-pointer rounded-md border border-white/10 px-2.5 py-1 text-xs text-zinc-300 hover:border-white/30 hover:text-white"
                >
                  Close
                </button>
              </div>

              <div className="relative flex min-h-[260px] flex-1 items-center justify-center bg-[#05060a] p-3 sm:min-h-[440px]">
                <img
                  src={activeLightboxPhoto.src}
                  alt={activeLightboxPhoto.alt}
                  className="max-h-[68dvh] w-auto rounded-md object-contain"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] px-5 py-3">
                <p className="text-xs text-zinc-400">{activeLightboxPhoto.alt}</p>
                {filteredPhotos.length > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const prevIdx =
                          (activeLightboxIndex - 1 + filteredPhotos.length) %
                          filteredPhotos.length;
                        setLightboxPhotoId(filteredPhotos[prevIdx].id);
                      }}
                      className="cursor-pointer rounded-md border border-white/10 px-3 py-1 text-xs text-zinc-300 hover:border-white/30 hover:text-white"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nextIdx = (activeLightboxIndex + 1) % filteredPhotos.length;
                        setLightboxPhotoId(filteredPhotos[nextIdx].id);
                      }}
                      className="cursor-pointer rounded-md border border-white/10 px-3 py-1 text-xs text-zinc-300 hover:border-white/30 hover:text-white"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
