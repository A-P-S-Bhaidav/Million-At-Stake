import React from 'react';
import { Award, TrendingUp, Users, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { MAS_OVERVIEW, MAS_PILLARS } from '../data/masContent.ts';

interface WhatIsMasSectionProps {
  onNavigateToRegister?: () => void;
}

const PILLAR_ICONS = [Users, TrendingUp, ShieldCheck, Award];

export default function WhatIsMasSection({ onNavigateToRegister }: WhatIsMasSectionProps) {
  return (
    <div
      data-mas-scrollable="true"
      className="flex h-full w-full flex-col overflow-y-auto px-2.5 pt-[66px] pb-3 sm:px-3.5 lg:px-4 lg:pr-6"
    >
      <div className="mx-auto my-auto flex w-full max-w-[1760px] flex-col">
        {/* Centered Header + Key Highlights */}
        <div className="mb-3 flex flex-col items-center text-center">
          <h2 className="font-['Syne'] text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
            What is Million At Stake
          </h2>
          <p className="mt-0.5 text-xs text-[#e4d5b7]/80 sm:text-sm">
            10th Edition · Global Entrepreneurship Summit 2027, IIT Kharagpur
          </p>
        </div>

        {/* Main Balanced Content Grid */}
        <div className="grid w-full grid-cols-1 items-stretch gap-3 lg:grid-cols-12 lg:gap-3.5">
          {/* Left Column (7 cols): Overview Copy + 3 Stats + 2x2 Value Pillars */}
          <div className="flex flex-col gap-3 lg:col-span-7">
            {/* Editorial Overview Vault */}
            <div className="relative overflow-hidden rounded-2xl border border-[#e4d5b7]/18 bg-gradient-to-br from-[#0c111d]/95 via-[#090d16]/95 to-[#070a11]/95 p-4 shadow-[0_14px_34px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(240,212,138,0.14)] sm:p-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-['Syne'] text-base font-bold leading-snug text-[#f0d48a] sm:text-lg lg:text-xl">
                  {MAS_OVERVIEW.headline}
                </h3>
                {onNavigateToRegister && (
                  <button
                    type="button"
                    onClick={onNavigateToRegister}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#9eff1a]/55 bg-[#9eff1a]/12 px-3 py-1 font-sans text-xs font-semibold text-[#9eff1a] transition-all hover:bg-[#9eff1a] hover:text-[#05060a]"
                  >
                    <span>Register Startup</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <p className="text-xs leading-relaxed text-white/88 sm:text-sm">
                {MAS_OVERVIEW.leadParagraph}
              </p>
              <p className="mt-2 hidden text-xs leading-relaxed text-[#e4d5b7]/82 sm:block sm:text-[13px]">
                {MAS_OVERVIEW.secondaryParagraph}
              </p>

              {/* 3 Stat Highlights integrated cleanly inside the overview card */}
              <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-white/10 pt-3">
                {MAS_OVERVIEW.stats.map((st) => (
                  <div key={st.label} className="text-center">
                    <div className="font-['Syne'] text-base font-extrabold text-[#9eff1a] sm:text-xl">
                      {st.value}
                    </div>
                    <div className="text-[11px] font-medium text-[#e4d5b7]">
                      {st.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 4 Core Pillars */}
            <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:gap-3">
              {MAS_PILLARS.map((pillar, idx) => {
                const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
                return (
                  <div
                    key={pillar.id}
                    className="group relative flex flex-col justify-center rounded-2xl border border-white/10 bg-[#090d16]/90 p-3.5 transition-all duration-300 hover:border-[#9eff1a]/55 hover:bg-[#0d1418]/95 sm:p-4"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#9eff1a]/25 bg-[#9eff1a]/10 text-[#9eff1a]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <h4 className="font-sans text-sm font-bold text-white">
                        {pillar.title}
                      </h4>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-white/72">
                      {pillar.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column (5 cols): 2 Curated Event Photographs */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-5 lg:flex lg:flex-col lg:gap-3">
            {MAS_OVERVIEW.leadPhotos.map((photo) => (
              <figure
                key={photo.src}
                className="group relative h-[185px] w-full overflow-hidden rounded-2xl border border-[#f0d48a]/25 bg-[#080b13] shadow-[0_16px_38px_rgba(0,0,0,0.55)] sm:h-[205px] lg:min-h-[195px] lg:flex-1"
              >
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05060a]/92 via-transparent to-transparent"
                  aria-hidden="true"
                />
                <figcaption className="absolute inset-x-3.5 bottom-3 z-10 text-center text-xs font-medium leading-snug text-[#f3f4f6] drop-shadow">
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
