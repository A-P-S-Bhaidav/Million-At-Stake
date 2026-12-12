import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Pause, Play, Sparkles, Shield } from 'lucide-react';

export interface NavSectionItem {
  index: number;
  id: string;
  number: string;
  label: string;
  title: string;
}

interface NavbarProps {
  navItems: NavSectionItem[]; // Excludes Hero!
  activeIndex: number;
  ambientPaused: boolean;
  onSelectSection: (index: number) => void;
  onToggleMotion: () => void;
  onOpenAdmin?: () => void;
}

/**
 * Redesigned Executive Obsidian-Glass Navbar (Desktop & Mobile):
 * - Features the Million At Stake logo on the left (replaces E-Cell logo; clicking returns to Hero)
 * - Removes "Hero" from the nav links
 * - Includes "Gallery" right after "Register" and removes "Past Funds"
 * - Liquid Framer Motion sliding indicator pill + cursor spotlight tracking + animated mobile glass drawer
 */
export default function Navbar({
  navItems,
  activeIndex,
  ambientPaused,
  onSelectSection,
  onToggleMotion,
  onOpenAdmin,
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
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-3 pt-2.5 sm:px-5 sm:pt-3.5 lg:px-7">
        <div
          ref={navBarRef}
          onMouseMove={handleMouseMove}
          className="group pointer-events-auto relative flex w-full items-center justify-between overflow-hidden rounded-2xl border border-[#f0d48a]/20 bg-[#070a12]/80 px-3.5 py-2 shadow-[0_12px_40px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl transition-colors duration-300 hover:border-[#9eff1a]/35 sm:px-5 sm:py-2.5"
        >
          {/* Radial Cursor Spotlight Glow following mouse across Navbar */}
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

          {/* Left Brand: Million At Stake Logo (Replaces E-Cell logo; returns to Hero section 0) */}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onSelectSection(0);
            }}
            className="relative z-10 flex cursor-pointer items-center gap-2.5 rounded-xl px-1.5 py-1 transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
            title="Million At Stake — Return to Arena"
          >
            <img
              src="/mas-logo.png"
              alt="Million At Stake"
              className="h-7 w-auto object-contain drop-shadow-[0_0_14px_rgba(158,255,26,0.28)] sm:h-8 lg:h-9"
            />
            {activeIndex === 0 && (
              <span className="hidden h-1.5 w-1.5 rounded-full bg-[#9eff1a] shadow-[0_0_8px_#9eff1a] sm:inline-block" />
            )}
          </button>

          {/* Desktop / Laptop Inline Liquid-Pill Navigation (Hero excluded!) */}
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
                  {/* Active Liquid Pill (Framer Motion layoutId) */}
                  {isActive && (
                    <motion.span
                      layoutId="mas-navbar-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-white via-[#f7f3e8] to-[#d9ff9e] shadow-[0_0_20px_rgba(158,255,26,0.4)]"
                    />
                  )}

                  {/* Subtle Magnetic Hover Ghost Pill */}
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

          {/* Right Action Controls (Desktop Motion Control + Mobile Active Badge & Drawer Toggle) */}
          <div className="relative z-10 flex items-center gap-2">
            {/* Compact current section indicator on Mobile/Tablet */}
            <div className="flex items-center gap-1.5 rounded-full border border-[#f0d48a]/20 bg-[#05060a]/70 px-2.5 py-1 font-mono text-[10px] tracking-wider text-[#e4d5b7] uppercase lg:hidden">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#9eff1a]" />
              <span>{activeItem ? activeItem.label : 'Arena'}</span>
            </div>

            <button
              type="button"
              onClick={onToggleMotion}
              className="hidden cursor-pointer items-center gap-1.5 rounded-full border border-[#f0d48a]/25 bg-[#0b0f19]/80 px-3 py-1.5 font-mono text-[11px] tracking-wider text-[#e4d5b7] uppercase transition-all duration-200 hover:border-[#9eff1a]/60 hover:text-white sm:flex"
              title={ambientPaused ? 'Resume ambient animations' : 'Pause ambient animations'}
            >
              {ambientPaused ? (
                <>
                  <Play className="h-3 w-3 text-[#9eff1a]" aria-hidden="true" />
                  <span>Play</span>
                </>
              ) : (
                <>
                  <Pause className="h-3 w-3 text-[#f0d48a]" aria-hidden="true" />
                  <span>Motion</span>
                </>
              )}
            </button>

            {onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="hidden cursor-pointer items-center gap-1.5 rounded-full border border-[#f0d48a]/25 bg-[#0b0f19]/80 px-3 py-1.5 font-mono text-[11px] tracking-wider text-[#f0d48a] uppercase transition-all duration-200 hover:border-[#9eff1a]/60 hover:text-[#9eff1a] sm:flex"
                title="Open Secured Admin Portal"
              >
                <Shield className="h-3 w-3" aria-hidden="true" />
                <span>Admin</span>
              </button>
            )}

            {/* Mobile / Tablet Glass Menu Trigger */}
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

      {/* Mobile & Tablet Staggered Frosted-Glass Navigation Drawer */}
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
              className="fixed inset-x-3 top-16 z-40 overflow-hidden rounded-2xl border border-[#f0d48a]/25 bg-[#080b13]/95 p-3 shadow-[0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-2xl sm:inset-x-5 sm:top-20 lg:hidden"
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
                      <span className="flex items-center gap-3">
                        <span className="font-mono text-xs text-[#f0d48a]">
                          {item.number}
                        </span>
                        <span className="font-sans text-sm font-medium">
                          {item.label}
                        </span>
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

              <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onSelectSection(0);
                  }}
                  className="cursor-pointer font-mono text-[11px] tracking-wider text-[#e4d5b7] uppercase hover:text-[#9eff1a]"
                >
                  ← Return to MAS Arena
                </button>
                <div className="flex items-center gap-1.5">
                  {onOpenAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onOpenAdmin();
                      }}
                      className="flex cursor-pointer items-center gap-1 rounded-full border border-[#f0d48a]/30 px-2.5 py-1 font-mono text-[10px] tracking-wider text-[#f0d48a] uppercase"
                    >
                      <Shield className="h-3 w-3" />
                      <span>Admin</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onToggleMotion}
                    className="flex cursor-pointer items-center gap-1.5 rounded-full border border-[#f0d48a]/25 px-3 py-1 font-mono text-[10px] tracking-wider text-[#e4d5b7] uppercase"
                  >
                    {ambientPaused ? 'Play Motion' : 'Pause Motion'}
                  </button>
                </div>
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
