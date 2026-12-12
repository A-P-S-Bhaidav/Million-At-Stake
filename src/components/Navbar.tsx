import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Sparkles } from 'lucide-react';

export interface NavSectionItem {
  index: number;
  id: string;
  number: string;
  label: string;
  title: string;
}

interface NavbarProps {
  navItems: NavSectionItem[]; // Excludes Hero
  activeIndex: number;
  onSelectSection: (index: number) => void;
}

export default function Navbar({
  navItems,
  activeIndex,
  onSelectSection,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const navBarRef = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = navBarRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const activeItem = navItems.find((item) => item.index === activeIndex);

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-2.5 pt-2 sm:px-3.5 lg:px-4">
        <div
          ref={navBarRef}
          onMouseMove={handleMouseMove}
          className="group pointer-events-auto relative mx-auto flex w-full max-w-[1800px] items-center justify-between overflow-hidden rounded-2xl border border-[#f0d48a]/20 bg-[#070a12]/85 px-3.5 py-2 shadow-[0_12px_40px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl transition-colors duration-300 hover:border-[#9eff1a]/35 sm:px-4"
        >
          {/* Radial Cursor Spotlight Glow */}
          <div
            className="pointer-events-none absolute -inset-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            style={{
              background:
                'radial-gradient(280px circle at var(--mx, 50%) var(--my, 50%), rgba(158, 255, 26, 0.12), rgba(240, 212, 138, 0.05) 45%, transparent 75%)',
            }}
            aria-hidden="true"
          />

          {/* Top metallic energy hairline */}
          <div
            className="pointer-events-none absolute inset-x-8 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#f0d48a]/45 to-transparent"
            aria-hidden="true"
          />

          {/* Left Brand: Million At Stake Logo (returns to Hero) */}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onSelectSection(0);
            }}
            className="relative z-10 flex cursor-pointer items-center gap-2 rounded-xl px-1 py-0.5 transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
            title="Million At Stake"
          >
            <img
              src="/mas-logo.png"
              alt="Million At Stake"
              className="h-7 w-auto object-contain drop-shadow-[0_0_14px_rgba(158,255,26,0.28)] sm:h-8"
            />
          </button>

          {/* Desktop / Laptop Centered Inline Liquid-Pill Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="relative z-10 hidden items-center gap-1 rounded-full border border-white/[0.07] bg-[#05060a]/65 p-1 lg:flex"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            {navItems.map((item) => {
              const isActive = activeIndex === item.index;
              const isHovered = hoveredIdx === item.index;
              const isRegister = item.id === 'register';

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.index)}
                  onMouseEnter={() => setHoveredIdx(item.index)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative cursor-pointer rounded-full px-3.5 py-1.5 font-sans text-[13px] font-medium tracking-wide whitespace-nowrap transition-colors duration-200 xl:px-4 ${
                    isActive
                      ? 'font-semibold text-[#05060a]'
                      : isRegister
                      ? 'text-[#9eff1a] hover:text-white'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="mas-navbar-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-white via-[#f7f3e8] to-[#d9ff9e] shadow-[0_0_20px_rgba(158,255,26,0.4)]"
                    />
                  )}

                  {!isActive && isHovered && (
                    <motion.span
                      layoutId="mas-navbar-hover-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                      className="absolute inset-0 -z-20 rounded-full border border-[#f0d48a]/25 bg-white/[0.06]"
                    />
                  )}

                  <span className="relative z-10 flex items-center gap-1.5">
                    {isRegister && !isActive && (
                      <Sparkles className="h-3 w-3 text-[#9eff1a]" aria-hidden="true" />
                    )}
                    <span>{item.label}</span>
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Right Quick CTA on Desktop / Mobile Drawer Trigger */}
          <div className="relative z-10 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectSection(3)}
              className="hidden cursor-pointer items-center gap-1.5 rounded-full border border-[#9eff1a]/60 bg-[#9eff1a]/15 px-3.5 py-1.5 font-sans text-xs font-semibold text-[#9eff1a] transition-all duration-200 hover:bg-[#9eff1a] hover:text-[#05060a] lg:flex"
            >
              <span>Apply Now</span>
            </button>

            {activeItem && (
              <div className="flex items-center gap-1.5 rounded-full border border-[#f0d48a]/20 bg-[#05060a]/70 px-2.5 py-1 font-sans text-[11px] font-medium text-[#e4d5b7] lg:hidden">
                <span className="h-1.5 w-1.5 rounded-full bg-[#9eff1a]" />
                <span>{activeItem.label}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mas-mobile-drawer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#f0d48a]/25 bg-[#0b0f19]/90 text-white transition-colors hover:border-[#9eff1a] lg:hidden"
            >
              {mobileOpen ? (
                <X className="h-4 w-4 text-[#9eff1a]" />
              ) : (
                <Menu className="h-4 w-4 text-[#e4d5b7]" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Tablet Frosted-Glass Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-30 bg-black/65 backdrop-blur-sm lg:hidden"
            />

            <motion.nav
              id="mas-mobile-drawer"
              aria-label="Mobile Navigation"
              initial={{ opacity: 0, y: -16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              className="fixed inset-x-2.5 top-15 z-40 overflow-hidden rounded-2xl border border-[#f0d48a]/25 bg-[#080b13]/95 p-3 shadow-[0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-2xl sm:inset-x-4 lg:hidden"
            >
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {navItems.map((item, idx) => {
                  const isActive = activeIndex === item.index;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.04 }}
                      onClick={() => {
                        setMobileOpen(false);
                        onSelectSection(item.index);
                      }}
                      className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-all ${
                        isActive
                          ? 'border-[#9eff1a] bg-gradient-to-r from-[#9eff1a]/20 to-[#f0d48a]/10 text-white shadow-[0_0_18px_rgba(158,255,26,0.18)]'
                          : 'border-white/[0.06] bg-white/[0.02] text-white/80 hover:border-[#f0d48a]/30 hover:text-white'
                      }`}
                    >
                      <span className="font-sans text-sm font-medium">
                        {item.label}
                      </span>
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isActive ? 'bg-[#9eff1a] shadow-[0_0_8px_#9eff1a]' : 'bg-white/15'
                        }`}
                      />
                    </motion.button>
                  );
                })}
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
