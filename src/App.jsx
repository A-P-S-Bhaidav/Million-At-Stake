import React, { useState, useRef, useCallback } from 'react';
import { useViewportTier } from './hooks/useViewportTier.js';
import MasDynamicScene from './components/MasDynamicScene.jsx';
import GlassShatterTransition from './components/GlassShatterTransition.jsx';
import PageRoadHomePage from './components/PageRoadHomePage.jsx';

import './styles/landing.css';
import './styles/home.css';
import './styles/pageRoad.css';

export default function App() {
  const metrics = useViewportTier();

  // Phases: 'landing' -> 'shattering' -> 'home'
  const [phase, setPhase] = useState('landing');
  const [landingStabilized, setLandingStabilized] = useState(false);
  const [shatterPayload, setShatterPayload] = useState(null);

  const landingSceneRef = useRef(null);

  const handleLandingStabilized = useCallback(() => {
    setLandingStabilized(true);
  }, []);

  const handleLandingClick = useCallback(
    (e) => {
      // Only allow breaking into the Home Page AFTER the landing page stabilizes!
      if (!landingStabilized || phase !== 'landing') return;

      const sourceCanvas = landingSceneRef.current?.getCanvas?.();
      if (!sourceCanvas) {
        setPhase('home');
        return;
      }

      // Snapshot exact live landing frame before shattering like glass
      const snap = document.createElement('canvas');
      snap.width = sourceCanvas.width;
      snap.height = sourceCanvas.height;
      const sctx = snap.getContext('2d');
      sctx.drawImage(sourceCanvas, 0, 0);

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

  return (
    <main className="mas-app-shell">
      {/* Home Page sits live directly behind the Landing glass so it is revealed immediately as shards fall! */}
      {(phase === 'shattering' || phase === 'home' || landingStabilized) && (
        <PageRoadHomePage
          metrics={metrics}
          isRevealed={phase === 'home'}
        />
      )}

      {/* Step 1: Multi-step Landing Page */}
      {phase === 'landing' && (
        <div
          className={`mas-landing-wrapper ${
            landingStabilized ? 'is-clickable' : ''
          }`}
        >
          <MasDynamicScene
            ref={landingSceneRef}
            mode="landing"
            metrics={metrics}
            active={true}
            onStabilized={handleLandingStabilized}
            onSceneClick={handleLandingClick}
          />
        </div>
      )}

      {/* Step 2: Glass Shatter Effect breaking and falling off to reveal Home Page */}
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
