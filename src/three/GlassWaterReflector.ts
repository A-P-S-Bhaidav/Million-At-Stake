import * as THREE from 'three';

const MAX_RIPPLES = 14;

/**
 * Invisible obsidian-glass 3D water plane with real-time 3D planar mirror reflections,
 * dynamic 3D world-space concentric impact ripples, Schlick Fresnel grazing reflectivity,
 * and zero opaque water border so it blends seamlessly with the Midnight Black environment.
 */
export class GlassWaterReflector {
  public readonly mesh: THREE.Mesh;
  private readonly renderTarget: THREE.WebGLRenderTarget;
  private readonly virtualCamera: THREE.PerspectiveCamera;
  private readonly textureMatrix: THREE.Matrix4;
  private readonly reflectorPlane: THREE.Plane;
  private readonly clipPlane: THREE.Vector4;
  private readonly material: THREE.ShaderMaterial;
  private readonly ripples: THREE.Vector4[];
  private rippleCursor = 0;
  public waterY: number;

  constructor(waterY: number, pixelWidth: number, pixelHeight: number) {
    this.waterY = waterY;
    this.virtualCamera = new THREE.PerspectiveCamera();
    this.textureMatrix = new THREE.Matrix4();
    this.reflectorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -waterY);
    this.clipPlane = new THREE.Vector4();

    const rtW = Math.max(256, Math.floor(pixelWidth * 0.65));
    const rtH = Math.max(256, Math.floor(pixelHeight * 0.65));
    this.renderTarget = new THREE.WebGLRenderTarget(rtW, rtH, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: true,
    });

    this.ripples = Array.from(
      { length: MAX_RIPPLES },
      () => new THREE.Vector4(0, 0, -100, 0)
    );

    const geometry = new THREE.PlaneGeometry(54, 28, 1, 1);
    geometry.rotateX(-Math.PI * 0.5);

    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uReflectionMap: { value: this.renderTarget.texture },
        uTextureMatrix: { value: this.textureMatrix },
        uTime: { value: 0 },
        uCameraPos: { value: new THREE.Vector3() },
        uRipples: { value: this.ripples },
        uWaterY: { value: waterY },
      },
      vertexShader: /* glsl */ `
        uniform mat4 uTextureMatrix;
        varying vec4 vUvProj;
        varying vec3 vWorldPos;

        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPosition.xyz;
          vUvProj = uTextureMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uReflectionMap;
        uniform float uTime;
        uniform vec3 uCameraPos;
        uniform vec4 uRipples[${MAX_RIPPLES}];

        varying vec4 vUvProj;
        varying vec3 vWorldPos;

        void main() {
          // Compute smooth 3D glassy micro-swell + 3D concentric impact ripples in world (x, z)
          vec2 xz = vWorldPos.xz;

          float waveDx =
            cos(xz.x * 0.85 + uTime * 1.35) * 0.012 +
            cos(xz.x * 1.9 - xz.y * 1.4 - uTime * 1.8) * 0.007;
          float waveDz =
            sin(xz.y * 1.45 - uTime * 1.55) * 0.018 +
            sin(xz.x * 1.2 + xz.y * 2.3 + uTime * 2.05) * 0.011;

          float rippleHighlight = 0.0;

          for (int i = 0; i < ${MAX_RIPPLES}; i++) {
            vec4 rp = uRipples[i];
            float age = uTime - rp.z;
            if (age > 0.0 && age < 3.4 && rp.w > 0.001) {
              vec2 delta = xz - rp.xy;
              // True 3D radial distance on the horizontal water plane
              float dist = length(delta) + 0.0001;
              float radius = age * 4.4;
              float ringDiff = dist - radius;
              float envelope = exp(-abs(ringDiff) * 2.35) * exp(-age * 1.15) * rp.w;
              float phase = sin(ringDiff * 11.5 - age * 8.0);
              vec2 dir = delta / dist;
              waveDx += dir.x * phase * envelope * 0.065;
              waveDz += dir.y * phase * envelope * 0.085;
              rippleHighlight += max(0.0, phase) * envelope;
            }
          }

          vec3 N = normalize(vec3(-waveDx * 3.2, 1.0, -waveDz * 3.2));
          vec3 V = normalize(uCameraPos - vWorldPos);

          // Schlick Fresnel reflection coefficient for black obsidian glass water
          float cosTheta = clamp(dot(N, V), 0.0, 1.0);
          float fresnel = 0.24 + 0.76 * pow(1.0 - cosTheta, 3.6);

          // Projective mirror UV lookup with 3D surface normal refraction & subtle vertical wet-glass streak blur
          vec2 baseUv = vUvProj.xy / max(0.0001, vUvProj.w);
          vec2 distort = vec2(waveDx * 0.55, waveDz * 0.85);

          vec4 refl0 = texture2D(uReflectionMap, clamp(baseUv + distort, 0.002, 0.998));
          vec4 refl1 = texture2D(uReflectionMap, clamp(baseUv + distort + vec2(0.0, 0.0055), 0.002, 0.998));
          vec4 refl2 = texture2D(uReflectionMap, clamp(baseUv + distort - vec2(0.0, 0.0055), 0.002, 0.998));
          vec4 refl3 = texture2D(uReflectionMap, clamp(baseUv + distort + vec2(0.0, 0.012), 0.002, 0.998));

          vec3 reflColor = (refl0.rgb * 0.4 + refl1.rgb * 0.24 + refl2.rgb * 0.22 + refl3.rgb * 0.14);

          // Attenuate reflection smoothly with Z distance & foreground depth so water stays 100% invisible where empty
          float zFade = smoothstep(-13.5, -1.5, vWorldPos.z) * (1.0 - smoothstep(4.5, 11.5, vWorldPos.z));
          float xFade = 1.0 - smoothstep(14.0, 25.0, abs(vWorldPos.x));

          // Extract luminance of reflected objects above Midnight Black (#05060a ~ 0.025) so background blends 100% invisibly!
          float reflLum = max(reflColor.r, max(reflColor.g, reflColor.b));
          float objectPresence = smoothstep(0.032, 0.16, reflLum);

          // Specular caustic glints ONLY along active 3D impact ripples (Pure White + subtle Lime & Sand Beige)
          vec3 rippleGlint =
            mix(vec3(0.89, 0.83, 0.72), vec3(0.62, 1.0, 0.12), 0.45) *
            pow(clamp(rippleHighlight, 0.0, 1.2), 1.35) * 0.52;

          vec3 finalRgb = reflColor * fresnel * 0.92 + rippleGlint;
          float finalAlpha = clamp(
            (objectPresence * fresnel * 0.82 + clamp(rippleHighlight * 0.42, 0.0, 0.55)) * zFade * xFade,
            0.0,
            0.94
          );

          gl_FragColor = vec4(finalRgb, finalAlpha);
        }
      `,
    });

    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.position.set(0, waterY, 0);
    this.mesh.renderOrder = 10;
  }

  public addRipple(worldX: number, worldZ: number, time: number, amplitude = 0.85) {
    const slot = this.ripples[this.rippleCursor];
    slot.set(worldX, worldZ, time, Math.min(1.4, amplitude));
    this.rippleCursor = (this.rippleCursor + 1) % MAX_RIPPLES;
  }

  public setSize(pixelWidth: number, pixelHeight: number) {
    const rtW = Math.max(256, Math.floor(pixelWidth * 0.65));
    const rtH = Math.max(256, Math.floor(pixelHeight * 0.65));
    this.renderTarget.setSize(rtW, rtH);
  }

  public setWaterY(newY: number) {
    this.waterY = newY;
    this.mesh.position.y = newY;
    this.reflectorPlane.set(new THREE.Vector3(0, 1, 0), -newY);
    this.material.uniforms.uWaterY.value = newY;
  }

  /**
   * Renders the true 3D mirrored scene above the water plane into the reflection RenderTarget.
   */
  public updateReflection(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    time: number,
    backdropMesh?: THREE.Object3D
  ) {
    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uCameraPos.value.copy(camera.position);

    // Mirror camera position & orientation across horizontal plane y = waterY
    this.virtualCamera.copy(camera);
    this.virtualCamera.position.set(
      camera.position.x,
      2 * this.waterY - camera.position.y,
      camera.position.z
    );

    // Mirror look target across y = waterY
    const lookDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const target = camera.position.clone().add(lookDir.multiplyScalar(16));
    target.y = 2 * this.waterY - target.y;
    this.virtualCamera.up.set(0, 1, 0);
    this.virtualCamera.lookAt(target);
    this.virtualCamera.updateMatrixWorld();
    this.virtualCamera.updateProjectionMatrix();

    // Update projective texture matrix: Bias * Proj * View * WaterModel
    this.textureMatrix.set(
      0.5, 0.0, 0.0, 0.5,
      0.0, 0.5, 0.0, 0.5,
      0.0, 0.0, 0.5, 0.5,
      0.0, 0.0, 0.0, 1.0
    );
    this.textureMatrix.multiply(this.virtualCamera.projectionMatrix);
    this.textureMatrix.multiply(this.virtualCamera.matrixWorldInverse);
    this.textureMatrix.multiply(this.mesh.matrixWorld);

    // Oblique near-clip plane so objects submerged BELOW waterY are clipped out of the reflection!
    this.reflectorPlane.set(new THREE.Vector3(0, 1, 0), -this.waterY);
    this.reflectorPlane.applyMatrix4(this.virtualCamera.matrixWorldInverse);
    this.clipPlane.set(
      this.reflectorPlane.normal.x,
      this.reflectorPlane.normal.y,
      this.reflectorPlane.normal.z,
      this.reflectorPlane.constant
    );

    const proj = this.virtualCamera.projectionMatrix;
    const q = new THREE.Vector4(
      (Math.sign(this.clipPlane.x) + proj.elements[8]) / proj.elements[0],
      (Math.sign(this.clipPlane.y) + proj.elements[9]) / proj.elements[5],
      -1.0,
      (1.0 + proj.elements[10]) / proj.elements[14]
    );
    const c = this.clipPlane.clone().multiplyScalar(2.0 / this.clipPlane.dot(q));
    proj.elements[2] = c.x;
    proj.elements[6] = c.y;
    proj.elements[10] = c.z + 1.0 - 0.03;
    proj.elements[14] = c.w;

    this.mesh.visible = false;
    const prevBackdropVis = backdropMesh ? backdropMesh.visible : true;
    if (backdropMesh) backdropMesh.visible = false;

    const prevTarget = renderer.getRenderTarget();
    const prevClearAlpha = renderer.getClearAlpha();
    const prevClearColor = renderer.getClearColor(new THREE.Color());

    renderer.setRenderTarget(this.renderTarget);
    renderer.setClearColor(0x05060a, 1);
    renderer.clear();
    renderer.render(scene, this.virtualCamera);

    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(prevClearColor, prevClearAlpha);

    this.mesh.visible = true;
    if (backdropMesh) backdropMesh.visible = prevBackdropVis;
  }

  public dispose() {
    this.renderTarget.dispose();
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}

/**
 * Creates an eye-catching cinematic 3D Midnight luxury backdrop shader + floating 3D volumetric bokeh motes.
 * Maintains 60%+ Midnight Black while weaving subtle anamorphic light beams in Sand Beige, Lime Green, and Energy Gold.
 */
export function createCinematicAtmosphere3D() {
  const group = new THREE.Group();

  // 1. Anamorphic Volumetric Light Curtain Backdrop Plane at Z = -11
  const bgGeo = new THREE.PlaneGeometry(58, 34, 1, 1);
  const bgMat = new THREE.ShaderMaterial({
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uEventGlow: { value: 0.2 },
      uFocus: { value: new THREE.Vector2(0, 0) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uEventGlow;
      uniform vec2 uFocus;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv - 0.5;

        // Deep Midnight Black foundation (#05060a)
        vec3 base = vec3(0.0196, 0.0235, 0.0392);

        // Subtle sweeping diagonal anamorphic studio light ribbons (Sand Beige & faint Bioluminescent Lime)
        float beam1 = exp(-pow((p.x * 0.85 + p.y * 0.55 - sin(uTime * 0.28) * 0.12) * 3.8, 2.0));
        float beam2 = exp(-pow((p.x * -0.75 + p.y * 0.65 + cos(uTime * 0.22) * 0.14) * 4.4, 2.0));

        // Central executive stage spotlight halo tracking active focus
        float focusDist = length(p - uFocus * 0.25);
        float centerAura = exp(-focusDist * 3.4);

        vec3 sandColor = vec3(0.894, 0.835, 0.718);
        vec3 limeColor = vec3(0.620, 1.000, 0.102);
        vec3 goldColor = vec3(0.941, 0.831, 0.541);

        vec3 col = base;
        col += sandColor * beam1 * 0.042;
        col += limeColor * beam2 * (0.026 + uEventGlow * 0.032);
        col += mix(goldColor, limeColor, 0.45) * centerAura * (0.048 + uEventGlow * 0.055);

        // Subtle dark luxury vignette around outer corners
        float vig = smoothstep(0.88, 0.22, length(p * vec2(1.15, 1.0)));
        col *= mix(0.65, 1.06, vig);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const backdropMesh = new THREE.Mesh(bgGeo, bgMat);
  backdropMesh.position.set(0, 0, -11);
  backdropMesh.renderOrder = -10;
  group.add(backdropMesh);

  // 2. Floating 3D Volumetric Bokeh Micro-Motes across Z in [-8..+3]
  const moteCount = 130;
  const motePos = new Float32Array(moteCount * 3);
  const moteSeeds = new Float32Array(moteCount * 3);

  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 26;
    motePos[i * 3 + 1] = -3.2 + Math.random() * 10.5;
    motePos[i * 3 + 2] = -8.5 + Math.random() * 11.5;

    moteSeeds[i * 3] = 0.6 + Math.random() * 1.8; // size
    moteSeeds[i * 3 + 1] = Math.random() * Math.PI * 2; // phase
    moteSeeds[i * 3 + 2] = Math.random(); // color mix (sand vs lime vs white)
  }

  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute('aSeed', new THREE.BufferAttribute(moteSeeds, 3));

  const moteMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio : 1) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aSeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vColorMix;
      varying float vAlpha;

      void main() {
        vec3 pos = position;
        pos.x += sin(uTime * 0.24 + aSeed.y) * 0.65;
        pos.y += cos(uTime * 0.19 + aSeed.y * 1.3) * 0.45;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = aSeed.x * 18.0 * uPixelRatio * (1.0 / max(1.5, -mvPosition.z));
        vColorMix = aSeed.z;
        vAlpha = 0.16 + 0.16 * sin(uTime * 1.1 + aSeed.y);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vColorMix;
      varying float vAlpha;

      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float soft = pow(1.0 - d * 2.0, 2.2);
        vec3 cSand = vec3(0.90, 0.84, 0.72);
        vec3 cLime = vec3(0.62, 1.00, 0.12);
        vec3 col = vColorMix > 0.68 ? cLime : cSand;
        gl_FragColor = vec4(col, soft * vAlpha);
      }
    `,
  });

  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);

  return {
    group,
    backdropMesh,
    update(time: number, eventGlow: number, focusX = 0, focusY = 0) {
      bgMat.uniforms.uTime.value = time;
      bgMat.uniforms.uEventGlow.value += (eventGlow - bgMat.uniforms.uEventGlow.value) * 0.08;
      bgMat.uniforms.uFocus.value.lerp(new THREE.Vector2(focusX, focusY), 0.08);
      moteMat.uniforms.uTime.value = time;
    },
    dispose() {
      bgGeo.dispose();
      bgMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
    },
  };
}
