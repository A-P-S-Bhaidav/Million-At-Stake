/**
 * Interactive 1D shallow-water heightfield + splash droplets + event-driven lighting director.
 * Handles the water pouring effect, shark breach/plunge splashes, and smooth color/lighting
 * intensity transitions across events (vibration, burst, shark shatter, MAS formation, hover scatter).
 */
export class WaterSimulation {
  constructor(width, height, surfaceY) {
    this.resize(width, height, surfaceY);
    this.droplets = [];
    this.time = 0;
  }

  resize(width, height, surfaceY) {
    this.width = Math.max(320, width);
    this.height = Math.max(240, height);
    this.surfaceY = surfaceY;
    this.numCols = this.width < 640 ? 90 : 150;
    this.heights = new Float32Array(this.numCols);
    this.velocities = new Float32Array(this.numCols);
    this.leftDeltas = new Float32Array(this.numCols);
    this.rightDeltas = new Float32Array(this.numCols);
  }

  splashAt(x, velocityImpulse, spreadCols = 3, spawnDroplets = true, accentType = 'white') {
    if (this.width <= 0) return;
    const norm = Math.max(0, Math.min(0.999, x / this.width));
    const centerIdx = Math.floor(norm * this.numCols);

    for (let offset = -spreadCols; offset <= spreadCols; offset++) {
      const idx = centerIdx + offset;
      if (idx >= 0 && idx < this.numCols) {
        const falloff = Math.cos((offset / (spreadCols + 1)) * (Math.PI * 0.5));
        this.velocities[idx] = Math.max(
          -65,
          Math.min(65, this.velocities[idx] + velocityImpulse * falloff)
        );
      }
    }

    if (spawnDroplets && this.droplets.length < 220) {
      const count = Math.min(7, Math.max(1, Math.round(Math.abs(velocityImpulse) * 0.22)));
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.15;
        const speed = 75 + Math.random() * Math.min(240, Math.abs(velocityImpulse) * 7.5);
        this.droplets.push({
          x: x + (Math.random() - 0.5) * 14,
          y: this.surfaceY - 2,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 1.3 + Math.random() * 2.2,
          alpha: 0.55 + Math.random() * 0.4,
          accent: accentType,
        });
      }
    }
  }

  getSurfaceHeightAt(x) {
    const norm = Math.max(0, Math.min(0.999, x / this.width));
    const fIdx = norm * (this.numCols - 1);
    const i0 = Math.floor(fIdx);
    const i1 = Math.min(this.numCols - 1, i0 + 1);
    const frac = fIdx - i0;
    const waveOffset = this.heights[i0] * (1 - frac) + this.heights[i1] * frac;
    const ambient =
      Math.sin(x * 0.012 + this.time * 1.9) * 2.4 +
      Math.cos(x * 0.025 - this.time * 1.3) * 1.4;
    return this.surfaceY + waveOffset + ambient;
  }

  update(dt) {
    this.time += dt;
    const tension = 0.032;
    const dampening = 0.042;
    const spread = 0.24;

    for (let i = 0; i < this.numCols; i++) {
      const force = -tension * this.heights[i] - this.velocities[i] * dampening;
      this.velocities[i] += force;
      this.heights[i] += this.velocities[i];
      // Clamp extreme wave spikes for smooth aesthetics
      if (this.heights[i] > 34) this.heights[i] = 34;
      if (this.heights[i] < -34) this.heights[i] = -34;
    }

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < this.numCols; i++) {
        if (i > 0) {
          this.leftDeltas[i] = spread * (this.heights[i] - this.heights[i - 1]);
          this.velocities[i - 1] += this.leftDeltas[i];
        }
        if (i < this.numCols - 1) {
          this.rightDeltas[i] = spread * (this.heights[i] - this.heights[i + 1]);
          this.velocities[i + 1] += this.rightDeltas[i];
        }
      }
      for (let i = 0; i < this.numCols; i++) {
        if (i > 0) this.heights[i - 1] += this.leftDeltas[i];
        if (i < this.numCols - 1) this.heights[i + 1] += this.rightDeltas[i];
      }
    }

    // Update splash droplets
    for (let i = this.droplets.length - 1; i >= 0; i--) {
      const d = this.droplets[i];
      d.vy += 460 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.alpha -= 0.75 * dt;
      if (d.y > this.surfaceY + 6 || d.alpha <= 0.02) {
        this.droplets.splice(i, 1);
      }
    }
  }

  render(ctx, lighting) {
    const { width, height, surfaceY, numCols } = this;
    const colStep = width / (numCols - 1);

    // 1. Background distant swell layer
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let i = 0; i < numCols; i++) {
      const x = i * colStep;
      const swell =
        Math.sin(x * 0.009 - this.time * 1.4) * 4.5 +
        Math.cos(x * 0.02 + this.time * 1.1) * 2.0 +
        this.heights[i] * 0.45;
      ctx.lineTo(x, surfaceY - 4 + swell);
    }
    ctx.lineTo(width, height);
    ctx.closePath();

    const backGrad = ctx.createLinearGradient(0, surfaceY - 14, 0, height);
    const limeBoost = lighting.limeIntensity * 0.14;
    const sandBoost = lighting.sandIntensity * 0.1;
    backGrad.addColorStop(
      0,
      `rgba(${Math.round(35 + sandBoost * 160)}, ${Math.round(48 + limeBoost * 180)}, ${Math.round(62 + sandBoost * 80)}, 0.42)`
    );
    backGrad.addColorStop(1, 'rgba(5, 6, 10, 0.96)');
    ctx.fillStyle = backGrad;
    ctx.fill();
    ctx.restore();

    // 2. Primary simulated pouring water surface
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, height);
    const ptsY = new Float32Array(numCols);
    for (let i = 0; i < numCols; i++) {
      const x = i * colStep;
      const y =
        surfaceY +
        this.heights[i] +
        Math.sin(x * 0.013 + this.time * 2.1) * 2.5 +
        Math.cos(x * 0.029 - this.time * 1.5) * 1.3;
      ptsY[i] = y;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height);
    ctx.closePath();

    const waterGrad = ctx.createLinearGradient(0, surfaceY - 12, 0, height);
    waterGrad.addColorStop(
      0,
      `rgba(${Math.round(18 + lighting.sandIntensity * 38)}, ${Math.round(28 + lighting.limeIntensity * 52)}, ${Math.round(38 + lighting.sandIntensity * 26)}, 0.86)`
    );
    waterGrad.addColorStop(0.35, 'rgba(9, 13, 21, 0.94)');
    waterGrad.addColorStop(1, 'rgba(4, 5, 9, 0.99)');
    ctx.fillStyle = waterGrad;
    ctx.fill();

    // Specular water crest rim (Pure White + Sand Beige + dynamic Lime Green energy sheen)
    ctx.beginPath();
    for (let i = 0; i < numCols; i++) {
      const x = i * colStep;
      if (i === 0) ctx.moveTo(x, ptsY[i]);
      else ctx.lineTo(x, ptsY[i]);
    }
    const rimGrad = ctx.createLinearGradient(0, 0, width, 0);
    const centerGlow = Math.min(0.92, 0.34 + lighting.limeIntensity * 0.45 + lighting.burstFlash * 0.35);
    rimGrad.addColorStop(0, 'rgba(228, 213, 183, 0.22)');
    rimGrad.addColorStop(0.28, `rgba(255, 255, 255, ${0.38 + lighting.sandIntensity * 0.22})`);
    rimGrad.addColorStop(0.5, `rgba(158, 255, 26, ${centerGlow})`);
    rimGrad.addColorStop(0.72, `rgba(255, 255, 255, ${0.38 + lighting.sandIntensity * 0.22})`);
    rimGrad.addColorStop(1, 'rgba(228, 213, 183, 0.22)');

    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 1.8 + lighting.limeIntensity * 0.9;
    ctx.stroke();

    // Subtle horizontal water reflection shimmer lines beneath the surface
    const shimmerCount = 5;
    for (let s = 1; s <= shimmerCount; s++) {
      const sy = surfaceY + s * ((height - surfaceY) / (shimmerCount + 1));
      const halfSpan = width * (0.34 - s * 0.045);
      const drift = Math.sin(this.time * 1.4 + s * 1.7) * 22;
      ctx.beginPath();
      ctx.moveTo(width * 0.5 - halfSpan + drift, sy);
      ctx.lineTo(width * 0.5 + halfSpan + drift, sy);
      ctx.strokeStyle =
        s % 2 === 0
          ? `rgba(158, 255, 26, ${0.06 + lighting.limeIntensity * 0.1})`
          : `rgba(228, 213, 183, ${0.08 + lighting.sandIntensity * 0.08})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();

    // 3. Render splash droplets
    if (this.droplets.length > 0) {
      ctx.save();
      for (let i = 0; i < this.droplets.length; i++) {
        const d = this.droplets[i];
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        if (d.accent === 'lime') {
          ctx.fillStyle = `rgba(158, 255, 26, ${d.alpha})`;
        } else if (d.accent === 'sand') {
          ctx.fillStyle = `rgba(228, 213, 183, ${d.alpha})`;
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${d.alpha})`;
        }
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

/**
 * Smooth event-driven lighting & color intensity state controller.
 * Ensures smooth transitions between main events (vibration -> burst -> shark jump ->
 * shark mid-air scatter -> sequential MAS formation -> hover scatter -> stabilized sharks).
 */
export class LightingDirector {
  constructor(includeGoldHint = false) {
    this.includeGoldHint = includeGoldHint;
    this.limeIntensity = 0.08;
    this.sandIntensity = 0.16;
    this.burstFlash = 0;
    this.scatterEnergy = 0;
    this.focusX = 0.5;
    this.focusY = 0.5;

    this.targetLime = 0.08;
    this.targetSand = 0.16;
    this.targetFocusX = 0.5;
    this.targetFocusY = 0.5;
  }

  triggerBurst(normX, normY, strength = 0.85) {
    this.burstFlash = Math.min(1.0, Math.max(this.burstFlash, strength));
    this.targetFocusX = normX;
    this.targetFocusY = normY;
    this.focusX = normX;
    this.focusY = normY;
  }

  setEventMood({ lime, sand, focusX = 0.5, focusY = 0.5, scatter = 0 }) {
    this.targetLime = lime;
    this.targetSand = sand;
    this.targetFocusX = focusX;
    this.targetFocusY = focusY;
    this.scatterEnergy += (scatter - this.scatterEnergy) * 0.16;
  }

  update(dt) {
    const rate = Math.min(1, dt * 4.5);
    this.limeIntensity += (this.targetLime - this.limeIntensity) * rate;
    this.sandIntensity += (this.targetSand - this.sandIntensity) * rate;
    this.focusX += (this.targetFocusX - this.focusX) * rate;
    this.focusY += (this.targetFocusY - this.focusY) * rate;
    this.burstFlash *= Math.pow(0.14, dt);
    if (this.burstFlash < 0.004) this.burstFlash = 0;
  }

  renderBackdrop(ctx, width, height) {
    // Base 60% Midnight Black deep canvas
    ctx.fillStyle = '#05060a';
    ctx.fillRect(0, 0, width, height);

    const fx = this.focusX * width;
    const fy = this.focusY * height;
    const maxR = Math.max(width, height) * 0.68;

    // Event-reactive radial ambient aura (smoothly transitions color intensity)
    const aura = ctx.createRadialGradient(fx, fy, 8, fx, fy, maxR);
    const limeA = Math.min(
      0.26,
      this.limeIntensity * 0.14 + this.burstFlash * 0.18 + this.scatterEnergy * 0.14
    );
    const sandA = Math.min(0.18, this.sandIntensity * 0.12 + this.burstFlash * 0.08);

    aura.addColorStop(0, `rgba(158, 255, 26, ${limeA.toFixed(4)})`);
    aura.addColorStop(0.38, `rgba(228, 213, 183, ${sandA.toFixed(4)})`);
    if (this.includeGoldHint) {
      aura.addColorStop(0.65, 'rgba(240, 212, 138, 0.042)');
    }
    aura.addColorStop(1, 'rgba(5, 6, 10, 0)');

    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, width, height);
  }
}
