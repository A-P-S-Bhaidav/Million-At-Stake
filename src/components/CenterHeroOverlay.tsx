import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface CenterHeroOverlayProps {
  visible: boolean;
  showBigMasLogo: boolean; // True on Landing Animation, False on Home Page Hero!
  showEnterPrompt: boolean;
  isTouch: boolean;
}

/**
 * Renders the exact center typography stack:
 * - [Big Million At Stake Logo] (ONLY in Landing Animation section, NOT in Home Hero)
 * - Entrepreneurship Cell, IIT Kharagpur presents
 * - Million At Stake (with animated hand-drawn highlighter + pen stroke on "Million")
 * - The Shark Tank of Kharagpur
 */
export default function CenterHeroOverlay({
  visible,
  showBigMasLogo,
  showEnterPrompt,
  isTouch,
}: CenterHeroOverlayProps) {
  return (
    <AnimatePresence>
      {visible && (
        <div
          className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center px-4 text-center"
          style={{
            // Slight upward balance so exact middle screen text sits cleanly above the big 3D MAS monument
            paddingBottom: showBigMasLogo ? '10vh' : '12vh',
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center"
          >
            {/* Big Million At Stake Logo — ONLY in Landing Animation, NOT in Home Hero */}
            {showBigMasLogo && (
              <motion.div
                initial={{ opacity: 0, y: -14, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.8, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
                className="mb-3 sm:mb-4 md:mb-5"
              >
                <img
                  src="/mas-logo.png"
                  alt="Million At Stake Logo"
                  className="h-16 w-auto object-contain drop-shadow-[0_10px_28px_rgba(158,255,26,0.25)] sm:h-24 md:h-28 lg:h-32"
                />
              </motion.div>
            )}

            {/* Line 1: Entrepreneurship Cell, IIT Kharagpur presents */}
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.16 }}
              className="mb-1.5 font-mono text-[11px] font-medium tracking-[0.18em] text-[#e4d5b7] uppercase sm:mb-2 sm:text-xs md:text-sm md:tracking-[0.24em]"
            >
              Entrepreneurship Cell, IIT Kharagpur presents
            </motion.p>

            {/* Line 2: Million At Stake with animated Highlighter / Pen showcase on "Million" */}
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.28 }}
              className="relative flex flex-wrap items-center justify-center gap-x-2.5 font-['Syne'] text-3xl leading-tight font-extrabold tracking-tight text-white sm:gap-x-3.5 sm:text-5xl md:text-6xl lg:text-[4.25rem]"
            >
              <span className="relative inline-block px-2 py-0.5">
                {/* Animated Highlighter Marker Swatch behind "Million" */}
                <svg
                  className="pointer-events-none absolute -inset-x-1.5 -inset-y-1 -z-10 h-[calc(100%+8px)] w-[calc(100%+12px)] overflow-visible"
                  viewBox="0 0 260 76"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="mas-highlighter-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#9eff1a" stopOpacity="0.34" />
                      <stop offset="65%" stopColor="#9eff1a" stopOpacity="0.26" />
                      <stop offset="100%" stopColor="#f0d48a" stopOpacity="0.22" />
                    </linearGradient>
                    <linearGradient id="mas-pen-stroke-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#9eff1a" />
                      <stop offset="70%" stopColor="#d4ff70" />
                      <stop offset="100%" stopColor="#f0d48a" />
                    </linearGradient>
                  </defs>

                  {/* Broad angled marker brush pass */}
                  <motion.path
                    d="M 8 44 Q 130 35 252 41"
                    fill="none"
                    stroke="url(#mas-highlighter-grad)"
                    strokeWidth="44"
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 0.75, delay: 0.58, ease: [0.22, 1, 0.36, 1] }}
                  />

                  {/* Crisp dynamic pen circling / double-underline flourish */}
                  <motion.path
                    d="M 6 65 C 72 58, 185 57, 254 63"
                    fill="none"
                    stroke="url(#mas-pen-stroke-grad)"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: 0.62, delay: 1.05, ease: 'easeOut' }}
                  />
                  <motion.path
                    d="M 24 72 C 96 67, 178 67, 236 71"
                    fill="none"
                    stroke="#f0d48a"
                    strokeWidth="2"
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 0.85 }}
                    transition={{ duration: 0.48, delay: 1.38, ease: 'easeOut' }}
                  />
                </svg>

                <span className="relative z-10 text-white drop-shadow-[0_0_24px_rgba(158,255,26,0.35)]">
                  Million
                </span>
              </span>

              <span className="text-white/95">At Stake</span>
            </motion.h1>

            {/* Line 3: The Shark Tank of Kharagpur */}
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.45 }}
              className="mt-2 flex items-center gap-2.5 font-sans text-sm font-medium tracking-[0.14em] text-[#e4d5b7]/90 uppercase sm:mt-2.5 sm:text-base md:text-lg"
            >
              <span className="h-[1px] w-6 bg-gradient-to-r from-transparent to-[#9eff1a] sm:w-10" />
              <span>The Shark Tank of Kharagpur</span>
              <span className="h-[1px] w-6 bg-gradient-to-l from-transparent to-[#9eff1a] sm:w-10" />
            </motion.p>
          </motion.div>

          {/* Subtle Click-to-Shatter Enter Cue on Stabilized Landing Screen */}
          {showEnterPrompt && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0.45, 0.95, 0.45] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
              className="fixed bottom-5 left-1/2 -translate-x-1/2 rounded-full border border-[#9eff1a]/35 bg-[#05060a]/70 px-4 py-1.5 font-mono text-[10px] tracking-[0.18em] text-[#9eff1a] uppercase backdrop-blur-md sm:bottom-6 sm:text-xs"
            >
              {isTouch ? 'Tap anywhere to shatter & enter' : 'Click anywhere to shatter & enter'}
            </motion.div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
}
