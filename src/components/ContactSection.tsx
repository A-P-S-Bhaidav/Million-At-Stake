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

        {/* Main 12-Column Architectural Contact Grid */}
        <div className="grid w-full flex-1 grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
          {/* Left 7 Cols: 4 Event Coordinators in 1px Hairline Matrix */}
          <div className="flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0c10]/92 lg:col-span-7">
            <div className="border-b border-white/[0.08] px-5 py-3.5">
              <h3 className="text-xs font-medium tracking-[0.04em] text-[#e4d5b7]">
                Million At Stake Coordinators
              </h3>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-px bg-white/[0.08] sm:grid-cols-2">
              {MAS_COORDINATORS.map((person) => (
                <div
                  key={person.id}
                  className="flex flex-col justify-between bg-[#0a0c10] p-5 transition-colors hover:bg-[#0e1117] sm:p-6"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={person.photo}
                      alt={`${person.name} — Million At Stake Coordinator, E-Cell IIT Kharagpur`}
                      width={160}
                      height={160}
                      loading="lazy"
                      decoding="async"
                      className="h-16 w-16 shrink-0 aspect-square rounded-full border border-white/15 object-cover sm:h-20 sm:w-20"
                    />
                    <div className="min-w-0">
                      <h4 className="text-lg font-medium tracking-[-0.02em] text-white">
                        {person.name}
                      </h4>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        Entrepreneurship Cell, IIT Kharagpur
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 space-y-2.5 border-t border-white/[0.06] pt-3.5 text-xs">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[11px] text-zinc-500">Email</span>
                      <a
                        href={`mailto:${person.email}`}
                        className="break-all font-normal text-zinc-200 transition-colors hover:text-[#9eff1a]"
                      >
                        {person.email}
                      </a>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[11px] text-zinc-500">Phone</span>
                      <a
                        href={`tel:${person.phone.replace(/\s+/g, '')}`}
                        className="tabular-nums font-normal text-zinc-200 transition-colors hover:text-[#f0d48a]"
                      >
                        {person.phone}
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right 5 Cols: Campus Address, Key Schedule Ledger, and Direct Registration */}
          <div className="flex flex-col justify-between divide-y divide-white/[0.08] overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0c10]/92 lg:col-span-5">
            <div className="p-5 sm:p-6">
              <span className="text-xs font-medium text-[#e4d5b7]">
                Campus Venue
              </span>
              <h3 className="mt-1.5 text-base font-medium tracking-[-0.01em] text-white">
                Indian Institute of Technology Kharagpur
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400 sm:text-[13px]">
                Entrepreneurship Cell, IIT Kharagpur Campus, Kharagpur, West Bengal
                721302, India
              </p>
            </div>

            <div className="flex-1 p-5 sm:p-6">
              <span className="text-xs font-medium text-[#e4d5b7]">
                Summit Schedule
              </span>
              <dl className="mt-3 divide-y divide-white/[0.06] text-xs sm:text-[13px]">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-zinc-400">Startup Registration Deadline</dt>
                  <dd className="tabular-nums font-medium text-white">10th January</dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-zinc-400">Online Investor Session</dt>
                  <dd className="tabular-nums font-medium text-white">23rd January</dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-zinc-400">MAS Final Round (On-Campus)</dt>
                  <dd className="tabular-nums font-medium text-[#9eff1a]">
                    14th February
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#08090d] p-5 sm:px-6">
              <div>
                <span className="block text-[11px] text-zinc-500">
                  Official Portal
                </span>
                <a
                  href="https://ecell-iitkgp.co.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-white hover:text-[#9eff1a]"
                >
                  ecell-iitkgp.co.in
                </a>
              </div>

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
  );
}
