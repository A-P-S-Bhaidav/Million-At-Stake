import React from 'react';
import {
  MapPin,
  Shield,
  Users,
  Globe,
  Calendar,
  ArrowUpRight,
} from 'lucide-react';
import { MAS_COORDINATORS } from '../data/masContent.ts';

interface ContactSectionProps {
  onNavigateToRegister?: () => void;
  onOpenAdmin?: () => void;
}

export default function ContactSection({
  onNavigateToRegister,
  onOpenAdmin,
}: ContactSectionProps) {
  return (
    <div
      data-mas-scrollable="true"
      className="flex h-full w-full flex-col overflow-y-auto px-3 pt-16 pb-6 sm:px-5 sm:pt-20 lg:px-8 xl:px-10"
    >
      <div className="mx-auto my-auto flex w-full max-w-[1440px] flex-col">
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3 lg:mb-5">
        <div>
          <div className="mb-1 flex items-center gap-2.5">
            <span className="rounded border border-[#f0d48a]/35 bg-[#f0d48a]/10 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-[0.18em] text-[#f0d48a]">
              06
            </span>
            <span className="h-[1px] w-10 bg-gradient-to-r from-[#f0d48a] via-[#9eff1a] to-transparent" />
            <span className="font-mono text-[10px] tracking-[0.18em] text-[#9eff1a] uppercase sm:text-[11px]">
              ENTREPRENEURSHIP CELL · IIT KHARAGPUR
            </span>
          </div>
          <h2 className="font-['Syne'] text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
            Contact &amp; Summit Desk
          </h2>
        </div>

        {onNavigateToRegister && (
          <button
            type="button"
            onClick={onNavigateToRegister}
            className="flex cursor-pointer items-center gap-2 rounded-full border border-[#9eff1a] bg-[#9eff1a] px-4 py-2 font-mono text-xs font-bold tracking-wider text-[#05060a] uppercase shadow-[0_0_20px_rgba(158,255,26,0.3)] transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>Register Your Startup</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Main Content Grid: 4 Core Coordinators + Venue & GES 2027 Desk */}
      <div className="grid w-full grid-cols-1 gap-3.5 lg:grid-cols-12 lg:gap-5">
        {/* Left 7 Cols: Core MAS Coordinators */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#e4d5b7]/18 bg-[#090d16]/90 p-4 shadow-[0_14px_35px_rgba(0,0,0,0.45)] sm:p-5 lg:col-span-7">
          <div className="mb-3.5 flex items-center justify-between border-b border-white/[0.08] pb-2.5">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#9eff1a]" />
              <span className="font-mono text-xs font-semibold tracking-[0.15em] text-[#e4d5b7] uppercase">
                Million At Stake · Event Coordinators
              </span>
            </div>
            <span className="font-mono text-[10px] tracking-wider text-[#f0d48a] uppercase">
              GES 2027 Team
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:gap-3.5">
            {MAS_COORDINATORS.map((person, index) => (
              <div
                key={person.id}
                className="group relative flex items-center gap-3.5 overflow-hidden rounded-xl border border-white/[0.08] bg-[#060910]/90 p-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#9eff1a]/55"
              >
                {/* Monogram Avatar */}
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#f0d48a]/35 bg-gradient-to-br from-[#9eff1a]/20 via-[#0d1422] to-[#f0d48a]/15 font-['Syne'] text-lg font-extrabold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]">
                  {person.name.charAt(0)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate font-['Syne'] text-base font-bold text-white">
                      {person.name}
                    </h3>
                    <span className="font-mono text-[10px] text-[#f0d48a]/75">
                      0{index + 1}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-[#9eff1a]">
                    {person.designation}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[#e4d5b7]/70">
                    {person.department}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-3.5 text-xs leading-relaxed text-[#e4d5b7]/75">
            Reach out to the Entrepreneurship Cell, IIT Kharagpur team for startup
            shortlisting inquiries, VC &amp; angel panel partnerships, and on-campus
            Global Entrepreneurship Summit 2027 finale logistics.
          </p>
        </div>

        {/* Right 5 Cols: Venue, Finale Schedule & Ecosystem Presence */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#f0d48a]/22 bg-[#080c14]/92 p-4 sm:p-5 lg:col-span-5">
          <div className="space-y-3.5">
            <div className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-[#05080f] p-3.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#9eff1a]" />
              <div>
                <p className="font-mono text-[10px] tracking-[0.16em] text-[#f0d48a] uppercase">
                  On-Campus Finale Venue
                </p>
                <p className="mt-0.5 font-['Syne'] text-sm font-bold text-white sm:text-base">
                  Indian Institute of Technology Kharagpur
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[#e4d5b7]/80">
                  Entrepreneurship Cell, IIT Kharagpur Campus, Kharagpur, West Bengal
                  — 721302, India
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-[#05080f] p-3.5">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#f0d48a]" />
              <div>
                <p className="font-mono text-[10px] tracking-[0.16em] text-[#9eff1a] uppercase">
                  Key Summit Dates · 10th Edition
                </p>
                <ul className="mt-1 space-y-1 text-xs text-white/90">
                  <li className="flex items-center justify-between gap-2">
                    <span className="text-[#e4d5b7]/80">Registration Deadline</span>
                    <span className="font-mono font-semibold text-white">10th January</span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <span className="text-[#e4d5b7]/80">Online Investor Session</span>
                    <span className="font-mono font-semibold text-white">23rd January</span>
                  </li>
                  <li className="flex items-center justify-between gap-2">
                    <span className="text-[#e4d5b7]/80">MAS Final Round (GES 2027)</span>
                    <span className="font-mono font-semibold text-[#9eff1a]">
                      31st January
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#05080f] px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <Globe className="h-4 w-4 text-[#e4d5b7]" />
                <span className="text-xs text-[#e4d5b7]">
                  Entrepreneurship Cell, IIT Kharagpur
                </span>
              </div>
              <a
                href="https://ecell-iitkgp.org"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 font-mono text-[11px] text-[#9eff1a] hover:underline"
              >
                <span>ecell-iitkgp.org</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Executive Footer Bar with Secured Admin Database Portal Trigger */}
      <footer className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#f0d48a]/20 bg-[#070a12]/90 px-4 py-2.5 lg:mt-4">
        <div className="flex items-center gap-2.5">
          <img
            src="/mas-logo.png"
            alt="Million At Stake"
            className="h-6 w-auto object-contain"
          />
          <span className="text-xs text-[#e4d5b7]/75">
            © Global Entrepreneurship Summit 2027 · Entrepreneurship Cell, IIT Kharagpur
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#f0d48a]/30 bg-[#0b101c] px-3 py-1.5 font-mono text-[11px] tracking-wider text-[#f0d48a] uppercase transition-colors hover:border-[#9eff1a] hover:text-[#9eff1a]"
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Admin Portal</span>
            </button>
          )}
        </div>
        </footer>
      </div>
    </div>
  );
}
