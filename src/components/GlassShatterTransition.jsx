import React, { useEffect, useRef } from 'react';

/**
 * Builds a watertight organic spiderweb glass shard mesh centered at (impactX, impactY)
 * covering 100% of [0..W, 0..H] with zero gaps.
 */
function buildGlassShards(W, H, impactX, impactY, isMobile) {
  const ix = Math.max(32, Math.min(W - 32, impactX));
  const iy = Math.max(32, Math.min(H - 32, impactY));

  const maxDist =
    Math.max(
      Math.hypot(ix, iy),
      Math.hypot(W - ix, iy),
      Math.hypot(ix, H - iy),
      Math.hypot(W - ix, H - iy)
    ) * 1.22;

  const numRays = isMobile ? 14 : 22;
  const ringRatios = isMobile
    ? [0, 0.045, 0.12, 0.25, 0.46, 0.74, 1.05]
    : [0, 0.035, 0.095, 0.19, 0.34, 0.54, 0.78, 1.05];

  // Base angles with irregular spacing so cracks look like real fractured glass
  const baseAngles = [];
  const step = (Math.PI * 2) / numRays;
  for (let k = 0; k < numRays; k++) {
    baseAngles.push(k * step + (Math.random() - 0.5) * step * 0.42);
  }
  baseAngles.sort((a, b) => a - b);

  // Build vertex rings
  const rings = [];
  for (let rIdx = 0; rIdx < ringRatios.length; rIdx++) {
    if (rIdx === 0) {
      rings.push([{ x: ix, y: iy }]);
      continue;
    }
    const baseR = ringRatios[rIdx] * maxDist;
    const isOuter = rIdx === ringRatios.length - 1;
    const ringPts = [];
    for (let k = 0; k < numRays; k++) {
      const jitterR = isOuter
        ? baseR
        : baseR * (1 + (Math.random() - 0.5) * 0.22);
      const jitterA =
        baseAngles[k] + (isOuter ? 0 : (Math.random() - 0.5) * step * 0.18);
      ringPts.push({
        x: ix + Math.cos(jitterA) * jitterR,
        y: iy + Math.sin(jitterA) * jitterR,
      });
    }
    rings.push(ringPts);
  }

  const shards = [];

  const addPolygonShard = (pts, ringIdx) => {
    // Check if shard overlaps viewport at all
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    let cx = 0,
      cy = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      cx += p.x;
      cy += p.y;
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    if (maxX < -10 || minX > W + 10 || maxY < -10 || minY > H + 10) {
      return;
    }

    cx /= pts.length;
    cy /= pts.length;

    const localPts = pts.map((p) => ({ x: p.x - cx, y: p.y - cy }));
    const dx = cx - ix;
    const dy = cy - iy;
    const dist = Math.max(8, Math.hypot(dx, dy));
    const normDist = Math.min(1, dist / maxDist);

    const impulse = (1 - normDist * 0.55) * (130 + Math.random() * 210);
    const vx = (dx / dist) * impulse + (Math.random() - 0.5) * 85;
    const vy = (dy / dist) * impulse * 0.65 - (40 + Math.random() * 85);

    shards.push({
      cx,
      cy,
      origCx: cx,
      origCy: cy,
      localPts,
      minLocalX: minX - cx,
      minLocalY: minY - cy,
      vx,
      vy,
      rot: 0,
      vRot: (Math.random() - 0.5) * 4.8,
      flipAngle: 0,
      vFlip: (1.6 + Math.random() * 4.2) * (Math.random() > 0.5 ? 1 : -1),
      detachDelay: 0.11 + ringIdx * 0.022 + Math.random() * 0.025,
      detached: false,
      edgeTint: Math.random() > 0.72 ? 'lime' : 'ice',
    });
  };

  // Ring 0 -> 1 triangles
  const ring1 = rings[1];
  for (let k = 0; k < numRays; k++) {
    const nextK = (k + 1) % numRays;
    addPolygonShard([rings[0][0], ring1[k], ring1[nextK]], 0);
  }

  // Outer rings quads (occasionally split into two sharp triangular shards)
  for (let rIdx = 1; rIdx < rings.length - 1; rIdx++) {
    const inner = rings[rIdx];
    const outer = rings[rIdx + 1];
    for (let k = 0; k < numRays; k++) {
      const nextK = (k + 1) % numRays;
      const p0 = inner[k];
      const p1 = inner[nextK];
      const p2 = outer[nextK];
      const p3 = outer[k];

      if (Math.random() < 0.42) {
        addPolygonShard([p0, p1, p2], rIdx);
        addPolygonShard([p0, p2, p3], rIdx);
      } else {
        addPolygonShard([p0, p1, p2, p3], rIdx);
      }
    }
  }

  return shards;
}

export default function GlassShatterTransition({
  snapshotCanvas,
  impactPoint,
  width,
  height,
  isMobile,
  onComplete,
}) {
  const canvasRef = useRef(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !snapshotCanvas) return;

    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ix = impactPoint?.x ?? width * 0.5;
    const iy = impactPoint?.y ?? height * 0.5;

    const shards = buildGlassShards(width, height, ix, iy, isMobile);

    let elapsed = 0;
    let lastNow = performance.now();
    let rafId = null;
    let finished = false;

    const animate = (now) => {
      const dt = Math.min(0.035, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      elapsed += dt;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.scale(dpr, dpr);

      let visibleShards = 0;
      const gravity = height < 700 ? 1320 : 1560;

      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];

        if (elapsed >= s.detachDelay) {
          s.detached = true;
          s.vy += gravity * dt;
          s.vx *= 0.996;
          s.cx += s.vx * dt;
          s.cy += s.vy * dt;
          s.rot += s.vRot * dt;
          s.flipAngle += s.vFlip * dt;
        }

        if (s.cy + s.minLocalY > height + 160) {
          continue;
        }
        visibleShards++;

        const flipScale = s.detached
          ? Math.max(0.14, Math.abs(Math.cos(s.flipAngle)))
          : 1;

        ctx.save();
        ctx.translate(s.cx, s.cy);
        if (s.detached) {
          ctx.rotate(s.rot);
          ctx.scale(flipScale, 1);
        }

        ctx.beginPath();
        for (let pIdx = 0; pIdx < s.localPts.length; pIdx++) {
          const pt = s.localPts[pIdx];
          if (pIdx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.closePath();

        // Clip and paint captured landing page frame inside this exact glass shard
        ctx.save();
        ctx.clip();
        ctx.drawImage(
          snapshotCanvas,
          0,
          0,
          snapshotCanvas.width,
          snapshotCanvas.height,
          -s.origCx,
          -s.origCy,
          width,
          height
        );

        // Specular 3D glass glint as the shard tumbles through the light
        if (s.detached) {
          const glint = Math.pow(1 - flipScale, 1.7) * 0.34;
          if (glint > 0.02) {
            ctx.fillStyle =
              s.edgeTint === 'lime'
                ? `rgba(158, 255, 26, ${(glint * 0.55).toFixed(3)})`
                : `rgba(255, 255, 255, ${glint.toFixed(3)})`;
            ctx.fill();
          }
        }
        ctx.restore();

        // Razor-sharp fractured glass bevel edge
        const crackProgress = Math.min(1, elapsed / Math.max(0.05, s.detachDelay));
        if (crackProgress > 0.05) {
          ctx.strokeStyle =
            s.edgeTint === 'lime'
              ? `rgba(158, 255, 26, ${(0.52 * crackProgress).toFixed(3)})`
              : `rgba(255, 255, 255, ${(0.68 * crackProgress).toFixed(3)})`;
          ctx.lineWidth = s.detached ? 1.15 : 1.35;
          ctx.stroke();
        }

        ctx.restore();
      }

      // Brief impact shockwave flash right at click point (0.0s -> 0.16s)
      if (elapsed < 0.18) {
        const p = elapsed / 0.18;
        const rad = 12 + p * 160;
        const flashGrad = ctx.createRadialGradient(ix, iy, 0, ix, iy, rad);
        flashGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.65 * (1 - p)).toFixed(3)})`);
        flashGrad.addColorStop(0.45, `rgba(158, 255, 26, ${(0.35 * (1 - p)).toFixed(3)})`);
        flashGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = flashGrad;
        ctx.beginPath();
        ctx.arc(ix, iy, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      if ((visibleShards === 0 || elapsed > 2.15) && !finished) {
        finished = true;
        if (onCompleteRef.current) onCompleteRef.current();
        return;
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [snapshotCanvas, impactPoint, width, height, isMobile]);

  return (
    <canvas
      ref={canvasRef}
      className="glass-shatter-overlay"
      aria-hidden="true"
    />
  );
}
