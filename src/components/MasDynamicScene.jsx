import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import {
  createECellSpriteVariants,
  sampleSharkSilhouette,
  sampleMASLetters,
} from '../engine/shapeSamplers.js';
import { WaterSimulation, LightingDirector } from '../engine/waterAndLighting.js';

const TITLE_TEXT = 'Million At Stake';

const STAGES = {
  SLIDE_IN: 'SLIDE_IN',
  VIBRATE: 'VIBRATE',
  SHATTER_POUR: 'SHATTER_POUR',
  SHARK_INTRO: 'SHARK_INTRO',
  FORM_MAS: 'FORM_MAS',
  TYPEWRITER: 'TYPEWRITER',
  STABLE: 'STABLE',
};

const MasDynamicScene = forwardRef(function MasDynamicScene(
  {
    mode = 'landing', // 'landing' | 'hero'
    metrics,
    paused = false,
    active = true,
    onStabilized,
    onSceneClick,
  },
  ref
) {
  const canvasRef = useRef(null);
  const stateRef = useRef(null);
  const onStabilizedRef = useRef(onStabilized);
  onStabilizedRef.current = onStabilized;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const activeRef = useRef(active);
  activeRef.current = active;

  useImperativeHandle(ref, () => ({
    getCanvas: () => canvasRef.current,
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });

    let animationFrameId = null;
    let isDisposed = false;

    const logoImg = new Image();
    logoImg.decoding = 'async';
    logoImg.src = '/ecell-logo-circle.png';

    const pointer = {
      x: -9999,
      y: -9999,
      vx: 0,
      vy: 0,
      active: false,
    };

    const updatePointerFromEvent = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      const nx = clientX - rect.left;
      const ny = clientY - rect.top;
      if (pointer.active) {
        pointer.vx = nx - pointer.x;
        pointer.vy = ny - pointer.y;
      }
      pointer.x = nx;
      pointer.y = ny;
      pointer.active = true;
    };

    const handlePointerMove = (e) => {
      updatePointerFromEvent(e.clientX, e.clientY);
    };

    const handleTouchMove = (e) => {
      if (e.touches && e.touches.length > 0) {
        updatePointerFromEvent(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const handlePointerLeave = () => {
      pointer.active = false;
      pointer.x = -9999;
      pointer.y = -9999;
      pointer.vx = 0;
      pointer.vy = 0;
    };

    canvas.addEventListener('pointermove', handlePointerMove, { passive: true });
    canvas.addEventListener('pointerdown', handlePointerMove, { passive: true });
    canvas.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: true });
    canvas.addEventListener('touchend', handlePointerLeave, { passive: true });

    const initScene = () => {
      if (isDisposed) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = metrics.width;
      const H = metrics.height;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;

      const sprites = createECellSpriteVariants(logoImg);
      const waterY = H * metrics.waterSurfaceRatio;
      const masCenterY = H * metrics.masCenterYRatio;

      const water = new WaterSimulation(W, H, waterY);
      const lighting = new LightingDirector(mode === 'hero');

      const totalMasCount = metrics.particleCount + metrics.sharkExtraCount;
      const masSample = sampleMASLetters({
        width: W,
        height: H,
        masCenterY,
        fontSize: metrics.masFontSize,
        letterGap: metrics.masLetterGap,
        totalCount: totalMasCount,
      });

      const introSharkTemplate = sampleSharkSilhouette(totalMasCount);
      const recurringSharkTemplate = sampleSharkSilhouette(metrics.recurringSharkCount);

      // Build main particle pool
      const masTargets = masSample.allTargets;
      const particles = new Array(masTargets.length);

      for (let i = 0; i < masTargets.length; i++) {
        const tgt = masTargets[i];
        const size =
          metrics.particleSizeMin +
          Math.random() * (metrics.particleSizeMax - metrics.particleSizeMin);
        const variantRoll = Math.random();
        const baseTint =
          variantRoll > 0.88 ? 'lime' : variantRoll > 0.68 ? 'sand' : 'white';

        particles[i] = {
          x: mode === 'hero' ? tgt.x : W * 0.5,
          y: mode === 'hero' ? tgt.y : H * 0.5,
          vx: 0,
          vy: 0,
          tx: tgt.x,
          ty: tgt.y,
          letterIndex: tgt.letterIndex,
          isEdge: tgt.isEdge,
          size: tgt.isEdge ? size * 0.96 : size,
          angle: (Math.random() - 0.5) * 0.35,
          spin: (Math.random() - 0.5) * 3.2,
          alpha: mode === 'hero' ? 1 : 0,
          submerged: false,
          splashed: false,
          baseTint,
          energy: 0,
          phaseSeed: Math.random() * Math.PI * 2,
          isExtraFromShark: i >= metrics.particleCount,
        };
      }

      const initialStage =
        mode === 'hero' || metrics.reducedMotion ? STAGES.STABLE : STAGES.SLIDE_IN;

      if (initialStage === STAGES.STABLE) {
        for (let i = 0; i < particles.length; i++) {
          particles[i].x = particles[i].tx;
          particles[i].y = particles[i].ty;
          particles[i].alpha = 1;
        }
        if (mode === 'landing' && onStabilizedRef.current) {
          onStabilizedRef.current();
        }
      }

      stateRef.current = {
        dpr,
        W,
        H,
        waterY,
        masCenterY,
        sprites,
        water,
        lighting,
        particles,
        masBounds: masSample.bounds,
        introSharkTemplate,
        recurringSharkTemplate,
        stage: initialStage,
        stageTime: 0,
        globalTime: 0,
        stabilizedNotified: initialStage === STAGES.STABLE,
        typedChars: initialStage === STAGES.STABLE ? TITLE_TEXT.length : 0,
        // Recurring jumping shark controller (every 2 seconds alternating ends)
        recurringShark: {
          active: false,
          cooldown: mode === 'hero' ? 0.8 : 2.0,
          direction: 1, // 1: Left -> Right, -1: Right -> Left
          t: 0,
          duration: W < 640 ? 1.85 : 2.15,
          entrySplashed: false,
          exitSplashed: false,
        },
      };
    };

    const startBurstIntoWater = (st) => {
      st.stage = STAGES.SHATTER_POUR;
      st.stageTime = 0;
      const cx = st.W * 0.5;
      const cy = st.H * 0.5;
      const R = metrics.heroLogoRadius;

      st.lighting.triggerBurst(0.5, 0.5, 0.95);

      for (let i = 0; i < st.particles.length; i++) {
        const p = st.particles[i];
        if (p.isExtraFromShark) {
          p.alpha = 0;
          p.submerged = true;
          continue;
        }
        // Distribute uniformly inside the circular E-Cell logo
        const r = Math.sqrt(Math.random()) * R * 0.96;
        const theta = Math.random() * Math.PI * 2;
        p.x = cx + Math.cos(theta) * r;
        p.y = cy + Math.sin(theta) * r;

        const burstSpeed = 95 + Math.random() * 340 + (r / R) * 140;
        p.vx = Math.cos(theta) * burstSpeed + (Math.random() - 0.5) * 70;
        p.vy = Math.sin(theta) * burstSpeed * 0.82 - 75 + (Math.random() - 0.5) * 60;
        p.alpha = 1;
        p.submerged = false;
        p.splashed = false;
        p.energy = Math.random() > 0.65 ? 1 : 0.3;
      }
    };

    const evalParabolicArc = (t, startX, endX, waterSurfaceY, apexY) => {
      const x = startX + (endX - startX) * t;
      // Parabolic curve passing through (0, startY), (0.5, apexY), (1, startY)
      const startY = waterSurfaceY + 26;
      const fourH = startY - apexY;
      const y = startY - fourH * 4 * t * (1 - t);
      const dx = endX - startX;
      const dy = -fourH * 4 * (1 - 2 * t);
      return { x, y, dx, dy };
    };

    const triggerMidAirSharkShatter = (st, arcPos) => {
      st.stage = STAGES.FORM_MAS;
      st.stageTime = 0;
      st.lighting.triggerBurst(arcPos.x / st.W, arcPos.y / st.H, 0.82);

      const dir = 1; // Intro shark jumps Left -> Right
      const pitchAngle = Math.atan2(arcPos.dy, Math.abs(arcPos.dx));
      const cosA = Math.cos(pitchAngle);
      const sinA = Math.sin(pitchAngle);
      const scale = metrics.sharkScale;

      for (let i = 0; i < st.particles.length; i++) {
        const p = st.particles[i];
        const tpl = st.introSharkTemplate[i % st.introSharkTemplate.length];
        const lx = tpl.nx * scale * dir;
        const ly = tpl.ny * scale;

        const wx = arcPos.x + (lx * cosA - ly * sinA * dir);
        const wy = arcPos.y + (lx * sinA * dir + ly * cosA);

        p.x = wx;
        p.y = wy;
        p.alpha = p.isExtraFromShark ? 0.15 : 1;
        p.submerged = false;

        // Smooth radial dispersion + inherited forward momentum (does NOT fall!)
        const outAngle = Math.atan2(wy - arcPos.y, wx - arcPos.x) + (Math.random() - 0.5) * 0.6;
        const disperseSpeed = 45 + Math.random() * 145;
        p.vx = arcPos.dx * 0.24 + Math.cos(outAngle) * disperseSpeed;
        p.vy = Math.sin(outAngle) * disperseSpeed * 0.75 - 18;
        p.energy = 0.85;
      }
    };

    const renderSharkPool = (st, t, direction, apexY, template, countLimit, alphaMul = 1) => {
      const startX = direction === 1 ? st.W * 0.08 : st.W * 0.92;
      const endX = direction === 1 ? st.W * 0.92 : st.W * 0.08;
      const arc = evalParabolicArc(t, startX, endX, st.waterY, apexY);

      // Keep dorsal fin upright regardless of Left->Right or Right->Left jump!
      const pitch = Math.atan2(arc.dy, Math.abs(arc.dx));
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const scale = metrics.sharkScale;

      const count = Math.min(countLimit, template.length);
      for (let i = 0; i < count; i++) {
        const pt = template[i];
        // Subtle live swimming tail undulation on posterior half (pt.nx < 0)
        const tailFactor = pt.nx < 0 ? Math.pow(-pt.nx * 2, 1.5) : 0;
        const swimWave = Math.sin(st.globalTime * 15 + pt.nx * 9) * 0.032 * tailFactor;

        const localX = pt.nx * scale;
        const localY = (pt.ny + swimWave) * scale;

        // Rotate in shark's forward plane, then mirror X if jumping Right->Left
        const rx = localX * cosP - localY * sinP;
        const ry = localX * sinP + localY * cosP;

        const wx = arc.x + rx * direction;
        const wy = arc.y + ry;

        // Clip cleanly at the dynamic water surface so the shark emerges from & dives into the water!
        const surfAtX = st.water.getSurfaceHeightAt(wx);
        if (wy > surfAtX + 4) continue;

        const waterFade = wy > surfAtX - 8 ? Math.max(0, (surfAtX + 4 - wy) / 12) : 1;
        const size = pt.isEdge
          ? metrics.particleSizeMax * 0.95
          : metrics.particleSizeMin + ((i % 5) * 0.45);

        const sprite =
          pt.isEdge && i % 3 === 0
            ? st.sprites.lime
            : i % 5 === 0
            ? st.sprites.sand
            : st.sprites.white;

        ctx.globalAlpha = Math.min(1, waterFade * alphaMul);
        ctx.drawImage(sprite, wx - size * 0.5, wy - size * 0.5, size, size);
      }
      ctx.globalAlpha = 1;
      return arc;
    };

    const drawTypewriterCenterTitle = (st) => {
      if (st.typedChars <= 0 && st.stage !== STAGES.TYPEWRITER) return;

      const shown = TITLE_TEXT.slice(0, st.typedChars);
      const cx = st.W * 0.5;
      const cy = st.H * metrics.titleCenterYRatio;

      let titleSize =
        st.W < 640
          ? Math.min(st.W * 0.072, 30)
          : st.W < 1024
          ? Math.min(st.W * 0.062, 48)
          : Math.min(st.W * 0.05, 66);

      ctx.save();
      ctx.font = `800 ${Math.round(titleSize)}px "Syne", sans-serif`;
      const fullMeasured = ctx.measureText(TITLE_TEXT).width;
      const maxAllowedWidth = st.W * (st.W < 640 ? 0.84 : 0.82);
      if (fullMeasured > maxAllowedWidth && fullMeasured > 0) {
        titleSize = Math.floor(titleSize * (maxAllowedWidth / fullMeasured));
        ctx.font = `800 ${titleSize}px "Syne", sans-serif`;
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Subtle atmospheric glow behind "Million At Stake"
      ctx.shadowColor = 'rgba(158, 255, 26, 0.22)';
      ctx.shadowBlur = 22;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(shown, cx, cy);
      ctx.shadowBlur = 0;

      // Typewriter caret (blinks gently after stabilizing, solid while typing)
      const showCaret =
        st.stage === STAGES.TYPEWRITER || Math.sin(st.globalTime * 5.2) > -0.15;
      if (showCaret) {
        const textWidth = ctx.measureText(shown).width;
        const caretX = cx + textWidth * 0.5 + (st.W < 640 ? 4 : 8);
        const caretH = titleSize * 0.86;
        ctx.fillStyle = '#9eff1a';
        ctx.fillRect(caretX, cy - caretH * 0.5, st.W < 640 ? 2.5 : 3.5, caretH);
      }

      // Subtle executive tag above title & interactive prompt on stabilized landing page
      if (st.stage === STAGES.STABLE) {
        const subAlpha = Math.min(1, st.stageTime * 1.4);
        ctx.font = `500 ${st.W < 640 ? 9 : 12}px "JetBrains Mono", monospace`;
        ctx.fillStyle = `rgba(228, 213, 183, ${(0.74 * subAlpha).toFixed(3)})`;
        ctx.letterSpacing = st.W < 640 ? '0.16em' : '0.24em';
        ctx.fillText('E-CELL IIT KHARAGPUR PRESENTS', cx, cy - titleSize * 1.05);

        if (mode === 'landing') {
          const pulse = 0.58 + 0.32 * Math.sin(st.globalTime * 2.6);
          ctx.font = `500 ${st.W < 640 ? 10 : 12}px "JetBrains Mono", monospace`;
          ctx.letterSpacing = '0.08em';
          ctx.fillStyle = `rgba(158, 255, 26, ${(pulse * subAlpha).toFixed(3)})`;
          ctx.fillText(
            metrics.isTouch
              ? '[ TAP ANYWHERE TO SHATTER & ENTER ]'
              : '[ CLICK ANYWHERE TO SHATTER & ENTER ]',
            cx,
            st.H * 0.94
          );
        }
      }

      ctx.restore();
    };

    let lastTimestamp = performance.now();

    const tick = (now) => {
      if (isDisposed) return;
      animationFrameId = requestAnimationFrame(tick);

      const rawDt = (now - lastTimestamp) / 1000;
      lastTimestamp = now;
      if (!activeRef.current || pausedRef.current || !stateRef.current) return;

      const dt = Math.min(0.035, Math.max(0.001, rawDt));
      const st = stateRef.current;

      st.globalTime += dt;
      st.stageTime += dt;

      // Update lighting & water simulation
      st.lighting.update(dt);
      st.water.update(dt);

      ctx.save();
      ctx.scale(st.dpr, st.dpr);

      // 1. Render Midnight Black (60%) + dynamic event lighting backdrop
      st.lighting.renderBackdrop(ctx, st.W, st.H);

      // 2. Stage state machine
      if (st.stage === STAGES.SLIDE_IN) {
        const dur = 0.85;
        const p = Math.min(1, st.stageTime / dur);
        // Smooth cubic-out subtle slide in
        const ease = 1 - Math.pow(1 - p, 3);
        const cx = st.W * 0.5;
        const cy = st.H * 0.5 + (1 - ease) * 42;
        const R = metrics.heroLogoRadius;

        st.lighting.setEventMood({
          lime: 0.08 * ease,
          sand: 0.22 * ease,
          focusX: 0.5,
          focusY: 0.5,
        });

        ctx.save();
        ctx.globalAlpha = ease;
        ctx.shadowColor = 'rgba(228, 213, 183, 0.24)';
        ctx.shadowBlur = 28;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(logoImg, cx - R, cy - R, R * 2, R * 2);
        ctx.restore();

        if (p >= 1) {
          st.stage = STAGES.VIBRATE;
          st.stageTime = 0;
        }
      } else if (st.stage === STAGES.VIBRATE) {
        // Exact 1.5 seconds of escalating shaking/vibrating before bursting!
        const dur = 1.5;
        const p = Math.min(1, st.stageTime / dur);
        const intensity = Math.pow(p, 2.35);
        const maxOffset = st.W < 640 ? 13 : 18;

        const freq = 34 + p * 58;
        const jx =
          Math.sin(st.stageTime * freq) * maxOffset * intensity +
          (Math.random() - 0.5) * 6 * intensity;
        const jy =
          Math.cos(st.stageTime * (freq * 1.13)) * maxOffset * 0.82 * intensity +
          (Math.random() - 0.5) * 6 * intensity;
        const rot = Math.sin(st.stageTime * (freq * 0.9)) * 0.085 * intensity;

        st.lighting.setEventMood({
          lime: 0.12 + intensity * 0.72,
          sand: 0.24 + intensity * 0.35,
          focusX: 0.5,
          focusY: 0.5,
        });

        const cx = st.W * 0.5 + jx;
        const cy = st.H * 0.5 + jy;
        const R = metrics.heroLogoRadius * (1 + intensity * 0.06);

        // Energy buildup ring
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, R + 4 + intensity * 14, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(158, 255, 26, ${(intensity * 0.55).toFixed(3)})`;
        ctx.lineWidth = 1.5 + intensity * 2.5;
        ctx.stroke();

        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.arc(0, 0, R, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(logoImg, -R, -R, R * 2, R * 2);
        ctx.restore();

        if (st.stageTime >= dur) {
          startBurstIntoWater(st);
        }
      } else if (st.stage === STAGES.SHATTER_POUR) {
        const gravity = st.H < 700 ? 690 : 790;
        let activeFalling = 0;

        st.lighting.setEventMood({
          lime: Math.max(0.16, 0.65 - st.stageTime * 0.22),
          sand: 0.26,
          focusX: 0.5,
          focusY: Math.min(0.84, 0.5 + st.stageTime * 0.18),
        });

        for (let i = 0; i < st.particles.length; i++) {
          const p = st.particles[i];
          if (p.isExtraFromShark || p.alpha <= 0.01) continue;

          if (!p.submerged) {
            p.vy += gravity * dt;
            p.vx *= 0.994;
            p.x += p.vx * dt;
            p.y += p.vy * dt;

            const surfY = st.water.getSurfaceHeightAt(p.x);
            if (p.y >= surfY) {
              p.submerged = true;
              if (!p.splashed) {
                p.splashed = true;
                // Water pouring impulse! Throttle droplets slightly so pouring stays silky smooth
                const spawnDrop = Math.random() < 0.16;
                const impact = Math.min(14, Math.max(2.5, p.vy * 0.016));
                st.water.splashAt(
                  p.x,
                  impact,
                  2,
                  spawnDrop,
                  p.baseTint === 'lime' ? 'lime' : 'white'
                );
              }
            } else {
              activeFalling++;
            }
          } else {
            // Sinking & dissolving inside the pouring water
            p.vx *= 0.9;
            p.vy = p.vy * 0.88 + 28 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.alpha -= 1.55 * dt;
          }

          if (p.alpha > 0.01 && p.x > -20 && p.x < st.W + 20 && p.y < st.H + 20) {
            const sprite =
              p.energy > 0.7
                ? st.sprites.lime
                : p.baseTint === 'sand'
                ? st.sprites.sand
                : st.sprites.white;
            ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
            ctx.drawImage(sprite, p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
          }
        }
        ctx.globalAlpha = 1;

        // Once all particles have poured into the water, launch the jumping E-Cell shark!
        if ((activeFalling === 0 && st.stageTime > 1.1) || st.stageTime > 2.65) {
          st.stage = STAGES.SHARK_INTRO;
          st.stageTime = 0;
          st.water.splashAt(st.W * 0.09, -26, 5, true, 'lime');
        }
      } else if (st.stage === STAGES.SHARK_INTRO) {
        // Full jump duration would be ~1.9s, and right at midway (t = 0.50) it shatters smoothly!
        const fullJumpDuration = st.W < 640 ? 1.75 : 1.95;
        const jumpT = Math.min(0.5, st.stageTime / fullJumpDuration);
        const apexY = st.H * metrics.sharkIntroApexRatio;

        const arc = renderSharkPool(
          st,
          jumpT,
          1,
          apexY,
          st.introSharkTemplate,
          metrics.particleCount,
          1
        );

        st.lighting.setEventMood({
          lime: 0.34 + jumpT * 0.55,
          sand: 0.28,
          focusX: arc.x / st.W,
          focusY: arc.y / st.H,
        });

        // Trailing water droplets off the leaping shark
        if (Math.random() < 0.45) {
          st.water.droplets.push({
            x: arc.x + (Math.random() - 0.5) * 34,
            y: arc.y + (Math.random() - 0.5) * 18,
            vx: (Math.random() - 0.5) * 35,
            vy: 20 + Math.random() * 50,
            r: 1.2 + Math.random() * 1.6,
            alpha: 0.45,
            accent: Math.random() > 0.5 ? 'lime' : 'white',
          });
        }

        if (jumpT >= 0.5) {
          triggerMidAirSharkShatter(st, arc);
        }
      } else if (
        st.stage === STAGES.FORM_MAS ||
        st.stage === STAGES.TYPEWRITER ||
        st.stage === STAGES.STABLE
      ) {
        // Sequential M -> A -> S timing windows:
        // M starts at 0.05s, A starts at 0.80s, S starts at 1.55s
        const letterDelays = [0.04, 0.8, 1.56];
        let totalScatterEnergy = 0;

        for (let i = 0; i < st.particles.length; i++) {
          const p = st.particles[i];
          if (p.alpha < 1) {
            p.alpha = Math.min(1, p.alpha + dt * 2.4);
          }

          const letterStart =
            st.stage === STAGES.FORM_MAS ? letterDelays[p.letterIndex] : 0;
          const activeFormation =
            st.stage !== STAGES.FORM_MAS || st.stageTime >= letterStart;

          if (!activeFormation) {
            // Gentle buoyant mid-air swirl (does NOT fall!) while waiting for previous letter
            const swirlX = Math.cos(st.globalTime * 2.1 + p.phaseSeed) * 32;
            const swirlY = Math.sin(st.globalTime * 2.4 + p.phaseSeed) * 24;
            p.vx += swirlX * dt;
            p.vy += swirlY * dt;
            p.vx *= 0.95;
            p.vy *= 0.95;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
          } else {
            // Spring attraction to crisp M / A / S target coordinate
            const dx = p.tx - p.x;
            const dy = p.ty - p.y;
            const springK = st.stage === STAGES.FORM_MAS ? 16.5 : 19.0;
            const damping = st.stage === STAGES.FORM_MAS ? 0.83 : 0.82;

            p.vx += dx * springK * dt;
            p.vy += dy * springK * dt;

            // Hover / touch shatter & scatter effect on MAS text!
            if (pointer.active) {
              const pdx = p.x - pointer.x;
              const pdy = p.y - pointer.y;
              const distSq = pdx * pdx + pdy * pdy;
              const R = metrics.hoverScatterRadius;
              if (distSq < R * R && distSq > 0.01) {
                const dist = Math.sqrt(distSq);
                const force = Math.pow(1 - dist / R, 1.65);
                const nx = pdx / dist;
                const ny = pdy / dist;
                // Radial shatter + tangential scatter vortex + pointer velocity push
                const impulse = (st.W < 640 ? 920 : 1280) * force * dt;
                p.vx += (nx + -ny * 0.34) * impulse + pointer.vx * 5.5 * force * dt;
                p.vy += (ny + nx * 0.34) * impulse + pointer.vy * 5.5 * force * dt;
                p.energy = Math.min(1, p.energy + force * 0.45);
                totalScatterEnergy += force;
              }
            }

            p.vx *= Math.pow(damping, dt * 60);
            p.vy *= Math.pow(damping, dt * 60);
            p.x += p.vx * dt;
            p.y += p.vy * dt;
          }

          p.energy *= Math.pow(0.18, dt);

          const sprite =
            p.energy > 0.28
              ? st.sprites.lime
              : mode === 'hero' && i % 19 === 0
              ? st.sprites.gold
              : p.baseTint === 'lime'
              ? st.sprites.lime
              : p.baseTint === 'sand'
              ? st.sprites.sand
              : st.sprites.white;

          const drawSize = p.size * (1 + p.energy * 0.22);
          ctx.globalAlpha = p.alpha;
          ctx.drawImage(
            sprite,
            p.x - drawSize * 0.5,
            p.y - drawSize * 0.5,
            drawSize,
            drawSize
          );
        }
        ctx.globalAlpha = 1;

        // Smooth lighting focus tracking sequential M -> A -> S, then hover scatter, then jumping sharks
        if (st.stage === STAGES.FORM_MAS) {
          const focusLetterX =
            st.stageTime < 0.8
              ? 0.36
              : st.stageTime < 1.56
              ? 0.5
              : 0.64;
          st.lighting.setEventMood({
            lime: 0.38,
            sand: 0.28,
            focusX: focusLetterX,
            focusY: metrics.masCenterYRatio,
            scatter: Math.min(1, totalScatterEnergy / 45),
          });

          if (st.stageTime >= 2.92) {
            st.stage = STAGES.TYPEWRITER;
            st.stageTime = 0;
            st.typedChars = 0;
          }
        } else if (st.stage === STAGES.TYPEWRITER) {
          const charInterval = 0.068;
          st.typedChars = Math.min(
            TITLE_TEXT.length,
            Math.floor(st.stageTime / charInterval) + 1
          );

          st.lighting.setEventMood({
            lime: 0.28,
            sand: 0.24,
            focusX: 0.5,
            focusY: 0.5,
            scatter: Math.min(1, totalScatterEnergy / 45),
          });

          if (
            st.typedChars >= TITLE_TEXT.length &&
            st.stageTime >= TITLE_TEXT.length * charInterval + 0.28
          ) {
            st.stage = STAGES.STABLE;
            st.stageTime = 0;
            // Launch jumping sharks every 2 seconds from each end one by one
            st.recurringShark.cooldown = 2.0;
            if (!st.stabilizedNotified) {
              st.stabilizedNotified = true;
              if (onStabilizedRef.current) {
                onStabilizedRef.current();
              }
            }
          }
        } else if (st.stage === STAGES.STABLE) {
          const rs = st.recurringShark;
          let focusX = pointer.active ? pointer.x / st.W : 0.5;
          let focusY = pointer.active ? pointer.y / st.H : 0.58;
          let sharkLime = 0.16;

          if (!rs.active) {
            rs.cooldown -= dt;
            if (rs.cooldown <= 0) {
              rs.active = true;
              rs.t = 0;
              rs.entrySplashed = false;
              rs.exitSplashed = false;
            }
          } else {
            rs.t += dt / rs.duration;
            const breachX = rs.direction === 1 ? st.W * 0.08 : st.W * 0.92;
            const plungeX = rs.direction === 1 ? st.W * 0.92 : st.W * 0.08;

            if (!rs.exitSplashed && rs.t >= 0.02) {
              rs.exitSplashed = true;
              st.water.splashAt(breachX, -22, 4, true, 'lime');
            }
            if (!rs.entrySplashed && rs.t >= 0.95) {
              rs.entrySplashed = true;
              st.water.splashAt(plungeX, 24, 5, true, 'white');
            }

            if (rs.t >= 1) {
              rs.active = false;
              rs.cooldown = 2.0; // Every 2 seconds from each end one by one!
              rs.direction *= -1; // Flip end (Left->Right then Right->Left)
            } else {
              const arc = renderSharkPool(
                st,
                rs.t,
                rs.direction,
                st.H * metrics.sharkOverMasApexRatio,
                st.recurringSharkTemplate,
                metrics.recurringSharkCount,
                0.96
              );
              if (!pointer.active) {
                focusX = arc.x / st.W;
                focusY = arc.y / st.H;
              }
              sharkLime = 0.28;
            }
          }

          st.lighting.setEventMood({
            lime: sharkLime,
            sand: 0.22,
            focusX,
            focusY,
            scatter: Math.min(1, totalScatterEnergy / 38),
          });
        }
      }

      // Decay pointer impulse velocity smoothly
      pointer.vx *= 0.8;
      pointer.vy *= 0.8;

      // 3. Render dynamic pouring/rippling water surface along the bottom
      st.water.render(ctx, st.lighting);

      // 4. Render "Million At Stake" typewriter text at exact center & stabilized enter cue above water
      if (
        st.stage === STAGES.FORM_MAS ||
        st.stage === STAGES.TYPEWRITER ||
        st.stage === STAGES.STABLE
      ) {
        drawTypewriterCenterTitle(st);
      }

      ctx.restore();
    };

    const bootWhenReady = async () => {
      try {
        if (document.fonts?.ready) {
          await Promise.race([
            document.fonts.ready,
            new Promise((r) => setTimeout(r, 450)),
          ]);
        }
      } catch {
        // Ignore font readiness timeout
      }
      if (isDisposed) return;
      initScene();
      lastTimestamp = performance.now();
      animationFrameId = requestAnimationFrame(tick);
    };

    if (logoImg.complete && logoImg.naturalWidth > 0) {
      bootWhenReady();
    } else {
      logoImg.onload = bootWhenReady;
    }

    return () => {
      isDisposed = true;
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerdown', handlePointerMove);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handlePointerLeave);
    };
  }, [
    mode,
    metrics.width,
    metrics.height,
    metrics.tier,
    metrics.reducedMotion,
  ]);

  const handleClick = (e) => {
    if (onSceneClick) {
      onSceneClick(e);
    }
  };

  return (
    <div
      className={`mas-dynamic-scene mas-dynamic-scene--${mode}`}
      onClick={handleClick}
      role={mode === 'landing' ? 'button' : 'region'}
      tabIndex={mode === 'landing' ? 0 : -1}
      aria-label={
        mode === 'landing'
          ? 'Million At Stake interactive landing screen. Click to shatter and enter home page.'
          : 'Million At Stake dynamic hero section'
      }
      onKeyDown={(e) => {
        if (mode === 'landing' && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          if (onSceneClick) {
            onSceneClick({
              clientX: metrics.width * 0.5,
              clientY: metrics.height * 0.5,
            });
          }
        }
      }}
    >
      <canvas ref={canvasRef} className="mas-dynamic-canvas" />
      <h1 className="sr-only">Million At Stake — MAS IIT Kharagpur</h1>
    </div>
  );
});

export default MasDynamicScene;
