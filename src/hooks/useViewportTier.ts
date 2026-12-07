import { useState, useEffect } from 'react';

export type DeviceTier = 'mobile' | 'tablet' | 'laptop' | 'desktop';

export interface ViewportMetrics {
  width: number;
  height: number;
  aspect: number;
  tier: DeviceTier;
  isPortrait: boolean;
  isTouch: boolean;
  reducedMotion: boolean;
  particleCount: number;
  sharkParticleCount: number;
  moneyParticleCount: number;
  waterYWorld: number;
  masYWorld: number;
  masScaleWorld: number;
  masDepthWorld: number;
  medallionRadiusWorld: number;
  sharkScaleWorld: number;
}

export function computeViewportMetrics(width: number, height: number): ViewportMetrics {
  const safeW = Math.max(320, width);
  const safeH = Math.max(420, height);
  const aspect = safeW / safeH;
  const isPortrait = safeH > safeW;

  let tier: DeviceTier = 'desktop';
  if (safeW < 640) {
    tier = 'mobile';
  } else if (safeW < 1024) {
    tier = 'tablet';
  } else if (safeW < 1440) {
    tier = 'laptop';
  }

  const isTouch =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);

  const reducedMotion =
    typeof window !== 'undefined' &&
    !!window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // World space uses vertical FOV = 42 deg at camera Z = 16 => visible world height at Z=0 is ~12.22 units
  const worldH = 12.22;
  const worldW = worldH * aspect;

  if (tier === 'mobile') {
    return {
      width: safeW,
      height: safeH,
      aspect,
      tier,
      isPortrait,
      isTouch,
      reducedMotion,
      particleCount: 1250,
      sharkParticleCount: 680,
      moneyParticleCount: 180,
      waterYWorld: -4.05,
      masYWorld: -2.45,
      masScaleWorld: Math.min(worldW * 0.88, 6.2),
      masDepthWorld: 0.52,
      medallionRadiusWorld: Math.min(worldW * 0.28, 1.65),
      sharkScaleWorld: Math.min(worldW * 0.54, 3.3),
    };
  }

  if (tier === 'tablet') {
    return {
      width: safeW,
      height: safeH,
      aspect,
      tier,
      isPortrait,
      isTouch,
      reducedMotion,
      particleCount: 1750,
      sharkParticleCount: 860,
      moneyParticleCount: 220,
      waterYWorld: -4.0,
      masYWorld: -2.42,
      masScaleWorld: Math.min(worldW * 0.78, 9.8),
      masDepthWorld: 0.68,
      medallionRadiusWorld: 2.05,
      sharkScaleWorld: Math.min(worldW * 0.36, 4.3),
    };
  }

  if (tier === 'laptop') {
    return {
      width: safeW,
      height: safeH,
      aspect,
      tier,
      isPortrait,
      isTouch,
      reducedMotion,
      particleCount: 2200,
      sharkParticleCount: 1020,
      moneyParticleCount: 260,
      waterYWorld: -4.05,
      masYWorld: -2.52,
      masScaleWorld: Math.min(worldW * 0.58, 10.6),
      masDepthWorld: 0.78,
      medallionRadiusWorld: 2.2,
      sharkScaleWorld: 4.7,
    };
  }

  return {
    width: safeW,
    height: safeH,
    aspect,
    tier,
    isPortrait,
    isTouch,
    reducedMotion,
    particleCount: 2550,
    sharkParticleCount: 1150,
    moneyParticleCount: 290,
    waterYWorld: -4.05,
    masYWorld: -2.52,
    masScaleWorld: Math.min(worldW * 0.56, 11.4),
    masDepthWorld: 0.88,
    medallionRadiusWorld: 2.35,
    sharkScaleWorld: 5.0,
  };
}

export function useViewportTier(): ViewportMetrics {
  const [metrics, setMetrics] = useState<ViewportMetrics>(() =>
    computeViewportMetrics(
      typeof window !== 'undefined' ? window.innerWidth : 1440,
      typeof window !== 'undefined' ? window.innerHeight : 900
    )
  );

  useEffect(() => {
    let rafId: number | null = null;
    const onResize = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        setMetrics(computeViewportMetrics(window.innerWidth, window.innerHeight));
      });
    };
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize, { passive: true });
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  return metrics;
}
