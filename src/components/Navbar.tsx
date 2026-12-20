import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface NavSectionItem {
  index: number;
  id: string;
  number: string;
  label: string;
  title: string;
}

interface NavbarProps {
  navItems: NavSectionItem[];
  activeIndex: number;
  onSelectSection: (index: number) => void;
}

export default function Navbar({
  navItems,
  activeIndex,
  onSelectSection,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const activeItem = navItems.find((item) => item.index === activeIndex);

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-3 pt-2.5 sm:px-5 lg:px-6">
        <div className="pointer-events-auto flex h-13 w-full items-center justify-between rounded-xl border border-white/[0.08] bg-[#08090d]/90 px-3.5 backdrop-blur-xl sm:px-4">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onSelectSection(0);
            }}
            className="flex cursor-pointer items-center py-1 transition-opacity hover:opacity-85"
            title="Million At Stake"
          >
            <img
              src="/mas-logo.png"
              alt="Million At Stake — Entrepreneurship Cell, IIT Kharagpur"
              width={180}
              height={32}
              className="h-7 w-auto object-contain sm:h-7.5"
            />
          </button>

          {/* Desktop Center Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-0.5 lg:flex"
          >
            {navItems.map((item) => {
              const isActive = activeIndex === item.index;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.index)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative cursor-pointer rounded-lg px-3.5 py-1.5 text-[13px] tracking-[-0.01em] whitespace-nowrap transition-colors duration-150 ${
                    isActive
                      ? 'font-medium text-[#05060a]'
                      : 'font-normal text-zinc-400 hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="mas-pro-nav-indicator"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                      className="absolute inset-0 -z-10 rounded-lg bg-white"
                    />
                  )}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Action & Mobile Menu Trigger */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSelectSection(3)}
              className="hidden cursor-pointer rounded-lg bg-[#9eff1a] px-3.5 py-1.5 text-xs font-semibold tracking-[-0.01em] text-[#05060a] transition-colors hover:bg-[#b5ff4d] lg:inline-flex"
            >
              Apply Now
            </button>

            {activeItem && (
              <span className="text-xs font-medium text-zinc-400 lg:hidden">
                {activeItem.label}
              </span>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="mas-mobile-drawer"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              className="flex h-8 w-8 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] text-white transition-colors hover:border-white/25 lg:hidden"
            >
              <span
                className={`block h-[1.5px] w-4 bg-current transition-transform duration-200 ${
                  mobileOpen ? 'translate-y-[3.5px] rotate-45' : ''
                }`}
              />
              <span
                className={`block h-[1.5px] w-4 bg-current transition-transform duration-200 ${
                  mobileOpen ? '-translate-y-[3.5px] -rotate-45' : ''
                }`}
              />
            </button>
          </div>
        </div>
      </header>

      {/* Clean Mobile Sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-30 bg-black/70 backdrop-blur-xs lg:hidden"
            />

            <motion.nav
              id="mas-mobile-drawer"
              aria-label="Mobile Navigation"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-x-3 top-17 z-40 overflow-hidden rounded-xl border border-white/10 bg-[#0a0c10] p-2 shadow-2xl sm:inset-x-5 lg:hidden"
            >
              <div className="flex flex-col divide-y divide-white/[0.06]">
                {navItems.map((item) => {
                  const isActive = activeIndex === item.index;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onSelectSection(item.index);
                      }}
                      className={`flex cursor-pointer items-center justify-between px-3.5 py-3 text-left text-sm transition-colors ${
                        isActive
                          ? 'font-medium text-white'
                          : 'font-normal text-zinc-400 hover:text-white'
                      }`}
                    >
                      <span>{item.label}</span>
                      {isActive && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#9eff1a]" />
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="border-t border-white/[0.08] p-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onSelectSection(3);
                  }}
                  className="w-full cursor-pointer rounded-lg bg-[#9eff1a] py-2.5 text-center text-xs font-semibold text-[#05060a]"
                >
                  Apply for Million At Stake
                </button>
              </div>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
