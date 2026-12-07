import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { ViewportMetrics } from '../hooks/useViewportTier.ts';
import {
  create3DSharkHullRig,
  create3DECellCoinAssets,
  sample3DAnatomicalShark,
  evaluateArticulatedSharkPoint,
} from '../three/geometries.ts';

interface UnderwaterAmbientSharkProps {
  metrics: ViewportMetrics;
  visibleOpacity: number; // ~0.12 on Hero, ~0.34 across rest of Home Page
  paused: boolean;
}

/**
 * Ambient underwater background 3D Shark that follows the user across the Home Page:
 * - Swims along randomized curved 3D Catmull-Rom spline paths from one random viewport edge to another
 * - Subtly curves toward the user's pointer ("follows the user")
 * - Rendered with reduced opacity + underwater refraction caustics & soft water blur
 *   ("just like when we see through water")
 */
export default function UnderwaterAmbientShark({
  metrics,
  visibleOpacity,
  paused,
}: UnderwaterAmbientSharkProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const visibleOpacityRef = useRef(visibleOpacity);
  visibleOpacityRef.current = visibleOpacity;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let rafId: number | null = null;

    const W = metrics.width;
    const H = metrics.height;
    // Render at 0.30x resolution and upscale via hardware bilinear filtering:
    // gives authentic soft underwater optical blur at 0.0ms compositor cost (ZERO CSS filter: blur needed!)
    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(0.3);
    renderer.setSize(W, H);
    renderer.setClearColor(0x000000, 0);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fov = 44;
    const camera = new THREE.PerspectiveCamera(fov, W / H, 0.1, 80);
    camera.position.set(0, 0, 15);

    const worldH = 2 * Math.tan(THREE.MathUtils.degToRad(fov * 0.5)) * 15;
    const worldW = worldH * (W / H);

    scene.add(new THREE.AmbientLight(0x8fa8b8, 1.1));
    const causticLight = new THREE.DirectionalLight(0x9eff1a, 1.65);
    causticLight.position.set(4, 10, 8);
    scene.add(causticLight);

    const warmDeepLight = new THREE.DirectionalLight(0xe4d5b7, 1.15);
    warmDeepLight.position.set(-7, -5, 6);
    scene.add(warmDeepLight);

    const causticGeo = new THREE.PlaneGeometry(worldW * 1.4, worldH * 1.4);
    const causticMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;

        float causticPattern(vec2 uv, float t) {
          vec2 p = uv * 5.5;
          float a = sin(p.x * 1.3 + t * 0.55 + cos(p.y * 1.7 - t * 0.42));
          float b = cos(p.y * 1.5 - t * 0.48 + sin(p.x * 1.9 + t * 0.36));
          float net = abs(a + b);
          return pow(max(0.0, 1.0 - net * 0.55), 3.0);
        }

        void main() {
          float caustics = causticPattern(vUv, uTime);
          vec3 col = mix(vec3(0.89, 0.84, 0.72), vec3(0.62, 1.0, 0.12), 0.52) * caustics;
          float vig = smoothstep(0.82, 0.15, length(vUv - 0.5));
          gl_FragColor = vec4(col, caustics * 0.095 * vig);
        }
      `,
    });
    const causticPlane = new THREE.Mesh(causticGeo, causticMat);
    causticPlane.position.z = -5.5;
    scene.add(causticPlane);

    const userFocus = new THREE.Vector2(0, 0);
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, W) - 0.5) * worldW * 0.65;
      const ny = -(e.clientY / Math.max(1, H) - 0.5) * worldH * 0.65;
      userFocus.set(nx, ny);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const sharkGroup = new THREE.Group();
    scene.add(sharkGroup);

    const sharkHull = create3DSharkHullRig();
    sharkGroup.add(sharkHull.root);

    const sharkPts = sample3DAnatomicalShark(metrics.tier === 'mobile' ? 220 : 320);
    let coinInstanced: THREE.InstancedMesh | null = null;
    let disposeCoins: (() => void) | null = null;

    const texLoader = new THREE.TextureLoader();
    texLoader.load('/ecell-logo-circle.png', (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      const { coinGeo, coinMaterial, atlasTex, heroMaterials } = create3DECellCoinAssets(tex);
      coinInstanced = new THREE.InstancedMesh(coinGeo, coinMaterial, sharkPts.length);
      coinInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const cWhite = new THREE.Color('#ffffff');
      const cLime = new THREE.Color('#9eff1a');
      const cSand = new THREE.Color('#e4d5b7');
      for (let i = 0; i < sharkPts.length; i++) {
        const pt = sharkPts[i];
        coinInstanced.setColorAt(
          i,
          pt.tint === 'lime' || pt.tint === 'eyeGlow'
            ? cLime
            : pt.tint === 'sand'
            ? cSand
            : cWhite
        );
      }
      if (coinInstanced.instanceColor) coinInstanced.instanceColor.needsUpdate = true;
      sharkGroup.add(coinInstanced);

      disposeCoins = () => {
        tex.dispose();
        atlasTex.dispose();
        coinGeo.dispose();
        coinMaterial.dispose();
        heroMaterials.forEach((m) => m.dispose());
      };
    });

    const pickEdgePoint = (edge: number): THREE.Vector3 => {
      const padX = worldW * 0.66;
      const padY = worldH * 0.66;
      switch (edge) {
        case 0:
          return new THREE.Vector3(-padX, (Math.random() - 0.5) * worldH * 0.85, -1.5);
        case 1:
          return new THREE.Vector3(padX, (Math.random() - 0.5) * worldH * 0.85, -1.5);
        case 2:
          return new THREE.Vector3((Math.random() - 0.5) * worldW * 0.85, padY, -2.0);
        default:
          return new THREE.Vector3((Math.random() - 0.5) * worldW * 0.85, -padY, -2.0);
      }
    };

    let lastExitEdge = 0;
    const generateRandomCurvedPath = () => {
      const startEdge = (lastExitEdge + 1 + Math.floor(Math.random() * 3)) % 4;
      const endEdge = (startEdge + 1 + Math.floor(Math.random() * 3)) % 4;
      lastExitEdge = endEdge;

      const p0 = pickEdgePoint(startEdge);
      const p4 = pickEdgePoint(endEdge);

      const p1 = new THREE.Vector3(
        THREE.MathUtils.lerp(p0.x, p4.x, 0.25) + (Math.random() - 0.5) * worldW * 0.48,
        THREE.MathUtils.lerp(p0.y, p4.y, 0.25) + (Math.random() - 0.5) * worldH * 0.48,
        -3.2 + Math.random() * 3.4
      );
      const p2 = new THREE.Vector3(
        userFocus.x * 0.45 + (Math.random() - 0.5) * worldW * 0.42,
        userFocus.y * 0.45 + (Math.random() - 0.5) * worldH * 0.42,
        -2.5 + Math.random() * 3.2
      );
      const p3 = new THREE.Vector3(
        THREE.MathUtils.lerp(p0.x, p4.x, 0.75) + (Math.random() - 0.5) * worldW * 0.48,
        THREE.MathUtils.lerp(p0.y, p4.y, 0.75) + (Math.random() - 0.5) * worldH * 0.48,
        -3.2 + Math.random() * 3.4
      );

      const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3, p4], false, 'centripetal', 0.5);
      const approxLen = curve.getLength();
      const swimSpeed = metrics.tier === 'mobile' ? 2.5 : 3.3;
      return {
        curve,
        duration: Math.max(7.5, approxLen / swimSpeed),
      };
    };

    let activePath = generateRandomCurvedPath();
    let pathProgress = 0.08;
    let globalTime = 0;
    let lastNow = performance.now();

    const sharkWorldScale = metrics.tier === 'mobile' ? 2.9 : 4.3;
    const dummy = new THREE.Object3D();
    const upVec = new THREE.Vector3(0, 1, 0);
    const zAxis = new THREE.Vector3();
    const orthoUp = new THREE.Vector3();
    const rotMat = new THREE.Matrix4();
    const targetQuat = new THREE.Quaternion();

    const tick = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);

      const rawDt = (now - lastNow) / 1000;
      lastNow = now;
      // Zero GPU work when on Hero (visibleOpacity === 0) or paused!
      if (pausedRef.current || metrics.reducedMotion || visibleOpacityRef.current < 0.02) {
        return;
      }

      const dt = Math.min(0.04, Math.max(0.001, rawDt));
      globalTime += dt;
      causticMat.uniforms.uTime.value = globalTime;

      pathProgress += dt / activePath.duration;
      if (pathProgress >= 1) {
        activePath = generateRandomCurvedPath();
        pathProgress = 0;
      }

      const pos = activePath.curve.getPointAt(Math.min(1, pathProgress));
      const tangent = activePath.curve.getTangentAt(Math.min(0.998, pathProgress)).normalize();

      zAxis.crossVectors(tangent, upVec);
      if (zAxis.lengthSq() < 0.0001) zAxis.set(0, 0, 1);
      zAxis.normalize();
      orthoUp.crossVectors(zAxis, tangent).normalize();

      rotMat.makeBasis(tangent, orthoUp, zAxis);
      targetQuat.setFromRotationMatrix(rotMat);

      sharkGroup.position.copy(pos);
      sharkGroup.quaternion.slerp(targetQuat, 0.14);

      sharkHull.root.scale.set(sharkWorldScale, sharkWorldScale, sharkWorldScale);
      sharkHull.tailPivot.rotation.y = Math.sin(globalTime * 7.5) * 0.34;
      sharkHull.jawPivot.rotation.z = -(0.2 + Math.sin(globalTime * 2.2) * 0.08);

      if (coinInstanced) {
        const coinR = metrics.tier === 'mobile' ? 0.068 : 0.082;
        for (let i = 0; i < sharkPts.length; i++) {
          const sp = sharkPts[i];
          const art = evaluateArticulatedSharkPoint(
            sp,
            sharkWorldScale,
            0.18,
            globalTime * 0.68,
            1
          );
          dummy.position.set(art.x, art.y, art.z);
          const s = coinR * sp.scaleMul;
          dummy.scale.set(s, s, s);
          dummy.updateMatrix();
          coinInstanced.setMatrixAt(i, dummy.matrix);
        }
        coinInstanced.instanceMatrix.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      disposeCoins?.();
      causticGeo.dispose();
      causticMat.dispose();
      sharkHull.materials.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, [metrics.width, metrics.height, metrics.tier, metrics.reducedMotion]);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-[2] overflow-hidden transition-opacity duration-500"
      style={{
        opacity: visibleOpacity,
      }}
      aria-hidden="true"
    >
      <div ref={mountRef} className="h-full w-full" />
    </div>
  );
}
