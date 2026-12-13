import React, { useState, useMemo } from 'react';
import {
  MAS_PREVIOUS_INVESTORS,
  MAS_FUNDED_STARTUPS,
} from '../data/masContent.ts';

type CohortFilter = 'ALL' | "MAS'25" | "MAS'24" | "MAS'23";

function formatCroreOrLakhs(lakhs: number): string {
  if (lakhs >= 100) {
    return `₹${(lakhs / 100).toFixed(2)} Cr`;
  }
  return `₹${lakhs} Lakhs`;
}

export default function InvestorsStartupsSection() {
  const [mobilePane, setMobilePane] = useState<'startups' | 'investors'>('startups');
  const [cohortFilter, setCohortFilter] = useState<CohortFilter>('ALL');

  const filteredStartups = useMemo(() => {
    if (cohortFilter === 'ALL') return MAS_FUNDED_STARTUPS;
    return MAS_FUNDED_STARTUPS.filter((s) => s.cohort === cohortFilter);
  }, [cohortFilter]);

  const totalLakhsShown = useMemo(
    () => filteredStartups.reduce((acc, s) => acc + s.amountLakhs, 0),
    [filteredStartups]
  );

  return (
    <div
      data-mas-scrollable="true"
      className="flex h-full w-full flex-col overflow-y-auto px-3 pt-[76px] pb-4 sm:px-5 sm:pt-[82px] lg:px-6"
    >
      <div className="flex w-full flex-1 flex-col justify-between gap-4">
        {/* Editorial Header + Controls */}
        <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] pb-3.5 lg:flex-row lg:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.04em] text-[#e4d5b7]/75">
              Track Record &amp; Jury Panel
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-3xl lg:text-[34px]">
              Previous Investors &amp;{' '}
              <span className="font-editorial font-normal italic text-[#f0d48a]">
                Funded Startups
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
            {/* Mobile / Tablet Pane Switcher */}
            <div className="flex rounded-lg border border-white/10 bg-[#0a0c10] p-0.5 lg:hidden">
              <button
                type="button"
                onClick={() => setMobilePane('startups')}
                className={`cursor-pointer rounded-md px-3 py-1 text-xs transition-colors ${
                  mobilePane === 'startups'
                    ? 'bg-white font-semibold text-[#05060a]'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Funded Startups
              </button>
              <button
                type="button"
                onClick={() => setMobilePane('investors')}
                className={`cursor-pointer rounded-md px-3 py-1 text-xs transition-colors ${
                  mobilePane === 'investors'
                    ? 'bg-white font-semibold text-[#05060a]'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Past Investors
              </button>
            </div>

            {/* Cohort Edition Filter */}
            <div className="flex items-center gap-1">
              {(['ALL', "MAS'25", "MAS'24", "MAS'23"] as const).map((cohort) => {
                const active = cohortFilter === cohort;
                return (
                  <button
                    key={cohort}
                    type="button"
                    onClick={() => {
                      setCohortFilter(cohort);
                      setMobilePane('startups');
                    }}
                    className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                      active
                        ? 'border-white bg-white font-semibold text-[#05060a]'
                        : 'border-white/10 bg-[#0a0c10] text-zinc-400 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    {cohort === 'ALL' ? 'All Cohorts' : cohort.replace("'", " ’")}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Unified Architectural Frame: Left = Funded Deal Ledger, Right = Distinguished Investor Roster */}
        <div className="grid w-full flex-1 grid-cols-1 overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0c10]/92 lg:grid-cols-12 lg:divide-x lg:divide-white/[0.08]">
          {/* Funded Startups Ledger (7 Cols on Laptop) */}
          <div
            className={`flex flex-col justify-between lg:col-span-7 ${
              mobilePane === 'investors' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* Column Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#08090d] px-5 py-3">
              <div className="flex items-baseline gap-2.5">
                <h3 className="text-xs font-medium tracking-[0.04em] text-[#e4d5b7]">
                  Funded Venture Ledger
                </h3>
                <span className="text-xs text-zinc-500">
                  {filteredStartups.length} companies
                </span>
              </div>
              <div className="text-right">
                <span className="font-mono text-xs font-semibold tabular-nums text-[#9eff1a]">
                  {formatCroreOrLakhs(totalLakhsShown)} committed
                </span>
              </div>
            </div>

            {/* Table Column Labels */}
            <div className="grid grid-cols-12 border-b border-white/[0.06] px-5 py-2 text-[11px] font-medium text-zinc-500">
              <span className="col-span-3 sm:col-span-2">Cohort</span>
              <span className="col-span-5 sm:col-span-6">Startup</span>
              <span className="col-span-4 text-right">Commitment</span>
            </div>

            {/* Deal Rows */}
            <div className="flex flex-1 flex-col divide-y divide-white/[0.06]">
              {filteredStartups.map((startup) => (
                <div
                  key={startup.id}
                  className="group grid flex-1 grid-cols-12 items-center px-5 py-2.5 transition-colors hover:bg-white/[0.025]"
                >
                  <span className="col-span-3 font-mono text-xs text-[#e4d5b7]/70 sm:col-span-2">
                    {startup.cohort.replace("'", " ’")}
                  </span>

                  <div className="col-span-5 flex items-center gap-3 pr-2 sm:col-span-6">
                    <span className="truncate text-[13.5px] font-medium tracking-[-0.01em] text-white sm:text-sm">
                      {startup.name}
                    </span>
                    <span
                      className="hidden flex-1 border-b border-dashed border-white/[0.08] sm:block"
                      aria-hidden="true"
                    />
                  </div>

                  <span className="col-span-4 text-right font-mono text-xs font-medium tabular-nums text-[#9eff1a] sm:text-[13px]">
                    {startup.amountDisplay.replace(' INR', '')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Past Investors Roster (5 Cols on Laptop) */}
          <div
            className={`flex flex-col justify-between lg:col-span-5 ${
              mobilePane === 'startups' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#08090d] px-5 py-3">
              <h3 className="text-xs font-medium tracking-[0.04em] text-[#e4d5b7]">
                Past Investor Jury
              </h3>
              <span className="text-xs text-zinc-500">
                Venture Capital &amp; Angels
              </span>
            </div>

            <div className="grid grid-cols-12 border-b border-white/[0.06] px-5 py-2 text-[11px] font-medium text-zinc-500">
              <span className="col-span-6">Panelist</span>
              <span className="col-span-6 text-right">Affiliation &amp; Role</span>
            </div>

            <div className="flex flex-1 flex-col divide-y divide-white/[0.06]">
              {MAS_PREVIOUS_INVESTORS.map((investor, idx) => (
                <div
                  key={investor.id}
                  className="grid flex-1 grid-cols-12 items-center gap-2 px-5 py-2.5 transition-colors hover:bg-white/[0.025]"
                >
                  <div className="col-span-6 flex items-baseline gap-2.5">
                    <span className="font-mono text-[11px] tabular-nums text-zinc-600">
                      0{idx + 1}
                    </span>
                    <span className="text-[13.5px] font-medium tracking-[-0.01em] text-white sm:text-sm">
                      {investor.name}
                    </span>
                  </div>

                  <div className="col-span-6 text-right">
                    {investor.organization ? (
                      <>
                        <span className="block text-xs font-medium text-zinc-200">
                          {investor.organization}
                        </span>
                        <span className="block text-[11px] text-zinc-500">
                          {investor.role}
                        </span>
                      </>
                    ) : (
                      <span className="text-xs text-zinc-300">{investor.role}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
