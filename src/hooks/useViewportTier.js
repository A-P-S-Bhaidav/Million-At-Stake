import { useState, useEffect } from 'react';

export function computeViewportMetrics(width, height) {
  const isPortrait = height > width;
  let tier = 'desktop';
  if (width < 640) {
    tier = 'mobile';
  } else if (width < 1024) {
    tier = 'tablet';
  } else if (width < 1440) {
    tier = 'laptop';
  }

  const isTouch =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const configByTier = {
    mobile: {
      particleCount: 780,
      sharkExtraCount: 420,
      particleSizeMin: 4.8,
      particleSizeMax: 7.2,
      heroLogoRadius: Math.min(width * 0.16, 58),
      waterSurfaceRatio: 0.84,
      masCenterYRatio: 0.695,
      titleCenterYRatio: 0.44,
      masFontSize: Math.min(width * 0.23, 94),
      masLetterGap: Math.min(width * 0.04, 16),
      hoverScatterRadius: 68,
      sharkScale: Math.min(width * 0.42, 165),
      sharkArcPeakRatio: 0.49,
    },
    tablet: {
      particleCount: 1180,
      sharkExtraCount: 560,
      particleSizeMin: 5.4,
      particleSizeMax: 8.2,
      heroLogoRadius: 74,
      waterSurfaceRatio: 0.83,
      masCenterYRatio: 0.685,
      titleCenterYRatio: 0.455,
      masFontSize: Math.min(width * 0.17, 138),
      masLetterGap: 26,
      hoverScatterRadius: 92,
      sharkScale: Math.min(width * 0.31, 240),
      sharkArcPeakRatio: 0.47,
    },
    laptop: {
      particleCount: 1580,
      sharkExtraCount: 680,
      particleSizeMin: 5.8,
      particleSizeMax: 8.8,
      heroLogoRadius: 88,
      waterSurfaceRatio: 0.825,
      masCenterYRatio: 0.68,
      titleCenterYRatio: 0.46,
      masFontSize: Math.min(width * 0.135, 168),
      masLetterGap: 34,
      hoverScatterRadius: 110,
      sharkScale: 275,
      sharkArcPeakRatio: 0.46,
    },
    desktop: {
      particleCount: 1860,
      sharkExtraCount: 760,
      particleSizeMin: 6.2,
      particleSizeMax: 9.4,
      heroLogoRadius: 98,
      waterSurfaceRatio: 0.82,
      masCenterYRatio: 0.675,
      titleCenterYRatio: 0.46,
      masFontSize: Math.min(width * 0.125, 192),
      masLetterGap: 42,
      hoverScatterRadius: 124,
      sharkScale: 310,
      sharkArcPeakRatio: 0.45,
    },
  };

  return {
    width,
    height,
    tier,
    isPortrait,
    isTouch,
    reducedMotion,
    ...configByTier[tier],
  };
}

export function useViewportTier() {
  const [metrics, setMetrics] = useState(() =>
    computeViewportMetrics(
      typeof window !== 'undefined' ? window.innerWidth : 1280,
      typeof window !== 'undefined' ? window.innerHeight : 800
    )
  );

  useEffect(() => {
    let rafId = null;
    const handleResize = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setMetrics(computeViewportMetrics(window.innerWidth, window.innerHeight));
      });
    };

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleResize, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  return metrics;
}
