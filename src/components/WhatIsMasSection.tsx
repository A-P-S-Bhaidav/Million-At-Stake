import React from 'react';
import { MAS_OVERVIEW, MAS_PILLARS } from '../data/masContent.ts';

interface WhatIsMasSectionProps {
  onNavigateToRegister?: () => void;
}

export default function WhatIsMasSection({ onNavigateToRegister }: WhatIsMasSectionProps) {
  return (
    <div
      data-mas-scrollable="true"
      className="flex h-full w-full flex-col overflow-y-auto px-3 pt-[76px] pb-4 sm:px-5 sm:pt-[82px] lg:px-6"
    >
      <div className="flex w-full flex-1 flex-col justify-between gap-4">
        {/* Top Editorial Header & Key Metrics Ledger */}
        <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] pb-3.5 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.04em] text-[#e4d5b7]/75">
              Global Entrepreneurship Summit 2027 — IIT Kharagpur
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl lg:text-[34px]">
              What is{' '}
              <span className="font-editorial font-normal italic text-[#f0d48a]">
                Million At Stake
              </span>
            </h2>
          </div>

          {/* 3-Metric Hairline Ledger */}
          <div className="grid grid-cols-3 divide-x divide-white/[0.09] rounded-lg border border-white/[0.08] bg-[#0a0c10]/90">
            {MAS_OVERVIEW.stats.map((st) => (
              <div key={st.label} className="px-3.5 py-2 sm:px-5">
                <div className="tabular-nums text-base font-semibold tracking-[-0.02em] text-white sm:text-lg">
                  {st.value}
                </div>
                <div className="text-[11px] text-zinc-400">{st.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Main 12-Column Architectural Split */}
        <div className="grid w-full flex-1 grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
          {/* Left 7 Cols: Unified Matte Frame (Narrative + 4-Quadrant Hairline Matrix) */}
          <div className="flex flex-col justify-between overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0c10]/92 lg:col-span-7">
            {/* Editorial Narrative */}
            <div className="flex flex-col justify-center p-5 sm:p-6 lg:p-7">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h3 className="text-lg font-medium tracking-[-0.02em] text-white sm:text-xl">
                  {MAS_OVERVIEW.headline}
                </h3>
                {onNavigateToRegister && (
                  <button
                    type="button"
                    onClick={onNavigateToRegister}
                    className="cursor-pointer text-xs font-medium text-[#9eff1a] underline-offset-4 hover:underline"
                  >
                    Submit startup application
                  </button>
                )}
              </div>

              <p className="mt-3 text-[13.5px] leading-[1.68] text-zinc-300 sm:text-sm">
                {MAS_OVERVIEW.leadParagraph}
              </p>
              <p className="mt-2.5 text-[13px] leading-[1.68] text-zinc-400 sm:text-[13.5px]">
                {MAS_OVERVIEW.secondaryParagraph}
              </p>
            </div>

            {/* 2x2 Hairline Value Matrix (Zero decorative icons, pure architectural grid) */}
            <div className="grid flex-1 grid-cols-1 gap-px border-t border-white/[0.08] bg-white/[0.08] sm:grid-cols-2">
              {MAS_PILLARS.map((pillar, idx) => (
                <div
                  key={pillar.id}
                  className="flex flex-col justify-between bg-[#0a0c10] p-4 transition-colors hover:bg-[#0e1117] sm:p-5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="text-sm font-medium tracking-[-0.01em] text-white">
                      {pillar.title}
                    </h4>
                    <span className="font-mono text-[11px] text-[#e4d5b7]/45">
                      0{idx + 1}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400 sm:text-[12.5px]">
                    {pillar.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right 5 Cols: 2 Curated Event Photographs */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-5 lg:flex lg:flex-col">
            {MAS_OVERVIEW.leadPhotos.map((photo) => (
              <figure
                key={photo.src}
                className="group relative min-h-[190px] w-full flex-1 overflow-hidden rounded-xl border border-white/[0.08] bg-[#08090d]"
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
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05060a]/90 via-[#05060a]/15 to-transparent"
                  aria-hidden="true"
                />
                <figcaption className="absolute inset-x-4 bottom-3 z-10 text-xs font-normal text-zinc-200">
                  {photo.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
