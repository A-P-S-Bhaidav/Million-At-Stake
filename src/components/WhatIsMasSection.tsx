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
      className="flex h-full w-full flex-col overflow-y-auto px-2 pt-[76px] pb-2.5 sm:px-2.5 sm:pt-[80px] lg:px-3 lg:pt-[84px]"
    >
      <div className="flex w-full flex-1 flex-col">
        {/* Centered Header */}
        <div className="mb-3 flex flex-col items-center text-center">
          <h2 className="font-['Syne'] text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            What is Million At Stake
          </h2>
          <p className="text-xs text-[#e4d5b7]/80">
            10th Edition · Global Entrepreneurship Summit 2027, IIT Kharagpur
          </p>
        </div>

        {/* Full-bleed Balanced Content Grid stretching vertically & horizontally */}
        <div className="grid w-full flex-1 grid-cols-1 items-stretch gap-2.5 lg:grid-cols-12 lg:gap-3">
          {/* Left Column (7 cols) */}
          <div className="flex flex-col gap-2.5 lg:col-span-7 lg:gap-3">
            {/* Editorial Overview Card */}
            <div className="relative flex flex-col justify-center overflow-hidden rounded-2xl border border-[#e4d5b7]/18 bg-gradient-to-br from-[#0c111d]/95 via-[#090d16]/95 to-[#070a11]/95 p-4 text-center shadow-[0_14px_34px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(240,212,138,0.14)] sm:p-5">
              <div className="mb-2 flex flex-wrap items-center justify-center gap-3">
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

              {/* 3 Stat Highlights */}
              <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-white/10 pt-3">
                {MAS_OVERVIEW.stats.map((st) => (
                  <div key={st.label} className="text-center">
                    <div className="font-['Syne'] text-lg font-extrabold text-[#9eff1a] sm:text-2xl">
                      {st.value}
                    </div>
                    <div className="text-[11px] font-medium text-[#e4d5b7]">
                      {st.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 4 Core Pillars expanding to fill remaining vertical space */}
            <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:gap-3">
              {MAS_PILLARS.map((pillar, idx) => {
                const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
                return (
                  <div
                    key={pillar.id}
                    className="group relative flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#090d16]/90 p-4 text-center transition-all duration-300 hover:border-[#9eff1a]/55 hover:bg-[#0d1418]/95"
                  >
                    <span className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl border border-[#9eff1a]/25 bg-[#9eff1a]/10 text-[#9eff1a]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <h4 className="font-sans text-sm font-bold text-white sm:text-base">
                      {pillar.title}
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/75">
                      {pillar.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column (5 cols): 2 Curated Event Photographs stretching top-to-bottom */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-5 lg:flex lg:flex-col lg:gap-3">
            {MAS_OVERVIEW.leadPhotos.map((photo) => (
              <figure
                key={photo.src}
                className="group relative min-h-[185px] w-full flex-1 overflow-hidden rounded-2xl border border-[#f0d48a]/25 bg-[#080b13] shadow-[0_16px_38px_rgba(0,0,0,0.55)]"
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
