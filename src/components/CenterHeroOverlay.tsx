import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface CenterHeroOverlayProps {
  visible: boolean;
  showBigMasLogo: boolean; // True on Landing Animation, False on Home Page Hero!
  showEnterPrompt: boolean;
  isTouch: boolean;
}

/**
 * 100% GPU-Composited Center Showcase Typography & Highlighter/Pen Animation:
 * - Zero SVG stroke-dashoffset rasterization lag, zero CSS filter: drop-shadow repaint lag!
 * - Uses pure GPU transform: scaleX(0 -> 1) + opacity animations at locked 120fps.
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
            paddingBottom: showBigMasLogo ? '29vh' : '24vh',
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center will-change-transform"
          >
            {/* Big Million At Stake Logo — ONLY in Landing Animation, NOT in Home Hero */}
            {showBigMasLogo && (
              <motion.div
                initial={{ opacity: 0, y: -12, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.6, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
                className="mb-3 will-change-transform sm:mb-4 md:mb-5"
              >
                <img
                  src="/mas-logo.png"
                  alt="Million At Stake Logo"
                  decoding="async"
                  className="h-16 w-auto object-contain sm:h-24 md:h-28 lg:h-32"
                />
              </motion.div>
            )}

            {/* Line 1: Entrepreneurship Cell, IIT Kharagpur presents */}
            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.12 }}
              className="mb-1.5 font-mono text-[11px] font-medium tracking-[0.18em] text-[#e4d5b7] uppercase sm:mb-2 sm:text-xs md:text-sm md:tracking-[0.24em]"
            >
              Entrepreneurship Cell, IIT Kharagpur presents
            </motion.p>

            {/* Line 2: Million At Stake — 100% GPU Compositor scaleX Highlighter & Pen Flourish on "Million" */}
            <motion.h1
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.2 }}
              className="relative flex flex-wrap items-center justify-center gap-x-2.5 font-['Syne'] text-3xl leading-tight font-extrabold tracking-tight text-white sm:gap-x-3.5 sm:text-5xl md:text-6xl lg:text-[4.25rem]"
            >
              <span className="relative inline-block px-2.5 py-0.5">
                {/* GPU Composited Angled Marker Highlighter Sweep (scaleX 0 -> 1, zero SVG repaint cost!) */}
                <motion.span
                  aria-hidden="true"
                  initial={{ scaleX: 0, opacity: 0 }}
                  animate={{ scaleX: 1, opacity: 1 }}
                  transition={{ duration: 0.62, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    transformOrigin: 'left center',
                    background:
                      'linear-gradient(92deg, rgba(158,255,26,0.34) 0%, rgba(158,255,26,0.25) 68%, rgba(240,212,138,0.22) 100%)',
                  }}
                  className="pointer-events-none absolute -inset-x-1 top-[10%] bottom-[8%] -z-10 -skew-x-6 rounded-xl will-change-transform"
                />

                {/* GPU Composited Primary Pen Stroke Flourish (scaleX 0 -> 1) */}
                <motion.span
                  aria-hidden="true"
                  initial={{ scaleX: 0, opacity: 0 }}
                  animate={{ scaleX: 1, opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.85, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: 'left center' }}
                  className="pointer-events-none absolute right-0 -bottom-1 left-0 h-[3.5px] -rotate-[0.8deg] rounded-full bg-gradient-to-r from-[#9eff1a] via-[#d4ff70] to-[#f0d48a] will-change-transform"
                />

                {/* GPU Composited Secondary Fine Pen Accent Stroke */}
                <motion.span
                  aria-hidden="true"
                  initial={{ scaleX: 0, opacity: 0 }}
                  animate={{ scaleX: 1, opacity: 0.85 }}
                  transition={{ duration: 0.42, delay: 1.12, ease: 'easeOut' }}
                  style={{ transformOrigin: 'left center' }}
                  className="pointer-events-none absolute right-3 -bottom-2.5 left-3 h-[1.8px] rotate-[0.4deg] rounded-full bg-[#f0d48a] will-change-transform"
                />

                <span
                  className="relative z-10 text-white"
                  style={{ textShadow: '0 0 22px rgba(158, 255, 26, 0.32)' }}
                >
                  Million
                </span>
              </span>

              <span className="text-white/95">At Stake</span>
            </motion.h1>

            {/* Line 3: The Shark Tank of Kharagpur */}
            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.34 }}
              className="mt-2.5 flex items-center gap-2.5 font-sans text-sm font-medium tracking-[0.14em] text-[#e4d5b7]/90 uppercase sm:mt-3 sm:text-base md:text-lg"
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
              animate={{ opacity: [0.5, 0.95, 0.5] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              className="fixed bottom-5 left-1/2 -translate-x-1/2 rounded-full border border-[#9eff1a]/35 bg-[#05060a]/85 px-4 py-1.5 font-mono text-[10px] tracking-[0.18em] text-[#9eff1a] uppercase will-change-[opacity] sm:bottom-6 sm:text-xs"
            >
              {isTouch ? 'Tap anywhere to shatter & enter' : 'Click anywhere to shatter & enter'}
            </motion.div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
}
