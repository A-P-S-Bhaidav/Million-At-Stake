import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Briefcase, Sparkles, IndianRupee } from 'lucide-react';
import {
  MAS_PREVIOUS_INVESTORS,
  MAS_FUNDED_STARTUPS,
} from '../data/masContent.ts';

type CohortFilter = 'ALL' | "MAS'25" | "MAS'24" | "MAS'23";

export default function InvestorsStartupsSection() {
  const [activeTab, setActiveTab] = useState<'both' | 'investors' | 'startups'>('both');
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
      className="flex h-full w-full flex-col overflow-y-auto px-3 pt-16 pb-6 sm:px-5 sm:pt-20 lg:px-8 xl:px-10"
    >
      <div className="mx-auto my-auto flex w-full max-w-[1440px] flex-col">
      {/* Header + View & Cohort Filters */}
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2.5 lg:mb-4">
        <div>
          <div className="mb-1 flex items-center gap-2.5">
            <span className="rounded border border-[#f0d48a]/35 bg-[#f0d48a]/10 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-[0.18em] text-[#f0d48a]">
              05
            </span>
            <span className="h-[1px] w-12 bg-gradient-to-r from-[#f0d48a] via-[#9eff1a] to-transparent" />
            <span className="font-mono text-[11px] tracking-[0.16em] text-[#9eff1a] uppercase">
              ₹4.07 Cr+ Committed · MAS&apos;23 – MAS&apos;25
            </span>
          </div>
          <h2 className="font-['Syne'] text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
            Previous Investors &amp; Startups
          </h2>
        </div>

        {/* Mobile/Tablet View Switcher + Cohort Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center rounded-full border border-[#f0d48a]/25 bg-[#080c14]/90 p-0.5 lg:hidden">
            {(
              [
                ['both', 'All'],
                ['investors', 'Investors'],
                ['startups', 'Startups'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`cursor-pointer rounded-full px-2.5 py-1 font-mono text-[10px] uppercase transition-all ${
                  activeTab === key
                    ? 'bg-white font-semibold text-[#05060a]'
                    : 'text-[#e4d5b7]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {(['ALL', "MAS'25", "MAS'24", "MAS'23"] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setCohortFilter(c);
                if (activeTab === 'investors') setActiveTab('both');
              }}
              className={`cursor-pointer rounded-full border px-3 py-1 font-mono text-[11px] transition-all ${
                cohortFilter === c
                  ? 'border-[#9eff1a] bg-[#9eff1a] font-semibold text-[#05060a] shadow-[0_0_14px_rgba(158,255,26,0.35)]'
                  : 'border-white/12 bg-white/[0.03] text-[#e4d5b7] hover:border-[#f0d48a]/40'
              }`}
            >
              {c === 'ALL' ? 'All Cohorts' : c}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Showcase: Left = 8 Past Investors Jury, Right = 10 Funded Startups Track Record */}
      <div className="grid w-full grid-cols-1 gap-3.5 lg:grid-cols-12 lg:gap-4">
        {/* Left 5 Columns: Distinguished Investor Jury Panel */}
        {(activeTab === 'both' || activeTab === 'investors') && (
          <div className="flex flex-col justify-between gap-2.5 rounded-2xl border border-[#f0d48a]/22 bg-[#080c15]/90 p-3.5 sm:p-4 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-[#f0d48a]" />
                <h3 className="font-mono text-xs font-semibold tracking-[0.16em] text-[#f0d48a] uppercase">
                  Distinguished Investor Panel
                </h3>
              </div>
              <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-[#e4d5b7]">
                {MAS_PREVIOUS_INVESTORS.length} Sharks
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {MAS_PREVIOUS_INVESTORS.map((inv) => (
                <div
                  key={inv.id}
                  className="group flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#0b101c]/90 p-3 transition-all duration-200 hover:border-[#f0d48a]/50 hover:bg-[#101726]"
                >
                  <div>
                    <span className="inline-block rounded border border-[#f0d48a]/25 bg-[#f0d48a]/[0.07] px-1.5 py-0.5 font-mono text-[9px] tracking-wider text-[#f0d48a] uppercase">
                      {inv.badge}
                    </span>
                    <h4 className="mt-1.5 font-sans text-sm font-bold text-white">
                      {inv.name}
                    </h4>
                  </div>
                  <div className="mt-1">
                    <p className="text-[11px] font-medium text-[#9eff1a]/90">
                      {inv.role}
                    </p>
                    <p className="text-[11px] text-[#e4d5b7]/75">
                      {inv.organization}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Right 7 Columns: Funded Startups Portfolio (MAS'23, MAS'24, MAS'25) */}
        {(activeTab === 'both' || activeTab === 'startups') && (
          <div className="flex flex-col justify-between gap-2.5 rounded-2xl border border-[#9eff1a]/25 bg-[#080d14]/90 p-3.5 sm:p-4 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#9eff1a]" />
                <h3 className="font-mono text-xs font-semibold tracking-[0.16em] text-[#9eff1a] uppercase">
                  Funded Startups Portfolio ({cohortFilter === 'ALL' ? "MAS'23 – MAS'25" : cohortFilter})
                </h3>
              </div>
              <div className="flex items-center gap-1.5 rounded-full border border-[#9eff1a]/35 bg-[#9eff1a]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#9eff1a]">
                <IndianRupee className="h-3 w-3" />
                <span>{totalLakhsShown} Lakhs INR Committed</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {filteredStartups.map((st) => {
                const barPct = Math.min(100, Math.round((st.amountLakhs / 65) * 100));
                return (
                  <motion.div
                    key={st.id}
                    layout
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.22 }}
                    className="group flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#0b111b]/95 p-3 transition-colors hover:border-[#9eff1a]/55"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[10px] font-semibold tracking-wider text-[#f0d48a]">
                          {st.cohort}
                        </span>
                        <h4 className="font-sans text-sm leading-snug font-bold text-white">
                          {st.name}
                        </h4>
                      </div>
                      <span className="shrink-0 rounded-lg border border-[#9eff1a]/40 bg-[#9eff1a]/12 px-2 py-0.5 font-mono text-[11px] font-bold text-[#9eff1a]">
                        {st.amountDisplay}
                      </span>
                    </div>

                    <div className="mt-2">
                      <div className="mb-1 flex items-center justify-between text-[10px] text-[#e4d5b7]/70">
                        <span>{st.sectorTag}</span>
                        <span className="font-mono text-white/50">On-Spot Deal</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          style={{ width: `${barPct}%` }}
                          className="h-full rounded-full bg-gradient-to-r from-[#9eff1a] to-[#f0d48a]"
                        />
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        )}
        </div>
      </div>
    </div>
  );
}
