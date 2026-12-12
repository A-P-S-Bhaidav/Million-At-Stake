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
      className="flex h-full w-full flex-col overflow-y-auto px-3 pt-16 pb-6 sm:px-5 sm:pt-20 lg:px-8 xl:px-10"
    >
      <div className="mx-auto my-auto flex w-full max-w-[1440px] flex-col">
        {/* Top Header + Quick Stat Strip */}
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3 lg:mb-4">
          <div>
            <div className="mb-1 flex items-center gap-2.5">
              <span className="rounded border border-[#f0d48a]/35 bg-[#f0d48a]/10 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-[0.18em] text-[#f0d48a]">
                01
              </span>
              <span className="h-[1px] w-10 bg-gradient-to-r from-[#f0d48a] via-[#9eff1a] to-transparent" />
              <span className="font-mono text-[10px] tracking-[0.18em] text-[#9eff1a] uppercase sm:text-[11px]">
                {MAS_OVERVIEW.editionBadge}
              </span>
            </div>
            <h2 className="font-['Syne'] text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
              What is MAS
            </h2>
          </div>

          {/* 3 Executive Stat Badges */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {MAS_OVERVIEW.stats.map((st) => (
              <div
                key={st.label}
                className="rounded-xl border border-[#f0d48a]/22 bg-[#080c15]/90 px-3 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
              >
                <div className="flex items-baseline gap-2">
                  <span className="font-['Syne'] text-base font-extrabold text-[#9eff1a] sm:text-lg">
                    {st.value}
                  </span>
                  <span className="font-mono text-[10px] tracking-wider text-[#e4d5b7] uppercase">
                    {st.label}
                  </span>
                </div>
                <p className="hidden text-[11px] text-white/55 sm:block">{st.sub}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Main Content Grid: Left Editorial Narrative + 4 Pillars, Right 2 Curated Event Photos */}
        <div className="grid w-full grid-cols-1 items-stretch gap-3.5 lg:grid-cols-12 lg:gap-5">
          {/* Left Column (7 cols): Overview Copy + 2x2 Value Pillars */}
          <div className="flex flex-col gap-3.5 lg:col-span-7">
            {/* Editorial Overview Vault */}
            <div className="relative overflow-hidden rounded-2xl border border-[#e4d5b7]/18 bg-gradient-to-br from-[#0c111d]/95 via-[#090d16]/95 to-[#070a11]/95 p-4 shadow-[0_14px_34px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(240,212,138,0.14)] sm:p-5">
              <div className="mb-2 flex items-start justify-between gap-3">
                <h3 className="font-['Syne'] text-base font-bold leading-snug text-[#f0d48a] sm:text-lg lg:text-xl">
                  {MAS_OVERVIEW.headline}
                </h3>
                {onNavigateToRegister && (
                  <button
                    type="button"
                    onClick={onNavigateToRegister}
                    className="hidden shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#9eff1a]/50 bg-[#9eff1a]/12 px-3 py-1 font-mono text-[11px] font-semibold tracking-wider text-[#9eff1a] uppercase transition-all hover:bg-[#9eff1a] hover:text-[#05060a] sm:inline-flex"
                  >
                    <span>Apply Now</span>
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
            </div>

            {/* 4 Core Pillars ("This Includes") */}
            <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2 lg:gap-3.5">
              {MAS_PILLARS.map((pillar, idx) => {
                const Icon = PILLAR_ICONS[idx % PILLAR_ICONS.length];
                return (
                  <div
                    key={pillar.id}
                    className="group relative flex flex-col justify-between rounded-2xl border border-white/10 bg-[#090d16]/90 p-3.5 transition-all duration-300 hover:border-[#9eff1a]/55 hover:bg-[#0d1418]/95 sm:p-4"
                  >
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="font-mono text-[10px] font-semibold tracking-[0.15em] text-[#f0d48a]">
                          {pillar.tag}
                        </span>
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#9eff1a]/25 bg-[#9eff1a]/10 text-[#9eff1a]">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                      </div>
                      <h4 className="font-sans text-sm font-bold text-white">
                        {pillar.title}
                      </h4>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/70">
                      {pillar.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column (5 cols): 2 Smartly Selected Real MAS Event Photographs (Absolute-positioned images prevent intrinsic height blowup on big screens!) */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-5 lg:flex lg:flex-col lg:gap-4">
            {MAS_OVERVIEW.leadPhotos.map((photo, idx) => (
              <figure
                key={photo.src}
                className="group relative h-[190px] w-full overflow-hidden rounded-2xl border border-[#f0d48a]/25 bg-[#080b13] shadow-[0_16px_38px_rgba(0,0,0,0.55)] sm:h-[210px] lg:min-h-[205px] lg:flex-1"
              >
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                />
                {/* Obsidian vignette gradient for theme harmony & caption legibility */}
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05060a]/95 via-[#05060a]/25 to-[#05060a]/30"
                  aria-hidden="true"
                />
                <div className="absolute top-3 left-3 z-10 rounded-full border border-[#9eff1a]/40 bg-[#05060a]/80 px-2.5 py-0.5 font-mono text-[10px] tracking-wider text-[#9eff1a] uppercase backdrop-blur-sm">
                  {idx === 0 ? 'On-Spot Capital Commitment' : 'Live Jury Boardroom'}
                </div>
                <figcaption className="absolute inset-x-3.5 bottom-3 z-10 text-xs font-medium leading-snug text-[#f3f4f6] drop-shadow">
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
