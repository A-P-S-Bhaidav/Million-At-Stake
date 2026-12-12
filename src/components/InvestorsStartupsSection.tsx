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
      className="flex h-full w-full flex-col overflow-y-auto px-2 pt-[76px] pb-2.5 sm:px-2.5 sm:pt-[80px] lg:px-3 lg:pt-[84px]"
    >
      <div className="flex w-full flex-1 flex-col">
        {/* Centered Header + Cohort Filter Pills */}
        <div className="mb-3 flex flex-col items-center gap-2 text-center">
          <h2 className="font-['Syne'] text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            Previous Investors &amp; Startups
          </h2>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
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
                  className={`cursor-pointer rounded-full px-2.5 py-1 font-sans text-xs transition-all ${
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
                className={`cursor-pointer rounded-full border px-3.5 py-1 font-sans text-xs font-medium transition-all ${
                  cohortFilter === c
                    ? 'border-[#9eff1a] bg-[#9eff1a] font-semibold text-[#05060a] shadow-[0_0_14px_rgba(158,255,26,0.35)]'
                    : 'border-white/12 bg-white/[0.03] text-[#e4d5b7] hover:border-[#f0d48a]/40'
                }`}
              >
                {c === 'ALL' ? 'All Editions' : c}
              </button>
            ))}
          </div>
        </div>

        {/* Main Split Showcase filling full width & height */}
        <div className="grid w-full flex-1 grid-cols-1 gap-2.5 lg:grid-cols-12 lg:gap-3">
          {/* Left 5 Columns: Past Investors */}
          {(activeTab === 'both' || activeTab === 'investors') && (
            <div className="flex flex-col gap-2.5 rounded-2xl border border-[#f0d48a]/22 bg-[#080c15]/90 p-3.5 sm:p-4 lg:col-span-5">
              <div className="flex items-center justify-center gap-2 border-b border-white/10 pb-2">
                <Briefcase className="h-4 w-4 text-[#f0d48a]" />
                <h3 className="font-['Syne'] text-sm font-bold tracking-wide text-[#f0d48a] sm:text-base">
                  Past Investors
                </h3>
              </div>

              <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2">
                {MAS_PREVIOUS_INVESTORS.map((inv) => (
                  <div
                    key={inv.id}
                    className="group flex flex-col justify-center rounded-xl border border-white/[0.08] bg-[#0b101c]/90 p-3 text-center transition-all duration-200 hover:border-[#f0d48a]/50 hover:bg-[#101726]"
                  >
                    <h4 className="font-sans text-sm font-bold text-white">
                      {inv.name}
                    </h4>
                    <p className="mt-1 text-xs font-medium text-[#9eff1a]/90">
                      {inv.role}
                    </p>
                    <p className="text-[11px] text-[#e4d5b7]/75">
                      {inv.organization}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Right 7 Columns: Funded Startups */}
          {(activeTab === 'both' || activeTab === 'startups') && (
            <div className="flex flex-col gap-2.5 rounded-2xl border border-[#9eff1a]/25 bg-[#080d14]/90 p-3.5 sm:p-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#9eff1a]" />
                  <h3 className="font-['Syne'] text-sm font-bold tracking-wide text-[#9eff1a] sm:text-base">
                    Funded Startups ({cohortFilter === 'ALL' ? "MAS'23 – MAS'25" : cohortFilter})
                  </h3>
                </div>
                <div className="flex items-center gap-1 rounded-full border border-[#9eff1a]/35 bg-[#9eff1a]/12 px-2.5 py-0.5 font-sans text-xs font-semibold text-[#9eff1a]">
                  <IndianRupee className="h-3 w-3" />
                  <span>{totalLakhsShown} Lakhs INR</span>
                </div>
              </div>

              <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-2">
                {filteredStartups.map((st) => {
                  const barPct = Math.min(100, Math.round((st.amountLakhs / 65) * 100));
                  return (
                    <motion.div
                      key={st.id}
                      layout
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.22 }}
                      className="group flex flex-col justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#0b111b]/95 p-3.5 transition-colors hover:border-[#9eff1a]/55"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-sans text-[11px] font-semibold text-[#f0d48a]">
                            {st.cohort}
                          </span>
                          <h4 className="font-sans text-sm leading-snug font-bold text-white">
                            {st.name}
                          </h4>
                        </div>
                        <span className="shrink-0 rounded-lg border border-[#9eff1a]/40 bg-[#9eff1a]/12 px-2 py-0.5 font-sans text-xs font-bold text-[#9eff1a]">
                          {st.amountDisplay}
                        </span>
                      </div>

                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          style={{ width: `${barPct}%` }}
                          className="h-full rounded-full bg-gradient-to-r from-[#9eff1a] to-[#f0d48a]"
                        />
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
