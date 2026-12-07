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
      particleCount: 820,
      sharkExtraCount: 420,
      recurringSharkCount: 520,
      particleSizeMin: 4.8,
      particleSizeMax: 7.0,
      heroLogoRadius: Math.min(width * 0.15, 56),
      waterSurfaceRatio: 0.86,
      masCenterYRatio: 0.735,
      titleCenterYRatio: 0.5,
      masFontSize: Math.min(width * 0.21, Math.min(height * 0.105, 84)),
      masLetterGap: Math.min(width * 0.035, 14),
      hoverScatterRadius: 68,
      sharkScale: Math.min(width * 0.38, 150),
      sharkIntroApexRatio: 0.36,
      sharkOverMasApexRatio: 0.59,
    },
    tablet: {
      particleCount: 1220,
      sharkExtraCount: 540,
      recurringSharkCount: 680,
      particleSizeMin: 5.4,
      particleSizeMax: 8.0,
      heroLogoRadius: 74,
      waterSurfaceRatio: 0.855,
      masCenterYRatio: 0.725,
      titleCenterYRatio: 0.5,
      masFontSize: Math.min(width * 0.15, Math.min(height * 0.115, 122)),
      masLetterGap: 24,
      hoverScatterRadius: 94,
      sharkScale: Math.min(width * 0.28, 220),
      sharkIntroApexRatio: 0.35,
      sharkOverMasApexRatio: 0.585,
    },
    laptop: {
      particleCount: 1620,
      sharkExtraCount: 640,
      recurringSharkCount: 820,
      particleSizeMin: 5.8,
      particleSizeMax: 8.6,
      heroLogoRadius: 88,
      waterSurfaceRatio: 0.855,
      masCenterYRatio: 0.725,
      titleCenterYRatio: 0.5,
      masFontSize: Math.min(width * 0.125, Math.min(height * 0.12, 148)),
      masLetterGap: 32,
      hoverScatterRadius: 112,
      sharkScale: Math.min(width * 0.22, 260),
      sharkIntroApexRatio: 0.34,
      sharkOverMasApexRatio: 0.58,
    },
    desktop: {
      particleCount: 1900,
      sharkExtraCount: 740,
      recurringSharkCount: 920,
      particleSizeMin: 6.0,
      particleSizeMax: 9.2,
      heroLogoRadius: 98,
      waterSurfaceRatio: 0.85,
      masCenterYRatio: 0.72,
      titleCenterYRatio: 0.5,
      masFontSize: Math.min(width * 0.115, Math.min(height * 0.125, 168)),
      masLetterGap: 38,
      hoverScatterRadius: 126,
      sharkScale: Math.min(width * 0.2, 295),
      sharkIntroApexRatio: 0.34,
      sharkOverMasApexRatio: 0.575,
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
