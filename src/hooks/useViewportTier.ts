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
      waterYWorld: -3.55,
      masYWorld: -2.05,
      masScaleWorld: Math.min(worldW * 0.86, 6.2),
      masDepthWorld: 0.52,
      medallionRadiusWorld: Math.min(worldW * 0.28, 1.65),
      sharkScaleWorld: Math.min(worldW * 0.56, 3.4),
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
      waterYWorld: -3.5,
      masYWorld: -1.9,
      masScaleWorld: Math.min(worldW * 0.76, 9.6),
      masDepthWorld: 0.68,
      medallionRadiusWorld: 2.05,
      sharkScaleWorld: Math.min(worldW * 0.38, 4.4),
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
      waterYWorld: -3.45,
      masYWorld: -1.82,
      masScaleWorld: Math.min(worldW * 0.72, 12.6),
      masDepthWorld: 0.82,
      medallionRadiusWorld: 2.25,
      sharkScaleWorld: 5.1,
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
    waterYWorld: -3.45,
    masYWorld: -1.78,
    masScaleWorld: Math.min(worldW * 0.7, 14.4),
    masDepthWorld: 0.92,
    medallionRadiusWorld: 2.4,
    sharkScaleWorld: 5.5,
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
