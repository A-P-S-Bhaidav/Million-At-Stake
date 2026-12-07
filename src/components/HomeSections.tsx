import React from 'react';
import type { ViewportMetrics } from '../hooks/useViewportTier.ts';
import Mas3DScene from './Mas3DScene.tsx';
import SharkTimelineSection from './SharkTimelineSection.tsx';
import GallerySection from './GallerySection.tsx';

export interface HomeSectionDef {
  id: string;
  number: string;
  label: string;
  title: string;
  showInNavbar: boolean;
}

// Updated exact section sequence:
// 0: Hero (removed from Navbar; accessible via MAS Logo in Navbar)
// 1: What is MAS
// 2: MAS Timeline (Shark-driven interactive timeline)
// 3: Register
// 4: Gallery (added right after Register; Past Funds removed!)
// 5: Previous investors and startups
// 6: Contact info
export const HOME_SECTIONS: HomeSectionDef[] = [
  {
    id: 'hero',
    number: '00',
    label: 'Hero',
    title: 'Million At Stake',
    showInNavbar: false,
  },
  {
    id: 'what-is-mas',
    number: '01',
    label: 'What is MAS',
    title: 'What is MAS',
    showInNavbar: true,
  },
  {
    id: 'mas-timeline',
    number: '02',
    label: 'MAS Timeline',
    title: 'MAS Timeline',
    showInNavbar: true,
  },
  {
    id: 'register',
    number: '03',
    label: 'Register',
    title: 'Register',
    showInNavbar: true,
  },
  {
    id: 'gallery',
    number: '04',
    label: 'Gallery',
    title: 'Gallery',
    showInNavbar: true,
  },
  {
    id: 'previous-investors-startups',
    number: '05',
    label: 'Investors & Startups',
    title: 'Previous investors and startups',
    showInNavbar: true,
  },
  {
    id: 'contact-info',
    number: '06',
    label: 'Contact',
    title: 'Contact info',
    showInNavbar: true,
  },
];

function PlaceholderVault({
  label,
  className = '',
  showBars = true,
}: {
  label: string;
  className?: string;
  showBars?: boolean;
}) {
  return (
    <div
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#e4d5b7]/16 bg-[#0a0e18]/90 p-4 shadow-[0_12px_30px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(240,212,138,0.12)] transition-colors duration-300 hover:border-[#9eff1a]/45 sm:p-5 ${className}`}
    >
      <div className="flex items-center gap-2.5">
        <span className="h-2 w-2 rounded-full bg-[#9eff1a] shadow-[0_0_8px_rgba(158,255,26,0.5)]" />
        <span className="font-mono text-xs tracking-[0.14em] text-[#e4d5b7] uppercase">
          {label}
        </span>
      </div>

      {showBars && (
        <div className="mt-5 space-y-2.5" aria-hidden="true">
          <span className="block h-2 w-11/12 rounded-full bg-gradient-to-r from-white/18 via-[#e4d5b7]/10 to-transparent" />
          <span className="block h-2 w-3/4 rounded-full bg-gradient-to-r from-white/14 via-[#e4d5b7]/8 to-transparent" />
          <span className="block h-2 w-1/2 rounded-full bg-gradient-to-r from-[#9eff1a]/22 to-transparent" />
        </div>
      )}
    </div>
  );
}

function SectionHeading({ number, title }: { number: string; title: string }) {
  return (
    <header className="mb-3 sm:mb-4">
      <div className="mb-1 flex items-center gap-2.5">
        <span className="rounded border border-[#f0d48a]/35 bg-[#f0d48a]/10 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-[0.18em] text-[#f0d48a]">
          {number}
        </span>
        <span className="h-[1px] w-14 bg-gradient-to-r from-[#f0d48a] via-[#9eff1a] to-transparent" />
      </div>
      <h2 className="font-['Syne'] text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
        {title}
      </h2>
    </header>
  );
}

export function renderHomeSectionContent({
  section,
  metrics,
  isHeroActive,
  isSectionActive,
  ambientPaused,
}: {
  section: HomeSectionDef;
  metrics: ViewportMetrics;
  isHeroActive: boolean;
  isSectionActive: boolean;
  ambientPaused: boolean;
}) {
  switch (section.id) {
    case 'hero':
      return (
        <div className="h-full w-full">
          <Mas3DScene
            mode="hero"
            metrics={metrics}
            active={isHeroActive}
            paused={ambientPaused}
          />
        </div>
      );

    case 'what-is-mas':
      return (
        <div className="flex h-full w-full flex-col justify-center px-3 pt-16 pb-6 sm:px-5 sm:pt-20 lg:px-7">
          <SectionHeading number={section.number} title={section.title} />
          <div className="grid w-full grid-cols-1 gap-3 md:grid-cols-12 lg:gap-4">
            <PlaceholderVault
              label="Primary Content Placeholder"
              className="min-h-[190px] sm:min-h-[260px] md:col-span-7 lg:min-h-[380px]"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:col-span-5 md:grid-cols-1 lg:gap-4">
              <PlaceholderVault
                label="Placeholder 01"
                className="min-h-[120px] lg:min-h-[182px]"
              />
              <PlaceholderVault
                label="Placeholder 02"
                className="min-h-[120px] lg:min-h-[182px]"
              />
            </div>
          </div>
        </div>
      );

    case 'mas-timeline':
      return (
        <SharkTimelineSection
          metrics={metrics}
          paused={ambientPaused || !isSectionActive}
        />
      );

    case 'register':
      return (
        <div className="flex h-full w-full flex-col justify-center px-3 pt-16 pb-6 sm:px-5 sm:pt-20 lg:px-7">
          <SectionHeading number={section.number} title={section.title} />
          <div className="grid w-full grid-cols-1 gap-3 lg:grid-cols-12 lg:gap-4">
            <PlaceholderVault
              label="Registration Brief Placeholder"
              className="min-h-[140px] lg:col-span-5 lg:min-h-[360px]"
            />
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#f0d48a]/25 bg-[#090d16]/85 p-4 sm:p-6 lg:col-span-7">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <PlaceholderVault label="Input Placeholder 01" showBars={false} />
                <PlaceholderVault label="Input Placeholder 02" showBars={false} />
                <PlaceholderVault label="Input Placeholder 03" showBars={false} />
                <PlaceholderVault label="Input Placeholder 04" showBars={false} />
              </div>
              <div className="flex h-12 w-full items-center justify-center rounded-xl border border-[#9eff1a] bg-[#9eff1a]/15 font-mono text-xs font-semibold tracking-[0.18em] text-[#9eff1a] uppercase">
                Action Placeholder
              </div>
            </div>
          </div>
        </div>
      );

    case 'gallery':
      return (
        <GallerySection
          metrics={metrics}
          paused={ambientPaused || !isSectionActive}
        />
      );

    case 'previous-investors-startups':
      return (
        <div className="flex h-full w-full flex-col justify-center px-3 pt-16 pb-6 sm:px-5 sm:pt-20 lg:px-7">
          <SectionHeading number={section.number} title={section.title} />
          <div className="flex w-full flex-col gap-3.5">
            <div>
              <p className="mb-2 font-mono text-[11px] tracking-[0.18em] text-[#f0d48a] uppercase">
                Investors Placeholder
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:gap-4">
                {[1, 2, 3, 4].map((idx) => (
                  <PlaceholderVault
                    key={`inv-${idx}`}
                    label={`Investor 0${idx}`}
                    showBars={metrics.tier !== 'mobile'}
                    className="min-h-[85px] lg:min-h-[148px]"
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2 font-mono text-[11px] tracking-[0.18em] text-[#9eff1a] uppercase">
                Startups Placeholder
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:gap-4">
                {[1, 2, 3, 4].map((idx) => (
                  <PlaceholderVault
                    key={`stp-${idx}`}
                    label={`Startup 0${idx}`}
                    showBars={metrics.tier !== 'mobile'}
                    className="min-h-[85px] lg:min-h-[148px]"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      );

    case 'contact-info':
      return (
        <div className="flex h-full w-full flex-col justify-center px-3 pt-16 pb-6 sm:px-5 sm:pt-20 lg:px-7">
          <SectionHeading number={section.number} title={section.title} />
          <div className="flex w-full flex-col gap-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:gap-4">
              <PlaceholderVault
                label="Contact Placeholder 01"
                className="min-h-[125px] lg:min-h-[245px]"
              />
              <PlaceholderVault
                label="Contact Placeholder 02"
                className="min-h-[125px] lg:min-h-[245px]"
              />
              <PlaceholderVault
                label="Contact Placeholder 03"
                className="min-h-[125px] lg:min-h-[245px]"
              />
            </div>
            <div className="flex h-13 w-full items-center justify-center rounded-xl border border-[#f0d48a]/20 bg-[#080b13]/85 font-mono text-xs tracking-[0.18em] text-[#e4d5b7]/75 uppercase">
              Footer Placeholder
            </div>
          </div>
        </div>
      );

    default:
      return null;
  }
}
