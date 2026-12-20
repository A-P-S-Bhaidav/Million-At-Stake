import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useViewportTier } from './hooks/useViewportTier.ts';
import Mas3DScene, { type Mas3DSceneHandle } from './components/Mas3DScene.tsx';
import GlassShatterTransition from './components/GlassShatterTransition.tsx';
import PageRoadHomePage from './components/PageRoadHomePage.tsx';
import AdminPortal from './components/admin/AdminPortal.tsx';
import SeoCrawlableContent from './components/SeoCrawlableContent.tsx';
import { syncSeoHead } from './lib/seoHead.ts';

import './styles/pageRoad.css';

interface ShatterPayload {
  snapshotCanvas: HTMLCanvasElement;
  impactPoint: { x: number; y: number };
}

function isPathnameAdmin(): boolean {
  if (typeof window === 'undefined') return false;
  const clean = window.location.pathname.replace(/\/+$/, '');
  return clean === '/admin';
}

function isDirectHomeRequested(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('view') === 'home';
}

export default function App() {
  const metrics = useViewportTier();

  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(isPathnameAdmin);

  // Sync canonical URL, OG image URLs, title, and robots directives (/admin -> noindex)
  useEffect(() => {
    syncSeoHead(isAdminRoute);
  }, [isAdminRoute]);

  // Bust browser favicon cache across HMR without dropping static SEO tags
  useEffect(() => {
    const existingIcons = document.querySelectorAll(
      'link[rel="icon"], link[rel="shortcut icon"]'
    );
    existingIcons.forEach((el) => el.parentNode?.removeChild(el));

    const pngIcon = document.createElement('link');
    pngIcon.rel = 'icon';
    pngIcon.type = 'image/png';
    pngIcon.href = `/mas-logo-favicon.png?v=4`;
    document.head.appendChild(pngIcon);

    const shortcutIcon = document.createElement('link');
    shortcutIcon.rel = 'shortcut icon';
    shortcutIcon.href = `/favicon.ico?v=4`;
    document.head.appendChild(shortcutIcon);
  }, []);

  // Phases: 'landing' -> 'shattering' -> 'home'
  const [phase, setPhase] = useState<'landing' | 'shattering' | 'home'>(() =>
    isDirectHomeRequested() ? 'home' : 'landing'
  );
  const [landingStabilized, setLandingStabilized] = useState(false);
  const [shatterPayload, setShatterPayload] = useState<ShatterPayload | null>(null);

  const landingSceneRef = useRef<Mas3DSceneHandle | null>(null);

  useEffect(() => {
    const onPopState = () => {
      setIsAdminRoute(isPathnameAdmin());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const closeAdminPortal = useCallback(() => {
    window.history.pushState({}, '', '/');
    setIsAdminRoute(false);
    setPhase('home');
  }, []);

  const handleLandingStabilized = useCallback(() => {
    setLandingStabilized(true);
  }, []);

  const handleLandingClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement> | { clientX: number; clientY: number }) => {
      if (!landingStabilized || phase !== 'landing') return;

      const snap = landingSceneRef.current?.captureCompositeSnapshot();
      if (!snap) {
        setPhase('home');
        return;
      }

      const impactX = e?.clientX ?? metrics.width * 0.5;
      const impactY = e?.clientY ?? metrics.height * 0.5;

      setShatterPayload({
        snapshotCanvas: snap,
        impactPoint: { x: impactX, y: impactY },
      });
      setPhase('shattering');
    },
    [landingStabilized, phase, metrics.width, metrics.height]
  );

  const handleShatterComplete = useCallback(() => {
    setShatterPayload(null);
    setPhase('home');
  }, []);

  if (isAdminRoute) {
    return <AdminPortal onBackToSite={closeAdminPortal} />;
  }

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-[#05060a]">
      {/* Mount Home Page ONLY once Landing unmounts into Shatter -> strictly ONE active 3D WebGL scene at all times (zero lag during Highlight animation!) */}
      {(phase === 'shattering' || phase === 'home') && (
        <PageRoadHomePage
          metrics={metrics}
          isRevealed={phase === 'home'}
        />
      )}

      {/* Step 1: Full 3D WebGL Multi-Step Landing Experience + Semantic Crawlable Indexable Document */}
      {phase === 'landing' && (
        <>
          <SeoCrawlableContent />
          <div className="fixed inset-0 z-40">
            <Mas3DScene
              ref={landingSceneRef}
              mode="landing"
              metrics={metrics}
              active={true}
              onStabilized={handleLandingStabilized}
              onSceneClick={handleLandingClick}
            />
          </div>
        </>
      )}

      {/* Step 2: Interactive Radial Spiderweb Glass Shatter Transition */}
      {phase === 'shattering' && shatterPayload && (
        <GlassShatterTransition
          snapshotCanvas={shatterPayload.snapshotCanvas}
          impactPoint={shatterPayload.impactPoint}
          width={metrics.width}
          height={metrics.height}
          isMobile={metrics.tier === 'mobile'}
          onComplete={handleShatterComplete}
        />
      )}
    </main>
  );
}
