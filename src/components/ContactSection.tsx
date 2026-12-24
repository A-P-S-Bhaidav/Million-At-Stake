import React from 'react';
import { MAS_COORDINATORS } from '../data/masContent.ts';

interface ContactSectionProps {
  onNavigateToRegister?: () => void;
}

export default function ContactSection({
  onNavigateToRegister,
}: ContactSectionProps) {
  return (
    <div
      data-mas-scrollable="true"
      className="flex h-full w-full flex-col overflow-y-auto px-3 pt-[76px] pb-4 sm:px-5 sm:pt-[82px] lg:px-6"
    >
      <div className="flex w-full flex-1 flex-col justify-between gap-4">
        {/* Clean Editorial Header */}
        <div className="flex flex-col justify-between gap-2 border-b border-white/[0.08] pb-3.5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.04em] text-[#e4d5b7]/75">
              Entrepreneurship Cell, IIT Kharagpur
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl lg:text-[34px]">
              Contact &amp;{' '}
              <span className="font-editorial font-normal italic text-[#f0d48a]">
                Coordinators
              </span>
            </h2>
          </div>

          <a
            href="https://ecell-iitkgp.co.in"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-medium text-zinc-300 underline-offset-4 transition-colors hover:text-[#9eff1a] hover:underline"
          >
            ecell-iitkgp.co.in
          </a>
        </div>

        {/* Symmetrical 3-Column Architectural Frame (3 Coordinators on Top + 3 Aligned Summit Panels Below) */}
        <div className="flex w-full flex-1 flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0c10]/92">
          <div className="border-b border-white/[0.08] px-5 py-3 text-center md:text-left">
            <h3 className="text-xs font-medium tracking-[0.04em] text-[#e4d5b7]">
              Million At Stake Coordinators
            </h3>
          </div>

          {/* Top Row: 3 Equal Symmetrical Coordinator Columns */}
          <div className="grid flex-[1.35] grid-cols-1 gap-px bg-white/[0.08] md:grid-cols-3">
            {MAS_COORDINATORS.map((person) => (
              <div
                key={person.id}
                className="group flex flex-col items-center justify-center bg-[#0a0c10] px-6 py-6 text-center transition-colors hover:bg-[#0e1117] lg:py-8"
              >
                <div className="relative rounded-full p-1 ring-1 ring-[#e4d5b7]/25 transition-all duration-300 group-hover:ring-[#9eff1a]/60">
                  <img
                    src={person.photo}
                    alt={`${person.name} — Million At Stake Coordinator, E-Cell IIT Kharagpur`}
                    width={256}
                    height={256}
                    loading="lazy"
                    decoding="async"
                    className="h-32 w-32 shrink-0 aspect-square rounded-full object-cover shadow-[0_12px_32px_rgba(0,0,0,0.65)] sm:h-36 sm:w-36 xl:h-40 xl:w-40"
                  />
                </div>

                <h4 className="mt-4 text-lg font-semibold tracking-[-0.015em] text-white sm:text-xl">
                  {person.name}
                </h4>

                <div className="mt-2.5 flex flex-col items-center gap-1 text-xs sm:text-[13.5px]">
                  <a
                    href={`mailto:${person.email}`}
                    className="font-normal text-zinc-300 underline-offset-4 transition-colors hover:text-[#9eff1a] hover:underline"
                  >
                    {person.email}
                  </a>
                  <a
                    href={`tel:${person.phone.replace(/\s+/g, '')}`}
                    className="tabular-nums font-medium text-zinc-400 transition-colors hover:text-[#f0d48a]"
                  >
                    {person.phone}
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Row: 3 Equal Columns Aligned Directly to the 3 Coordinator Columns Above */}
          <div className="grid grid-cols-1 gap-px border-t border-white/[0.08] bg-white/[0.08] md:grid-cols-3">
            {/* Column 1: Campus Venue */}
            <div className="flex flex-col justify-between bg-[#08090d] p-5 sm:p-6">
              <span className="text-xs font-medium text-[#e4d5b7]">
                Campus Venue
              </span>
              <div className="mt-3">
                <h3 className="text-base font-medium tracking-[-0.01em] text-white">
                  Indian Institute of Technology Kharagpur
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400 sm:text-[13px]">
                  IIT Kharagpur Campus, Kharagpur, West Bengal 721302, India
                </p>
              </div>
            </div>

            {/* Column 2: Summit Schedule */}
            <div className="flex flex-col justify-between bg-[#08090d] p-5 sm:p-6">
              <span className="text-xs font-medium text-[#e4d5b7]">
                Summit Schedule
              </span>
              <dl className="mt-3 divide-y divide-white/[0.06] text-xs sm:text-[13px]">
                <div className="flex items-center justify-between gap-2 py-2">
                  <dt className="text-zinc-400">Registration Deadline</dt>
                  <dd className="tabular-nums font-medium text-white">10th January</dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-2">
                  <dt className="text-zinc-400">Online Investor Session</dt>
                  <dd className="tabular-nums font-medium text-white">23rd January</dd>
                </div>
                <div className="flex items-center justify-between gap-2 py-2">
                  <dt className="text-zinc-400">MAS Final Round</dt>
                  <dd className="tabular-nums font-medium text-[#9eff1a]">
                    14th February
                  </dd>
                </div>
              </dl>
            </div>

            {/* Column 3: Official Portal & Application */}
            <div className="flex flex-col justify-between gap-4 bg-[#08090d] p-5 sm:p-6">
              <div>
                <span className="text-xs font-medium text-[#e4d5b7]">
                  Official Portal
                </span>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400 sm:text-[13px]">
                  Visit Entrepreneurship Cell, IIT Kharagpur or submit your pitch
                  deck directly for GES 2027.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <a
                  href="https://ecell-iitkgp.co.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-white underline-offset-4 hover:text-[#9eff1a] hover:underline sm:text-[13px]"
                >
                  ecell-iitkgp.co.in
                </a>

                {onNavigateToRegister && (
                  <button
                    type="button"
                    onClick={onNavigateToRegister}
                    className="cursor-pointer rounded-lg bg-[#9eff1a] px-4 py-2 text-xs font-semibold text-[#05060a] transition-colors hover:bg-[#b5ff4d]"
                  >
                    Register Startup
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
