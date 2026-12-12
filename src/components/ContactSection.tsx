import React from 'react';
import {
  MapPin,
  Mail,
  Phone,
  Globe,
  Calendar,
  ArrowUpRight,
} from 'lucide-react';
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
      className="flex h-full w-full flex-col overflow-y-auto px-2.5 pt-[66px] pb-3 sm:px-3.5 lg:px-4 lg:pr-6"
    >
      <div className="mx-auto my-auto flex w-full max-w-[1760px] flex-col">
        {/* Centered Header */}
        <div className="mb-3 flex flex-col items-center text-center lg:mb-4">
          <h2 className="font-['Syne'] text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
            Contact Us
          </h2>
          <p className="mt-0.5 text-xs text-[#e4d5b7]/80 sm:text-sm">
            Entrepreneurship Cell, IIT Kharagpur · Global Entrepreneurship Summit 2027
          </p>
        </div>

        {/* Main Content Grid: 4 Core Coordinators + Campus Venue & Key Dates */}
        <div className="grid w-full grid-cols-1 gap-3 lg:grid-cols-12 lg:gap-4">
          {/* Left 7 Cols: 4 Coordinators with Direct Email & Phone */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#e4d5b7]/18 bg-[#090d16]/90 p-4 shadow-[0_14px_35px_rgba(0,0,0,0.45)] sm:p-5 lg:col-span-7">
            <div className="mb-3 border-b border-white/[0.08] pb-2 text-center">
              <h3 className="font-['Syne'] text-base font-bold text-[#f0d48a] sm:text-lg">
                Event Coordinators
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {MAS_COORDINATORS.map((person) => (
                <div
                  key={person.id}
                  className="group flex flex-col items-center rounded-xl border border-white/[0.08] bg-[#060910]/90 p-4 text-center transition-all duration-300 hover:-translate-y-0.5 hover:border-[#9eff1a]/55"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#f0d48a]/35 bg-gradient-to-br from-[#9eff1a]/20 via-[#0d1422] to-[#f0d48a]/15 font-['Syne'] text-lg font-extrabold text-white">
                    {person.name.charAt(0)}
                  </div>

                  <h4 className="mt-2 font-['Syne'] text-base font-bold text-white">
                    {person.name}
                  </h4>

                  <div className="mt-2 flex flex-col items-center gap-1.5 text-xs">
                    <a
                      href={`mailto:${person.email}`}
                      className="inline-flex items-center gap-1.5 text-[#e4d5b7] transition-colors hover:text-[#9eff1a]"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0 text-[#9eff1a]" />
                      <span className="break-all">{person.email}</span>
                    </a>
                    <a
                      href={`tel:${person.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1.5 font-medium text-white/90 transition-colors hover:text-[#f0d48a]"
                    >
                      <Phone className="h-3.5 w-3.5 shrink-0 text-[#f0d48a]" />
                      <span>{person.phone}</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right 5 Cols: Venue, Key Dates & Official E-Cell Website */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#f0d48a]/22 bg-[#080c14]/92 p-4 sm:p-5 lg:col-span-5">
            <div className="space-y-3">
              <div className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-[#05080f] p-3.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#9eff1a]" />
                <div>
                  <p className="font-['Syne'] text-sm font-bold text-white sm:text-base">
                    Indian Institute of Technology Kharagpur
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#e4d5b7]/80">
                    Entrepreneurship Cell, IIT Kharagpur, West Bengal — 721302, India
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-[#05080f] p-3.5">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#f0d48a]" />
                <div className="flex-1">
                  <p className="font-['Syne'] text-sm font-bold text-white">
                    Important Dates
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-white/90">
                    <li className="flex items-center justify-between gap-2">
                      <span className="text-[#e4d5b7]/80">Registration Deadline</span>
                      <span className="font-semibold text-white">10th January</span>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span className="text-[#e4d5b7]/80">Online Investor Session</span>
                      <span className="font-semibold text-white">23rd January</span>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span className="text-[#e4d5b7]/80">MAS Final Round</span>
                      <span className="font-semibold text-[#9eff1a]">
                        31st January
                      </span>
                    </li>
                  </ul>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#05080f] px-3.5 py-3">
                <div className="flex items-center gap-2.5">
                  <Globe className="h-4 w-4 text-[#e4d5b7]" />
                  <span className="text-xs text-[#e4d5b7]">
                    Official E-Cell Website
                  </span>
                </div>
                <a
                  href="https://ecell-iitkgp.co.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-xs font-semibold text-[#9eff1a] hover:underline"
                >
                  <span>ecell-iitkgp.co.in</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            {onNavigateToRegister && (
              <button
                type="button"
                onClick={onNavigateToRegister}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#9eff1a] py-2.5 font-sans text-xs font-bold text-[#05060a] shadow-[0_0_20px_rgba(158,255,26,0.3)] transition-transform hover:scale-[1.01] active:scale-[0.99]"
              >
                <span>Register Your Startup</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Centered Footer */}
        <footer className="mt-3 flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-[#f0d48a]/18 bg-[#070a12]/90 px-4 py-2 text-center">
          <img
            src="/mas-logo.png"
            alt="Million At Stake"
            className="h-5 w-auto object-contain"
          />
          <span className="text-xs text-[#e4d5b7]/75">
            © Global Entrepreneurship Summit 2027 · Entrepreneurship Cell, IIT Kharagpur
          </span>
        </footer>
      </div>
    </div>
  );
}
