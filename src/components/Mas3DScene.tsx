import React, {
  useEffect,
  useRef,
  useState,
  useImperativeHandle,
  forwardRef,
} from 'react';
import * as THREE from 'three';
import type { ViewportMetrics } from '../hooks/useViewportTier.ts';
import {
  create3DECellCoinAssets,
  sample3DAnatomicalShark,
  evaluateArticulatedSharkPoint,
  create3DSharkHullRig,
  sample3DExtrudedMAS,
  sample3DMoneyBundle,
} from '../three/geometries.ts';
import {
  GlassWaterReflector,
  createCinematicAtmosphere3D,
} from '../three/GlassWaterReflector.ts';
import CenterHeroOverlay from './CenterHeroOverlay.tsx';

export interface Mas3DSceneHandle {
  captureCompositeSnapshot: () => HTMLCanvasElement | null;
}

interface Mas3DSceneProps {
  mode: 'landing' | 'hero';
  metrics: ViewportMetrics;
  active?: boolean;
  paused?: boolean;
  onStabilized?: () => void;
  onSceneClick?: (e: React.MouseEvent<HTMLDivElement> | { clientX: number; clientY: number }) => void;
}

type Stage =
  | 'INTEGRATE_LOGO'
  | 'THANOS_SNAP'
  | 'SHARK_CONTINUOUS_TO_MAS'
  | 'STABLE';

interface MainCoinParticle {
  // Dual-edge entry start
  startX: number;
  startY: number;
  startZ: number;
  // Target on 3D circular E-Cell hero medallion
  discX: number;
  discY: number;
  discZ: number;
  snapThreshold: number; // 0..1 Thanos wave sweep order
  snapped: boolean;
  submerged: boolean;
  // Live 3D position & velocity
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  // 3D coin rotation
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  baseScale: number;
  currentScale: number;
  // Target in monumental 3D extruded MAS
  tx: number;
  ty: number;
  tz: number;
  masTint: 'white' | 'sand' | 'lime' | 'gold';
  // Continuous shark-to-MAS release timing
  releaseT: number;
  releasedFromShark: boolean;
  releasePos: THREE.Vector3;
  energy: number;
  seed: number;
}

const COLOR_WHITE = new THREE.Color('#ffffff');
const COLOR_SAND = new THREE.Color('#e8d8b9');
const COLOR_LIME = new THREE.Color('#9eff1a');
const COLOR_GOLD = new THREE.Color('#f0d48a');
const COLOR_DARK_SHARK = new THREE.Color('#1a2634');
const COLOR_EYE_GLOW = new THREE.Color('#b6ff3b');

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const Mas3DScene = forwardRef<Mas3DSceneHandle, Mas3DSceneProps>(function Mas3DScene(
  { mode, metrics, active = true, paused = false, onStabilized, onSceneClick },
  ref
) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const forceRenderRef = useRef<(() => void) | null>(null);
  const masLogoImgRef = useRef<HTMLImageElement | null>(null);

  const [showCenterTitle, setShowCenterTitle] = useState(
    mode === 'hero' || metrics.reducedMotion
  );
  const [isStabilized, setIsStabilized] = useState(
    mode === 'hero' || metrics.reducedMotion
  );
  const hasCompletedIntroRef = useRef(mode === 'hero' || metrics.reducedMotion);

  const activeRef = useRef(active);
  activeRef.current = active;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const onStabilizedRef = useRef(onStabilized);
  onStabilizedRef.current = onStabilized;

  // Preload MAS logo image so composite glass-shatter snapshot captures it cleanly
  useEffect(() => {
    const img = new Image();
    img.src = '/mas-logo.png';
    img.onload = () => {
      masLogoImgRef.current = img;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    captureCompositeSnapshot: () => {
      // Force an immediate render into the backbuffer right before drawImage so we don't need preserveDrawingBuffer: true!
      forceRenderRef.current?.();
      const glCanvas = rendererRef.current?.domElement;
      if (!glCanvas) return null;

      const snap = document.createElement('canvas');
      snap.width = glCanvas.width;
      snap.height = glCanvas.height;
      const ctx = snap.getContext('2d');
      if (!ctx) return null;

      // 1. Draw live 3D WebGL frame (3D MAS + 3D Shark + 3D Money + 3D Glass Water Reflections)
      ctx.drawImage(glCanvas, 0, 0);

      // 2. Composite the center showcase typography & big MAS logo so they shatter into glass shards too!
      const dpr = glCanvas.width / Math.max(1, metrics.width);
      ctx.save();
      ctx.scale(dpr, dpr);

      const cx = metrics.width * 0.5;
      const cy = metrics.height * 0.5 - metrics.height * 0.12;

      let cursorY = cy - (metrics.width < 640 ? 58 : 84);

      if (mode === 'landing' && masLogoImgRef.current) {
        const logoH = metrics.width < 640 ? 64 : metrics.width < 1024 ? 96 : 122;
        const aspect =
          masLogoImgRef.current.naturalWidth /
          Math.max(1, masLogoImgRef.current.naturalHeight);
        const logoW = logoH * aspect;
        ctx.drawImage(
          masLogoImgRef.current,
          cx - logoW * 0.5,
          cursorY - logoH * 0.65,
          logoW,
          logoH
        );
        cursorY += logoH * 0.52;
      }

      // Line 1: Entrepreneurship Cell, IIT Kharagpur presents
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `500 ${metrics.width < 640 ? 11 : 13}px "JetBrains Mono", monospace`;
      ctx.fillStyle = '#e4d5b7';
      ctx.fillText('ENTREPRENEURSHIP CELL, IIT KHARAGPUR PRESENTS', cx, cursorY);

      // Line 2: Million At Stake + highlighter swatch behind "Million"
      const titlePx =
        metrics.width < 640 ? 30 : metrics.width < 1024 ? 48 : 66;
      cursorY += titlePx * 0.86;
      ctx.font = `800 ${titlePx}px "Syne", sans-serif`;
      const fullW = ctx.measureText('Million At Stake').width;
      const millionW = ctx.measureText('Million').width;
      const millionLeft = cx - fullW * 0.5;

      // Highlighter stroke on "Million"
      ctx.fillStyle = 'rgba(158, 255, 26, 0.28)';
      ctx.beginPath();
      ctx.roundRect(
        millionLeft - 8,
        cursorY - titlePx * 0.48,
        millionW + 16,
        titlePx * 0.92,
        8
      );
      ctx.fill();

      ctx.strokeStyle = '#9eff1a';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(millionLeft - 4, cursorY + titlePx * 0.48);
      ctx.lineTo(millionLeft + millionW + 6, cursorY + titlePx * 0.46);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.fillText('Million At Stake', cx, cursorY);

      // Line 3: The Shark Tank of Kharagpur
      cursorY += titlePx * 0.78;
      ctx.font = `500 ${metrics.width < 640 ? 13 : 17}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = 'rgba(228, 213, 183, 0.92)';
      ctx.fillText('THE SHARK TANK OF KHARAGPUR', cx, cursorY);

      ctx.restore();
      return snap;
    },
  }));

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let rafId: number | null = null;

    const W = metrics.width;
    const H = metrics.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.35);

    const renderer = new THREE.WebGLRenderer({
      antialias: dpr <= 1.25,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;
    renderer.setClearColor(0x05060a, 1);
    rendererRef.current = renderer;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const fov = 42;
    const camera = new THREE.PerspectiveCamera(fov, W / H, 0.1, 120);
    camera.position.set(0, 0.25, 16);
    camera.lookAt(0, -0.35, 0);

    const visibleWorldH = 2 * Math.tan(THREE.MathUtils.degToRad(fov * 0.5)) * 16;
    const visibleWorldW = visibleWorldH * (W / H);

    // Rich 3D Studio Lighting for metallic rims, 3D shark volume, teeth, and extruded MAS
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.25);
    keyLight.position.set(6, 9, 11);
    scene.add(keyLight);

    const limeRimLight = new THREE.DirectionalLight(0x9eff1a, 1.55);
    limeRimLight.position.set(-9, 5, -6);
    scene.add(limeRimLight);

    const goldFillLight = new THREE.PointLight(0xf0d48a, 1.9, 28);
    goldFillLight.position.set(0, 2.5, 6);
    scene.add(goldFillLight);

    // 1. Eye-catching 3D Atmospheric Background + Volumetric Bokeh Motes
    const atmosphere = createCinematicAtmosphere3D();
    scene.add(atmosphere.group);

    // 2. Invisible Glass-Like 3D Water Plane with Real-Time 3D Planar Mirror Reflection
    const glassWater = new GlassWaterReflector(
      metrics.waterYWorld,
      Math.floor(W * dpr),
      Math.floor(H * dpr)
    );
    scene.add(glassWater.mesh);

    // Subtle 3D Reflection Proxy Plane for the center title text so EVEN the title reflects faintly in the 3D water!
    const titleReflCanvas = document.createElement('canvas');
    titleReflCanvas.width = 1024;
    titleReflCanvas.height = 256;
    const tCtx = titleReflCanvas.getContext('2d')!;
    tCtx.clearRect(0, 0, 1024, 256);
    tCtx.textAlign = 'center';
    tCtx.font = '600 24px "JetBrains Mono", monospace';
    tCtx.fillStyle = 'rgba(228, 213, 183, 0.75)';
    tCtx.fillText('ENTREPRENEURSHIP CELL, IIT KHARAGPUR PRESENTS', 512, 58);
    tCtx.font = '800 84px "Syne", sans-serif';
    tCtx.fillStyle = '#9eff1a';
    tCtx.fillRect(140, 92, 315, 76);
    tCtx.fillStyle = '#ffffff';
    tCtx.fillText('Million At Stake', 512, 154);
    tCtx.font = '600 28px "Plus Jakarta Sans", sans-serif';
    tCtx.fillStyle = 'rgba(228, 213, 183, 0.85)';
    tCtx.fillText('THE SHARK TANK OF KHARAGPUR', 512, 215);

    const titleReflTex = new THREE.CanvasTexture(titleReflCanvas);
    const titleReflMat = new THREE.MeshBasicMaterial({
      map: titleReflTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const titleReflPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(visibleWorldW * 0.72, 10.5), 2.6),
      titleReflMat
    );
    // Only rendered during the mirror water reflection pass!
    titleReflPlane.position.set(0, 0.75, 0);
    titleReflPlane.visible = false;
    scene.add(titleReflPlane);

    // Pointer raycasting onto Z=0 plane for 3D MAS hover scatter & subtle 3D parallax
    const pointerWorld = {
      x: 9999,
      y: 9999,
      vx: 0,
      vy: 0,
      ndcX: 0,
      ndcY: 0,
      active: false,
    };
    const raycaster = new THREE.Raycaster();
    const zZeroPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const hitVec = new THREE.Vector3();

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      pointerWorld.ndcX = nx;
      pointerWorld.ndcY = ny;

      raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
      if (raycaster.ray.intersectPlane(zZeroPlane, hitVec)) {
        if (pointerWorld.active) {
          pointerWorld.vx = hitVec.x - pointerWorld.x;
          pointerWorld.vy = hitVec.y - pointerWorld.y;
        }
        pointerWorld.x = hitVec.x;
        pointerWorld.y = hitVec.y;
        pointerWorld.active = true;
      }
    };

    const onPointerMove = (e: PointerEvent) => updatePointer(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        updatePointer(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    const onPointerLeave = () => {
      pointerWorld.active = false;
      pointerWorld.x = 9999;
      pointerWorld.y = 9999;
      pointerWorld.ndcX = 0;
      pointerWorld.ndcY = 0;
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointermove', onPointerMove, { passive: true });
    domEl.addEventListener('pointerdown', onPointerMove, { passive: true });
    domEl.addEventListener('pointerleave', onPointerLeave, { passive: true });
    domEl.addEventListener('touchmove', onTouchMove, { passive: true });
    domEl.addEventListener('touchend', onPointerLeave, { passive: true });

    // Load trimmed circular E-Cell texture & boot 3D Instanced meshes
    const texLoader = new THREE.TextureLoader();
    let cleanupAssets: (() => void) | null = null;

    texLoader.load('/ecell-logo-circle.png', (logoTex) => {
      if (disposed) {
        logoTex.dispose();
        return;
      }

      const {
        coinGeo,
        coinMaterial,
        atlasTex,
        heroGroup,
        heroMaterials,
      } = create3DECellCoinAssets(logoTex);

      forceRenderRef.current = () => {
        renderer.render(scene, camera);
      };

      // Large 3D Hero Medallion (visible once dual-edge particles integrate, dissolves smoothly during Thanos snap)
      const medR = metrics.medallionRadiusWorld;
      heroGroup.scale.set(medR, medR, medR);
      heroGroup.position.set(0, 0.45, 0);
      heroGroup.visible = false;
      scene.add(heroGroup);

      // Sample Monumental 3D Extruded MAS targets
      const masTargets = sample3DExtrudedMAS({
        totalCount: metrics.particleCount,
        worldSpanX: metrics.masScaleWorld,
        centerYWorld: metrics.masYWorld,
        extrudeDepth: metrics.masDepthWorld,
      });

      const mainCount = masTargets.length;
      const introSharkPts = sample3DAnatomicalShark(mainCount);
      const recurringSharkPts = sample3DAnatomicalShark(metrics.sharkParticleCount);
      const moneyBundlePts = sample3DMoneyBundle(metrics.moneyParticleCount);

      // InstancedMesh 1: Main 3D E-Cell Coins (1 single GPU draw call!)
      const masGroup = new THREE.Group();
      scene.add(masGroup);

      const mainInstanced = new THREE.InstancedMesh(coinGeo, coinMaterial, mainCount);
      mainInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      masGroup.add(mainInstanced);

      // InstancedMesh 2: Recurring Jumping 3D Shark Particle Coat (1 single GPU draw call!)
      const sharkInstanced = new THREE.InstancedMesh(
        coinGeo,
        coinMaterial,
        recurringSharkPts.length
      );
      sharkInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      sharkInstanced.visible = false;
      scene.add(sharkInstanced);

      // Sculpted 3D Anatomical Shark Inner Hull
      const sharkHull = create3DSharkHullRig();
      sharkHull.root.visible = false;
      scene.add(sharkHull.root);

      // InstancedMesh 3: Thrown 3D Bundle of Money + Bite Cash-Burst Coins (1 single GPU draw call!)
      const moneyInstanced = new THREE.InstancedMesh(
        coinGeo,
        coinMaterial,
        moneyBundlePts.length
      );
      moneyInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      moneyInstanced.visible = false;
      scene.add(moneyInstanced);

      const startImmediatelyStable =
        mode === 'hero' || metrics.reducedMotion || hasCompletedIntroRef.current;
      let stage: Stage = startImmediatelyStable ? 'STABLE' : 'INTEGRATE_LOGO';
      let stageTime = 0;
      let globalTime = 0;
      let titleShownNotified = startImmediatelyStable;
      let stableNotified = startImmediatelyStable;
      let hadColorEnergyLastFrame = true;

      // Initialize Main 3D Particle States
      const particles: MainCoinParticle[] = new Array(mainCount);
      const coinBaseRadius =
        metrics.tier === 'mobile' ? 0.082 : metrics.tier === 'tablet' ? 0.094 : 0.104;

      const initDummy = new THREE.Object3D();

      for (let i = 0; i < mainCount; i++) {
        const tgt = masTargets[i];
        // Position on 3D circular hero medallion disc
        const rNorm = Math.sqrt((i + 0.5) / mainCount);
        const goldenAngle = i * 2.39996323;
        const dx = Math.cos(goldenAngle) * rNorm * medR * 0.96;
        const dy = 0.45 + Math.sin(goldenAngle) * rNorm * medR * 0.96;
        const dz = (Math.random() - 0.5) * 0.16;

        // Half come from LEFT edge (-X), rest come from RIGHT edge (+X)!
        const fromLeft = i % 2 === 0;
        const edgeX =
          (fromLeft ? -1 : 1) * (visibleWorldW * 0.58 + Math.random() * 3.5);
        const edgeY = 0.45 + (Math.random() - 0.5) * visibleWorldH * 0.68;
        const edgeZ = (Math.random() - 0.5) * 4.5;

        // Thanos snap diagonal wave order: sweeps smoothly from bottom-left to top-right with organic curl
        const rawSnap =
          (dx / Math.max(0.1, medR) + 1) * 0.34 +
          ((dy - 0.45) / Math.max(0.1, medR) + 1) * 0.16 +
          Math.random() * 0.14;

        const initX = startImmediatelyStable ? tgt.x : edgeX;
        const initY = startImmediatelyStable ? tgt.y : edgeY;
        const initZ = startImmediatelyStable ? tgt.z : edgeZ;
        const initRx = startImmediatelyStable ? 0 : Math.random() * Math.PI * 2;
        const initRy = startImmediatelyStable ? 0 : Math.random() * Math.PI * 2;
        const initRz = startImmediatelyStable ? 0 : Math.random() * Math.PI * 2;
        const initScale = startImmediatelyStable
          ? coinBaseRadius * (tgt.isSideWall ? 0.92 : 1.05)
          : coinBaseRadius;

        particles[i] = {
          startX: edgeX,
          startY: edgeY,
          startZ: edgeZ,
          discX: dx,
          discY: dy,
          discZ: dz,
          snapThreshold: Math.max(0.02, Math.min(0.98, rawSnap)),
          snapped: false,
          submerged: false,
          x: initX,
          y: initY,
          z: initZ,
          vx: 0,
          vy: 0,
          vz: 0,
          rx: initRx,
          ry: initRy,
          rz: initRz,
          vrx: (Math.random() - 0.5) * 4.5,
          vry: (Math.random() - 0.5) * 5.2,
          vrz: (Math.random() - 0.5) * 3.5,
          baseScale: coinBaseRadius * (tgt.isSideWall ? 0.92 : 1.05),
          currentScale: initScale,
          tx: tgt.x,
          ty: tgt.y,
          tz: tgt.z,
          masTint: tgt.tint,
          releaseT: 0.04 + tgt.disintegrationOrder * 0.88,
          releasedFromShark: startImmediatelyStable,
          releasePos: new THREE.Vector3(),
          energy: 0,
          seed: Math.random() * Math.PI * 2,
        };

        initDummy.position.set(initX, initY, initZ);
        initDummy.rotation.set(initRx, initRy, initRz);
        initDummy.scale.set(initScale, initScale, initScale);
        initDummy.updateMatrix();
        mainInstanced.setMatrixAt(i, initDummy.matrix);

        const c =
          tgt.tint === 'lime'
            ? COLOR_LIME
            : tgt.tint === 'gold'
            ? COLOR_GOLD
            : tgt.tint === 'sand'
            ? COLOR_SAND
            : COLOR_WHITE;
        mainInstanced.setColorAt(i, startImmediatelyStable ? c : COLOR_WHITE);
      }
      mainInstanced.instanceMatrix.needsUpdate = true;
      if (mainInstanced.instanceColor) mainInstanced.instanceColor.needsUpdate = true;

      // Color Recurring 3D Shark particles (eyes, sharp white teeth, dorsal/side fins, body)
      for (let i = 0; i < recurringSharkPts.length; i++) {
        const sp = recurringSharkPts[i];
        const col =
          sp.tint === 'eyeGlow'
            ? COLOR_EYE_GLOW
            : sp.tint === 'dark'
            ? COLOR_DARK_SHARK
            : sp.tint === 'lime'
            ? COLOR_LIME
            : sp.tint === 'sand'
            ? COLOR_SAND
            : COLOR_WHITE;
        sharkInstanced.setColorAt(i, col);
      }
      if (sharkInstanced.instanceColor) sharkInstanced.instanceColor.needsUpdate = true;

      // Color 3D Money Bundle particles (Lime-Green currency notes + Pure-White/Gold strap!)
      const moneyBurstVelocities = moneyBundlePts.map(() => new THREE.Vector3());
      const moneyWorldPos = moneyBundlePts.map(() => new THREE.Vector3());
      for (let i = 0; i < moneyBundlePts.length; i++) {
        const mp = moneyBundlePts[i];
        const col = mp.isBand
          ? i % 2 === 0
            ? COLOR_GOLD
            : COLOR_WHITE
          : i % 5 === 0
          ? COLOR_SAND
          : COLOR_LIME;
        moneyInstanced.setColorAt(i, col);
      }
      if (moneyInstanced.instanceColor) moneyInstanced.instanceColor.needsUpdate = true;

      // Recurring Shark + Opposite-Side Thrown Money Bundle Controller
      const huntState = {
        active: false,
        cooldown: startImmediatelyStable ? 0.65 : 1.35,
        direction: 1 as 1 | -1, // 1: Shark Left->Right (Money thrown Right->Left), -1: reversed
        t: 0,
        duration: metrics.tier === 'mobile' ? 2.25 : 2.55,
        eatT: 0.48, // Randomized every single jump!
        prevEatT: 0.5,
        apexY: 1.55,
        eaten: false,
        breachRippled: false,
        plungeRippled: false,
        eatWorldPos: new THREE.Vector3(),
      };

      const dummy = new THREE.Object3D();
      const tmpQuat = new THREE.Quaternion();
      const tmpEuler = new THREE.Euler();

      const evalSharkArc = (
        t: number,
        dir: 1 | -1,
        spanHalfX: number,
        startY: number,
        apexY: number
      ) => {
        const startX = -dir * spanHalfX;
        const endX = dir * spanHalfX;
        const x = startX + (endX - startX) * t;
        const fourH = apexY - startY;
        const y = startY + fourH * 4 * t * (1 - t);
        // Subtle 3D Z-arc toward viewer mid-jump so 3D side pectoral fins, eye, and jaws shine in perspective!
        const z = Math.sin(t * Math.PI) * 1.15;
        const dx = endX - startX;
        const dy = fourH * 4 * (1 - 2 * t);
        const dz = Math.cos(t * Math.PI) * Math.PI * 1.15;
        return { x, y, z, dx, dy, dz };
      };

      let lastNow = performance.now();

      const animate = (now: number) => {
        if (disposed) return;
        rafId = requestAnimationFrame(animate);

        const rawDt = (now - lastNow) / 1000;
        lastNow = now;
        if (!activeRef.current || pausedRef.current) return;

        const dt = Math.min(0.035, Math.max(0.001, rawDt));
        globalTime += dt;
        stageTime += dt;

        let eventGlow = 0.2;
        let focusX = 0;
        let focusY = 0;

        // ====================================================================
        // STAGE 1: Dual-Edge Small 3D Logo Particles -> Smooth 3D Medallion Integration
        // ====================================================================
        if (stage === 'INTEGRATE_LOGO') {
          const integrateDur = 1.65;
          const showcaseDur = 0.65;
          const totalDur = integrateDur + showcaseDur;
          const p = Math.min(1, stageTime / integrateDur);

          eventGlow = 0.25 + p * 0.45;

          for (let i = 0; i < mainCount; i++) {
            const pt = particles[i];
            // Stagger arrival slightly for organic fluid stream from left & right edges
            const delay = (i % 40) * 0.007;
            const localP = Math.max(0, Math.min(1, (p - delay) / (1 - delay)));
            const ease = 1 - Math.pow(1 - localP, 3);

            // Graceful 3D spiral arc inward from left & right screen edges
            const arcCurve = Math.sin(localP * Math.PI);
            const sideSign = i % 2 === 0 ? -1 : 1;

            pt.x = THREE.MathUtils.lerp(pt.startX, pt.discX, ease);
            pt.y =
              THREE.MathUtils.lerp(pt.startY, pt.discY, ease) +
              arcCurve * sideSign * 0.65;
            pt.z =
              THREE.MathUtils.lerp(pt.startZ, pt.discZ, ease) +
              arcCurve * 1.6 * Math.sin(pt.seed);

            // Spin in 3D while flying in, aligning flat (+Z) as they lock into the 3D medallion!
            pt.rx = (1 - ease) * (pt.rx + pt.vrx * dt);
            pt.ry = (1 - ease) * (pt.ry + pt.vry * dt);
            pt.rz = (1 - ease) * (pt.rz + pt.vrz * dt);

            // Fade down individual coin scale smoothly as the solid 3D beveled medallion crystallizes
            const solidCrossfade = smoothstep(0.76, 1.0, p);
            const s = pt.baseScale * (1 - solidCrossfade * 0.95);

            dummy.position.set(pt.x, pt.y, pt.z);
            dummy.rotation.set(pt.rx, pt.ry, pt.rz);
            dummy.scale.set(s, s, s);
            dummy.updateMatrix();
            mainInstanced.setMatrixAt(i, dummy.matrix);
          }
          mainInstanced.instanceMatrix.needsUpdate = true;

          // Crystallize & showcase gleaming 3D Beveled E-Cell Medallion
          if (p > 0.68) {
            heroGroup.visible = true;
            const medEase = smoothstep(0.68, 0.98, p);
            const s = medR * (0.92 + 0.08 * medEase);
            heroGroup.scale.set(s, s, s);
            // Smooth 3D showcase tilt so beveled metallic thickness gleams in light & water reflection!
            heroGroup.rotation.y = Math.sin(stageTime * 2.2) * 0.36;
            heroGroup.rotation.x = Math.cos(stageTime * 1.7) * 0.14;
          }

          if (stageTime >= totalDur) {
            stage = 'THANOS_SNAP';
            stageTime = 0;
          }
        }

        // ====================================================================
        // STAGE 2: Smooth Thanos-Snap Disintegration Wave (NO Bomb!) -> Fall into 3D Glass Water
        // ====================================================================
        else if (stage === 'THANOS_SNAP') {
          const waveSweepDur = 1.35;
          const waveFront = (stageTime / waveSweepDur) * 1.15;
          let activeAboveWater = 0;

          eventGlow = 0.42;

          // Progressive 3D medallion dissolve as Thanos wave sweeps across it
          if (waveFront < 1.05) {
            heroGroup.visible = true;
            const remain = Math.max(0.001, 1 - smoothstep(0.08, 0.95, waveFront));
            heroGroup.rotation.y = Math.sin((stageTime + 2.3) * 2.2) * 0.32;
            heroGroup.scale.set(medR * remain, medR * remain, medR * remain);
            heroGroup.position.x = (1 - remain) * 0.38;
          } else {
            heroGroup.visible = false;
          }

          const rotMat = new THREE.Matrix4().makeRotationFromEuler(heroGroup.rotation);
          const tmpV = new THREE.Vector3();

          for (let i = 0; i < mainCount; i++) {
            const pt = particles[i];

            if (!pt.snapped) {
              if (waveFront >= pt.snapThreshold) {
                // Smooth Thanos-snap peel-off: gentle curl drift + gravity (NO explosive bomb!)
                pt.snapped = true;
                tmpV.set(pt.discX, pt.discY - 0.45, pt.discZ).applyMatrix4(rotMat);
                pt.x = tmpV.x;
                pt.y = tmpV.y + 0.45;
                pt.z = tmpV.z;

                // Soft organic wind-curl peel off to the upper-right before gravity takes over smoothly
                pt.vx = 0.55 + Math.sin(pt.seed) * 0.85;
                pt.vy = 0.45 + Math.random() * 0.65;
                pt.vz = (Math.random() - 0.5) * 1.35;
                pt.currentScale = pt.baseScale * 1.08;
              } else {
                // Still part of intact portion of the 3D medallion waiting for the Thanos wave
                tmpV.set(pt.discX, pt.discY - 0.45, pt.discZ).applyMatrix4(rotMat);
                pt.x = tmpV.x;
                pt.y = tmpV.y + 0.45;
                pt.z = tmpV.z;
                pt.currentScale = pt.baseScale * 0.92;
                activeAboveWater++;
              }
            } else if (!pt.submerged) {
              // Gentle curl turbulence + smooth 3D gravity fall into the reflective glass water!
              pt.vx += Math.cos(globalTime * 2.6 + pt.seed) * 0.85 * dt;
              pt.vz += Math.sin(globalTime * 2.2 + pt.seed) * 0.75 * dt;
              pt.vy -= 9.6 * dt; // Smooth 3D gravity

              pt.x += pt.vx * dt;
              pt.y += pt.vy * dt;
              pt.z += pt.vz * dt;

              // Real 3D coin tumble catching directional lights & reflecting in water!
              pt.rx += pt.vrx * dt;
              pt.ry += pt.vry * dt;
              pt.rz += pt.vrz * dt;

              if (pt.y <= metrics.waterYWorld) {
                pt.submerged = true;
                if (Math.random() < 0.09) {
                  glassWater.addRipple(pt.x, pt.z, globalTime, 0.42);
                }
              } else {
                activeAboveWater++;
              }
            } else {
              // Dissolve smoothly beneath the glass water plane
              pt.y -= 1.8 * dt;
              pt.currentScale = Math.max(0, pt.currentScale - dt * 0.25);
            }

            dummy.position.set(pt.x, pt.y, pt.z);
            dummy.rotation.set(pt.rx, pt.ry, pt.rz);
            dummy.scale.set(pt.currentScale, pt.currentScale, pt.currentScale);
            dummy.updateMatrix();
            mainInstanced.setMatrixAt(i, dummy.matrix);
          }
          mainInstanced.instanceMatrix.needsUpdate = true;

          if ((activeAboveWater === 0 && stageTime > 1.8) || stageTime > 3.15) {
            heroGroup.visible = false;
            stage = 'SHARK_CONTINUOUS_TO_MAS';
            stageTime = 0;
            // Breach ripple on left end of glass water
            glassWater.addRipple(-visibleWorldW * 0.4, 0.2, globalTime, 1.15);
          }
        }

        // ====================================================================
        // STAGE 3: 3D Anatomical Shark Continuous & Smooth Disintegration into Giant 3D MAS
        // ====================================================================
        else if (stage === 'SHARK_CONTINUOUS_TO_MAS') {
          const flightDuration = metrics.tier === 'mobile' ? 2.65 : 2.95;
          const jumpT = Math.min(1, stageTime / flightDuration);
          const spanHalfX = visibleWorldW * 0.42;
          const arc = evalSharkArc(
            jumpT,
            1,
            spanHalfX,
            metrics.waterYWorld - 0.35,
            1.65
          );

          focusX = arc.x / Math.max(1, visibleWorldW * 0.5);
          focusY = arc.y / 5;
          eventGlow = 0.55;

          // Orient 3D shark tangentially along its 3D trajectory + slight 3D yaw toward camera so eye, teeth, jaws, & both side fins show clearly!
          const pitch = Math.atan2(arc.dy, Math.abs(arc.dx));
          const yaw = -0.22 * Math.sin(jumpT * Math.PI);
          tmpEuler.set(0.08 * Math.sin(jumpT * Math.PI), yaw, pitch);
          tmpQuat.setFromEuler(tmpEuler);

          // Inner 3D anatomical shark hull leads the leap and smoothly dissolves continuously from start to end!
          const hullRemain = 1 - smoothstep(0.18, 0.92, jumpT);
          if (hullRemain > 0.03 && arc.y > metrics.waterYWorld - 0.4) {
            sharkHull.root.visible = true;
            sharkHull.root.position.set(arc.x, arc.y, arc.z);
            sharkHull.root.quaternion.copy(tmpQuat);
            const hs = metrics.sharkScaleWorld * (0.45 + 0.55 * Math.pow(hullRemain, 0.45));
            sharkHull.root.scale.set(hs, hs, hs);
            sharkHull.tailPivot.rotation.y = Math.sin(globalTime * 13) * 0.32;
            sharkHull.jawPivot.rotation.z = -(0.22 + 0.14 * Math.sin(jumpT * Math.PI * 2));
          } else {
            sharkHull.root.visible = false;
          }

          const localVec = new THREE.Vector3();

          for (let i = 0; i < mainCount; i++) {
            const pt = particles[i];
            const sharkSample = introSharkPts[i % introSharkPts.length];

            if (!pt.releasedFromShark && jumpT < pt.releaseT) {
              // Riding on the live 3D articulated Great White Shark (with open jaws, teeth, eyes, side fins!)
              const art = evaluateArticulatedSharkPoint(
                sharkSample,
                metrics.sharkScaleWorld,
                0.28,
                globalTime,
                1
              );
              localVec.set(art.x, art.y, art.z).applyQuaternion(tmpQuat);
              pt.x = arc.x + localVec.x;
              pt.y = Math.max(metrics.waterYWorld - 0.15, arc.y + localVec.y);
              pt.z = arc.z + localVec.z;

              // Face coins slightly outward along 3D shark body
              pt.rx = localVec.y * 0.4;
              pt.ry = yaw + localVec.z * 0.5;
              pt.rz = pitch;
              pt.currentScale = pt.baseScale * sharkSample.scaleMul;

              // Color according to 3D shark anatomy while attached
              const sCol =
                sharkSample.tint === 'eyeGlow'
                  ? COLOR_EYE_GLOW
                  : sharkSample.tint === 'dark'
                  ? COLOR_DARK_SHARK
                  : sharkSample.tint === 'lime'
                  ? COLOR_LIME
                  : sharkSample.tint === 'sand'
                  ? COLOR_SAND
                  : COLOR_WHITE;
              mainInstanced.setColorAt(i, sCol);
            } else {
              // Continuous smooth disintegration stream directly from moving shark into 3D extruded MAS!
              if (!pt.releasedFromShark) {
                pt.releasedFromShark = true;
                const art = evaluateArticulatedSharkPoint(
                  sharkSample,
                  metrics.sharkScaleWorld,
                  0.28,
                  globalTime,
                  1
                );
                localVec.set(art.x, art.y, art.z).applyQuaternion(tmpQuat);
                pt.x = arc.x + localVec.x;
                pt.y = arc.y + localVec.y;
                pt.z = arc.z + localVec.z;
                pt.releasePos.set(pt.x, pt.y, pt.z);
                pt.vx = arc.dx * 0.14;
                pt.vy = arc.dy * 0.12 + 0.65;
                pt.vz = (Math.random() - 0.5) * 1.1;
              }

              // Smooth spring-guided convergence into monumental 3D MAS target (tx, ty, tz)
              const springK = 14.5;
              const damp = Math.pow(0.83, dt * 60);
              pt.vx = (pt.vx + (pt.tx - pt.x) * springK * dt) * damp;
              pt.vy = (pt.vy + (pt.ty - pt.y) * springK * dt) * damp;
              pt.vz = (pt.vz + (pt.tz - pt.z) * springK * dt) * damp;

              pt.x += pt.vx * dt;
              pt.y += pt.vy * dt;
              pt.z += pt.vz * dt;

              // Settle 3D coin orientation cleanly to showcase 3D medallion faces & beveled rims
              pt.rx *= Math.pow(0.88, dt * 60);
              pt.ry *= Math.pow(0.88, dt * 60);
              pt.rz *= Math.pow(0.88, dt * 60);
              pt.currentScale += (pt.baseScale - pt.currentScale) * 0.15;

              const mCol =
                pt.masTint === 'lime'
                  ? COLOR_LIME
                  : pt.masTint === 'gold'
                  ? COLOR_GOLD
                  : pt.masTint === 'sand'
                  ? COLOR_SAND
                  : COLOR_WHITE;
              mainInstanced.setColorAt(i, mCol);
            }

            const clipUnderWater = pt.y < metrics.waterYWorld ? 0 : pt.currentScale;
            dummy.position.set(pt.x, pt.y, pt.z);
            dummy.rotation.set(pt.rx, pt.ry, pt.rz);
            dummy.scale.set(clipUnderWater, clipUnderWater, clipUnderWater);
            dummy.updateMatrix();
            mainInstanced.setMatrixAt(i, dummy.matrix);
          }

          mainInstanced.instanceMatrix.needsUpdate = true;
          if (mainInstanced.instanceColor) mainInstanced.instanceColor.needsUpdate = true;

          // Once continuous shark disintegration completes and 3D MAS settles -> enter STABLE showcase!
          if (stageTime >= flightDuration + 0.55) {
            sharkHull.root.visible = false;
            stage = 'STABLE';
            stageTime = 0;
            if (!titleShownNotified) {
              titleShownNotified = true;
              setShowCenterTitle(true);
            }
            if (!stableNotified) {
              stableNotified = true;
              hasCompletedIntroRef.current = true;
              setIsStabilized(true);
              onStabilizedRef.current?.();
            }
          }
        }

        // ====================================================================
        // STAGE 4: Stabilized Monumental 3D MAS + 3D Shark Eating Thrown 3D Money Bundles!
        // ====================================================================
        else if (stage === 'STABLE') {
          // Subtle 3D parallax tilt on the monumental 3D extruded MAS monument
          const targetRotY = pointerWorld.active ? pointerWorld.ndcX * 0.14 : Math.sin(globalTime * 0.6) * 0.045;
          const targetRotX = pointerWorld.active ? -pointerWorld.ndcY * 0.08 : 0;
          masGroup.rotation.y += (targetRotY - masGroup.rotation.y) * 0.08;
          masGroup.rotation.x += (targetRotX - masGroup.rotation.x) * 0.08;

          const scatterRadius = metrics.tier === 'mobile' ? 1.05 : 1.45;
          let scatterSum = 0;
          let maxMotionSq = 0;
          let maxEnergy = 0;

          for (let i = 0; i < mainCount; i++) {
            const pt = particles[i];

            const dx = pt.tx - pt.x;
            const dy = pt.ty - pt.y;
            const dz = pt.tz - pt.z;

            // Fast early-out for completely settled resting coins when cursor is inactive!
            const distToTargetSq = dx * dx + dy * dy + dz * dz;
            const velSq = pt.vx * pt.vx + pt.vy * pt.vy + pt.vz * pt.vz;

            if (!pointerWorld.active && distToTargetSq < 0.000004 && velSq < 0.00001 && pt.energy < 0.005) {
              continue;
            }

            pt.vx += dx * 18.5 * dt;
            pt.vy += dy * 18.5 * dt;
            pt.vz += dz * 18.5 * dt;

            // 3D Hover / Touch Shatter & Scatter Effect on 3D MAS!
            if (pointerWorld.active) {
              const pdx = pt.x - pointerWorld.x;
              const pdy = pt.y - pointerWorld.y;
              const distSq = pdx * pdx + pdy * pdy;
              if (distSq < scatterRadius * scatterRadius && distSq > 0.0001) {
                const dist = Math.sqrt(distSq);
                const f = Math.pow(1 - dist / scatterRadius, 1.6);
                const nx = pdx / dist;
                const ny = pdy / dist;
                const push = 24.0 * f * dt;
                pt.vx += (nx - ny * 0.35) * push + pointerWorld.vx * 8 * f;
                pt.vy += (ny + nx * 0.35) * push + pointerWorld.vy * 8 * f;
                pt.vz += Math.sin(pt.seed * 3) * 18.0 * f * dt;
                pt.vrx += (Math.random() - 0.5) * 14 * f * dt;
                pt.vry += (Math.random() - 0.5) * 14 * f * dt;
                pt.energy = Math.min(1, pt.energy + f * 0.55);
                scatterSum += f;
              }
            }

            const damp = Math.pow(0.81, dt * 60);
            pt.vx *= damp;
            pt.vy *= damp;
            pt.vz *= damp;

            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.z += pt.vz * dt;

            maxMotionSq = Math.max(maxMotionSq, distToTargetSq + velSq);

            if (pt.energy > 0.03) {
              pt.rx += pt.vrx * dt * pt.energy * 2.5;
              pt.ry += pt.vry * dt * pt.energy * 2.5;
            } else {
              pt.rx *= Math.pow(0.86, dt * 60);
              pt.ry *= Math.pow(0.86, dt * 60);
              pt.rz *= Math.pow(0.86, dt * 60);
            }
            pt.energy *= Math.pow(0.16, dt);
            if (pt.energy > maxEnergy) maxEnergy = pt.energy;

            const s = pt.baseScale * (1 + pt.energy * 0.32);
            dummy.position.set(pt.x, pt.y, pt.z);
            dummy.rotation.set(pt.rx, pt.ry, pt.rz);
            dummy.scale.set(s, s, s);
            dummy.updateMatrix();
            mainInstanced.setMatrixAt(i, dummy.matrix);

            if (hadColorEnergyLastFrame || pt.energy > 0.02) {
              if (pt.energy > 0.25) {
                mainInstanced.setColorAt(i, COLOR_LIME);
              } else {
                const baseC =
                  pt.masTint === 'lime'
                    ? COLOR_LIME
                    : pt.masTint === 'gold'
                    ? COLOR_GOLD
                    : pt.masTint === 'sand'
                    ? COLOR_SAND
                    : COLOR_WHITE;
                mainInstanced.setColorAt(i, baseC);
              }
            }
          }

          if (maxMotionSq > 0 || pointerWorld.active) {
            mainInstanced.instanceMatrix.needsUpdate = true;
          }
          if ((hadColorEnergyLastFrame || maxEnergy > 0.02) && mainInstanced.instanceColor) {
            mainInstanced.instanceColor.needsUpdate = true;
          }
          hadColorEnergyLastFrame = maxEnergy > 0.02;

          // ------------------------------------------------------------------
          // Recurring 3D Shark Jumping Over MAS + Opposite-Side Thrown 3D Money Bundle + Randomized Mid-Air Eating!
          // ------------------------------------------------------------------
          if (!huntState.active) {
            huntState.cooldown -= dt;
            sharkInstanced.visible = false;
            sharkHull.root.visible = false;
            moneyInstanced.visible = false;

            if (huntState.cooldown <= 0) {
              huntState.active = true;
              huntState.t = 0;
              huntState.eaten = false;
              huntState.breachRippled = false;
              huntState.plungeRippled = false;

              // Pick a NEW randomized interception point eatT in [0.30, 0.70] every jump (not always in the middle!)
              let candidateEatT = 0.3 + Math.random() * 0.4;
              if (Math.abs(candidateEatT - huntState.prevEatT) < 0.13) {
                candidateEatT =
                  candidateEatT < 0.5
                    ? Math.min(0.7, candidateEatT + 0.22)
                    : Math.max(0.3, candidateEatT - 0.22);
              }
              huntState.eatT = candidateEatT;
              huntState.prevEatT = candidateEatT;
              huntState.apexY =
                metrics.tier === 'mobile'
                  ? 0.55 + Math.random() * 0.65
                  : 0.85 + Math.random() * 0.85;
            }
          } else {
            huntState.t += dt / huntState.duration;
            const t = huntState.t;
            const spanHalfX = visibleWorldW * 0.44;
            const startY = metrics.waterYWorld - 0.55;

            if (!huntState.breachRippled && t >= 0.02) {
              huntState.breachRippled = true;
              glassWater.addRipple(-huntState.direction * spanHalfX * 0.88, 0.25, globalTime, 1.1);
            }
            if (!huntState.plungeRippled && t >= 0.94) {
              huntState.plungeRippled = true;
              glassWater.addRipple(huntState.direction * spanHalfX * 0.88, 0.25, globalTime, 1.15);
            }

            if (t >= 1.04) {
              huntState.active = false;
              huntState.cooldown = 2.0; // Every 2 seconds alternating ends!
              huntState.direction = (huntState.direction * -1) as 1 | -1;
              sharkInstanced.visible = false;
              sharkHull.root.visible = false;
              moneyInstanced.visible = false;
            } else {
              const clampedT = Math.min(1, t);
              const arc = evalSharkArc(
                clampedT,
                huntState.direction,
                spanHalfX,
                startY,
                huntState.apexY
              );

              // Dynamic Eating Jaw Choreography around huntState.eatT!
              // 1) Anticipation (eatT - 0.17 -> eatT): jaws open wide (0 -> 1.0)
              // 2) Bite Snap (eatT -> eatT + 0.065): jaws slam shut (1.0 -> 0.0) + predatory head roll & surge!
              let jawOpen = 0.15;
              let biteRoll = 0;
              let biteScaleBoost = 1.0;

              const dtEat = t - huntState.eatT;
              if (dtEat >= -0.18 && dtEat < 0) {
                const openP = smoothstep(-0.18, -0.015, dtEat);
                jawOpen = 0.15 + openP * 0.88;
                biteScaleBoost = 1.0 + openP * 0.05;
              } else if (dtEat >= 0 && dtEat < 0.18) {
                // CHOMP! Snappy jaw slam + predatory shake!
                const snapP = Math.min(1, dtEat / 0.06);
                jawOpen = (1 - snapP) * 0.95;
                biteRoll = Math.sin(dtEat * 52) * 0.26 * (1 - dtEat / 0.18);
                biteScaleBoost = 1.0 + 0.09 * Math.sin((1 - dtEat / 0.18) * Math.PI);
              }

              const pitch = Math.atan2(arc.dy, Math.abs(arc.dx));
              // Face slightly toward viewer (+Z) so side pectoral fins, open jaws, white teeth, and glowing eyes read clearly!
              const yaw = huntState.direction === 1 ? -0.24 : 0.24;
              tmpEuler.set(
                biteRoll,
                yaw,
                huntState.direction === 1 ? pitch : -pitch
              );
              tmpQuat.setFromEuler(tmpEuler);

              const sScale = metrics.sharkScaleWorld * 0.78 * biteScaleBoost;

              // Update 3D Anatomical Inner Shark Hull
              if (arc.y > metrics.waterYWorld - 0.55) {
                sharkHull.root.visible = true;
                sharkHull.root.position.set(arc.x, arc.y, arc.z);
                sharkHull.root.quaternion.copy(tmpQuat);
                // Flip X of hull when jumping Right->Left so snout faces -X and dorsal fin stays UP (+Y)!
                sharkHull.root.scale.set(
                  sScale * huntState.direction,
                  sScale,
                  sScale
                );
                sharkHull.jawPivot.rotation.z = -(0.16 + jawOpen * 0.62);
                sharkHull.tailPivot.rotation.y = Math.sin(globalTime * 14) * 0.34;
              } else {
                sharkHull.root.visible = false;
              }

              // Update 3D Shark Particle Coat
              sharkInstanced.visible = true;
              const localP = new THREE.Vector3();
              for (let i = 0; i < recurringSharkPts.length; i++) {
                const sp = recurringSharkPts[i];
                const art = evaluateArticulatedSharkPoint(
                  sp,
                  sScale,
                  jawOpen,
                  globalTime,
                  huntState.direction
                );
                localP.set(art.x, art.y, art.z).applyQuaternion(tmpQuat);
                const wx = arc.x + localP.x;
                const wy = arc.y + localP.y;
                const wz = arc.z + localP.z;

                const visScale =
                  wy < metrics.waterYWorld
                    ? 0
                    : coinBaseRadius * 0.88 * sp.scaleMul;
                dummy.position.set(wx, wy, wz);
                dummy.quaternion.copy(tmpQuat);
                dummy.scale.set(visScale, visScale, visScale);
                dummy.updateMatrix();
                sharkInstanced.setMatrixAt(i, dummy.matrix);
              }
              sharkInstanced.instanceMatrix.needsUpdate = true;

              // Compute exact 3D world position of the Shark's Mouth at t = eatT so the thrown 3D money bundle lands straight inside the jaws!
              const eatArc = evalSharkArc(
                huntState.eatT,
                huntState.direction,
                spanHalfX,
                startY,
                huntState.apexY
              );
              const eatPitch = Math.atan2(eatArc.dy, Math.abs(eatArc.dx));
              const mouthOffsetLocal = new THREE.Vector3(
                0.38 * sScale * huntState.direction,
                -0.025 * sScale,
                0
              );
              const eatEuler = new THREE.Euler(
                0,
                yaw,
                huntState.direction === 1 ? eatPitch : -eatPitch
              );
              mouthOffsetLocal.applyEuler(eatEuler);
              const targetMouthPos = new THREE.Vector3(
                eatArc.x + mouthOffsetLocal.x,
                eatArc.y + mouthOffsetLocal.y,
                eatArc.z + mouthOffsetLocal.z
              );

              // Thrown 3D Money Bundle from the OPPOSITE side!
              const throwOrigin = new THREE.Vector3(
                huntState.direction * spanHalfX * 0.96,
                metrics.waterYWorld + 0.55,
                0.35
              );

              moneyInstanced.visible = true;

              if (t < huntState.eatT) {
                // Ballistic 3D projectile trajectory P(u) from throwOrigin (u=0) -> targetMouthPos (u=1 at t=eatT)
                const u = Math.max(0, Math.min(1, t / Math.max(0.05, huntState.eatT)));
                // Ballistic arc boost peaking mid-throw
                const ballisticLift = 2.35 * 4 * u * (1 - u);
                const bx = THREE.MathUtils.lerp(throwOrigin.x, targetMouthPos.x, u);
                const by =
                  THREE.MathUtils.lerp(throwOrigin.y, targetMouthPos.y, u) +
                  ballisticLift;
                const bz = THREE.MathUtils.lerp(throwOrigin.z, targetMouthPos.z, u);

                // Squash bundle slightly into the open jaws during the final 10% right before chomp
                const swallowPinch = u > 0.9 ? 1 - (u - 0.9) * 4.5 : 1;
                const bundleScale =
                  (metrics.tier === 'mobile' ? 0.82 : 1.05) * swallowPinch;

                // End-over-end 3D spin of thrown currency wad
                const bEuler = new THREE.Euler(
                  globalTime * 4.2,
                  globalTime * 3.1,
                  -huntState.direction * globalTime * 5.4
                );
                const bQuat = new THREE.Quaternion().setFromEuler(bEuler);

                for (let i = 0; i < moneyBundlePts.length; i++) {
                  const mp = moneyBundlePts[i];
                  const flutter = mp.isFlutterBill
                    ? Math.sin(globalTime * 14 + mp.phase) * 0.14
                    : 0;
                  localP
                    .set(
                      mp.lx * bundleScale,
                      (mp.ly + flutter) * bundleScale,
                      mp.lz * bundleScale
                    )
                    .applyQuaternion(bQuat);

                  const mx = bx + localP.x;
                  const my = by + localP.y;
                  const mz = bz + localP.z;
                  moneyWorldPos[i].set(mx, my, mz);

                  const cs = coinBaseRadius * (mp.isBand ? 0.88 : 0.96);
                  dummy.position.set(mx, my, mz);
                  dummy.rotation.set(
                    bEuler.x + mp.phase * 0.2,
                    bEuler.y,
                    bEuler.z
                  );
                  dummy.scale.set(cs, cs, cs);
                  dummy.updateMatrix();
                  moneyInstanced.setMatrixAt(i, dummy.matrix);
                }
                moneyInstanced.instanceMatrix.needsUpdate = true;
              } else {
                // t >= eatT: CHOMP! Shark devours the 3D money bundle!
                if (!huntState.eaten) {
                  huntState.eaten = true;
                  huntState.eatWorldPos.copy(targetMouthPos);
                  eventGlow = 0.85;

                  // 82% of bundle gets swallowed straight into shark's gullet; 18% scatters as glittering cash bite crumbs!
                  for (let i = 0; i < moneyBundlePts.length; i++) {
                    if (i % 5 === 0) {
                      const ang = Math.random() * Math.PI * 2;
                      const spd = 2.2 + Math.random() * 4.6;
                      moneyBurstVelocities[i].set(
                        Math.cos(ang) * spd,
                        1.2 + Math.sin(ang) * spd,
                        (Math.random() - 0.5) * 3.8
                      );
                    } else {
                      // Sucked rapidly into moving shark mouth
                      moneyBurstVelocities[i].set(0, 0, 0);
                    }
                  }
                }

                const biteAge = t - huntState.eatT;
                for (let i = 0; i < moneyBundlePts.length; i++) {
                  if (i % 5 !== 0) {
                    // Rapidly swallowed inside shark jaws (0.07s gulp!)
                    const gulp = Math.max(0, 1 - biteAge * 16);
                    dummy.position.set(arc.x, arc.y, arc.z);
                    const s = coinBaseRadius * gulp;
                    dummy.scale.set(s, s, s);
                    dummy.updateMatrix();
                    moneyInstanced.setMatrixAt(i, dummy.matrix);
                  } else {
                    // Celebratory 3D cash-coin crumbs fluttering down from the bite!
                    const vel = moneyBurstVelocities[i];
                    vel.y -= 9.5 * dt;
                    const pos = moneyWorldPos[i];
                    pos.x += vel.x * dt;
                    pos.y += vel.y * dt;
                    pos.z += vel.z * dt;

                    const fade =
                      pos.y < metrics.waterYWorld
                        ? 0
                        : Math.max(0, 1 - biteAge * 2.1);
                    const s = coinBaseRadius * 1.1 * fade;
                    dummy.position.set(pos.x, pos.y, pos.z);
                    dummy.rotation.set(
                      globalTime * 8 + i,
                      globalTime * 7,
                      globalTime * 5
                    );
                    dummy.scale.set(s, s, s);
                    dummy.updateMatrix();
                    moneyInstanced.setMatrixAt(i, dummy.matrix);
                  }
                }
                moneyInstanced.instanceMatrix.needsUpdate = true;
              }

              focusX = arc.x / Math.max(1, visibleWorldW * 0.5);
              focusY = arc.y / 5;
              eventGlow = Math.max(eventGlow, 0.42);
            }
          }

          eventGlow = Math.max(eventGlow, Math.min(0.85, 0.24 + scatterSum * 0.02));
        }

        pointerWorld.vx *= 0.8;
        pointerWorld.vy *= 0.8;

        // Update 3D atmospheric lights & motes
        atmosphere.update(globalTime, eventGlow, focusX, focusY);

        // Render true 3D planar mirror water reflection (temporarily revealing titleReflPlane so center text reflects in water too!)
        if (stage === 'STABLE') {
          titleReflPlane.visible = true;
          titleReflMat.opacity = 0.42;
        }
        glassWater.updateReflection(
          renderer,
          scene,
          camera,
          globalTime,
          atmosphere.backdropMesh
        );
        titleReflPlane.visible = false;

        // Main 3D camera render
        renderer.render(scene, camera);
      };

      rafId = requestAnimationFrame(animate);

      cleanupAssets = () => {
        logoTex.dispose();
        atlasTex.dispose();
        coinGeo.dispose();
        coinMaterial.dispose();
        heroMaterials.forEach((m) => m.dispose());
        sharkHull.materials.forEach((m) => m.dispose());
      };
    });

    return () => {
      disposed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerdown', onPointerMove);
      domEl.removeEventListener('pointerleave', onPointerLeave);
      domEl.removeEventListener('touchmove', onTouchMove);
      domEl.removeEventListener('touchend', onPointerLeave);
      cleanupAssets?.();
      titleReflTex.dispose();
      titleReflMat.dispose();
      glassWater.dispose();
      atmosphere.dispose();
      renderer.dispose();
    };
  }, [
    mode,
    metrics.width,
    metrics.height,
    metrics.tier,
    metrics.reducedMotion,
  ]);

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-[#05060a] select-none ${
        mode === 'landing' && isStabilized ? 'cursor-pointer' : ''
      }`}
      onClick={(e) => onSceneClick?.(e)}
      role={mode === 'landing' ? 'button' : 'region'}
      tabIndex={mode === 'landing' ? 0 : -1}
      aria-label={
        mode === 'landing'
          ? 'Million At Stake 3D landing experience. Click anywhere once stabilized to shatter into home page.'
          : 'Million At Stake 3D Hero section'
      }
      onKeyDown={(e) => {
        if (mode === 'landing' && isStabilized && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onSceneClick?.({
            clientX: metrics.width * 0.5,
            clientY: metrics.height * 0.5,
          });
        }
      }}
    >
      <div ref={mountRef} className="h-full w-full" />

      <CenterHeroOverlay
        visible={showCenterTitle}
        showBigMasLogo={mode === 'landing'}
        showEnterPrompt={mode === 'landing' && isStabilized}
        isTouch={metrics.isTouch}
      />
    </div>
  );
});

export default Mas3DScene;
