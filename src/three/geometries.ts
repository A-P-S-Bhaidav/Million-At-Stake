import * as THREE from 'three';

export type SharkPart =
  | 'body'
  | 'upperHead'
  | 'lowerJaw'
  | 'toothUpper'
  | 'toothLower'
  | 'eye'
  | 'gill'
  | 'dorsalFin'
  | 'pectoralFin'
  | 'tailFin';

export interface Shark3DPoint {
  nx: number; // -0.56 (tail tip) to +0.52 (snout tip)
  ny: number; // dorsal (+Y) to belly (-Y)
  nz: number; // left/right 3D volume (+Z / -Z)
  part: SharkPart;
  tint: 'white' | 'sand' | 'lime' | 'dark' | 'eyeGlow';
  scaleMul: number;
  peelOrder: number; // 0..1 smooth disintegration order
}

export interface Mas3DTarget {
  x: number;
  y: number;
  z: number;
  letterIndex: 0 | 1 | 2;
  isSideWall: boolean;
  tint: 'white' | 'sand' | 'lime' | 'gold';
  disintegrationOrder: number; // 0..1 matched continuously along shark trajectory
}

export interface MoneyBundle3DPoint {
  lx: number;
  ly: number;
  lz: number;
  isBand: boolean;
  isFlutterBill: boolean;
  phase: number;
}

/**
 * Creates a true 3D beveled circular E-Cell coin/medallion geometry:
 * 1) Rotated anti-clockwise (+62 deg around Z) so the 'e' inside the E-Cell emblem sits straight & upright!
 * 2) Unified into a SINGLE draw-call UV-atlas MeshStandardMaterial for InstancedMesh (cutting GPU draw calls by 3x!).
 */
export function create3DECellCoinAssets(logoTexture: THREE.Texture) {
  logoTexture.colorSpace = THREE.SRGBColorSpace;
  logoTexture.anisotropy = 4;
  logoTexture.needsUpdate = true;

  // Build unified single-material UV atlas: left 85% = circular E-Cell face, right 15% = metallic Champagne-Gold rim!
  const atlasCanvas = document.createElement('canvas');
  atlasCanvas.width = 512;
  atlasCanvas.height = 512;
  const actx = atlasCanvas.getContext('2d')!;
  actx.fillStyle = '#e8d8b9';
  actx.fillRect(0, 0, 512, 512);

  // Draw circular E-Cell logo cleanly into [0..420, 0..420] region
  const img = logoTexture.image as HTMLImageElement | HTMLCanvasElement | undefined;
  if (img) {
    actx.drawImage(img, 0, 0, 420, 420);
  }

  // Metallic rim gradient swatch in [440..512, 0..512]
  const rimGrad = actx.createLinearGradient(440, 0, 512, 512);
  rimGrad.addColorStop(0, '#fff3d6');
  rimGrad.addColorStop(0.5, '#e4d2ad');
  rimGrad.addColorStop(1, '#b8a074');
  actx.fillStyle = rimGrad;
  actx.fillRect(440, 0, 72, 512);

  const atlasTex = new THREE.CanvasTexture(atlasCanvas);
  atlasTex.colorSpace = THREE.SRGBColorSpace;
  atlasTex.anisotropy = 4;

  // 14-segment 3D coin oriented along +Z, then rotated +62° ANTI-CLOCKWISE so the 'e' sits straight!
  const antiClockwiseStraightenRad = THREE.MathUtils.degToRad(62);

  const coinGeo = new THREE.CylinderGeometry(1, 1, 0.3, 14, 1, false);
  coinGeo.rotateX(Math.PI * 0.5);
  coinGeo.rotateZ(antiClockwiseStraightenRad);

  // Remap group 0 (cylindrical side rim) UVs into [0.88..0.98] metallic rim strip, and caps (groups 1 & 2) into [0..420/512] emblem region, then clear groups for 1 single GPU draw call!
  const uvAttr = coinGeo.attributes.uv;
  const capScale = 420 / 512;
  const sideGroup = coinGeo.groups[0];
  const indexAttr = coinGeo.index!;

  const sideVerts = new Set<number>();
  if (sideGroup && indexAttr) {
    for (let i = sideGroup.start; i < sideGroup.start + sideGroup.count; i++) {
      sideVerts.add(indexAttr.getX(i));
    }
  }

  for (let v = 0; v < uvAttr.count; v++) {
    if (sideVerts.has(v)) {
      uvAttr.setXY(v, 0.9 + (uvAttr.getX(v) * 0.08), uvAttr.getY(v));
    } else {
      // Canvas Y vs WebGL flipY adjustment into [0..capScale] top-left square (WebGL v=1 is top of canvas!)
      const u = uvAttr.getX(v) * capScale;
      const wv = 1 - (1 - uvAttr.getY(v)) * capScale;
      uvAttr.setXY(v, u, wv);
    }
  }
  uvAttr.needsUpdate = true;
  coinGeo.clearGroups();

  const unifiedCoinMat = new THREE.MeshStandardMaterial({
    map: atlasTex,
    metalness: 0.28,
    roughness: 0.3,
  });

  // Hero large 3D medallion — ALSO rotated +62° anti-clockwise so the 'e' appears straight right from the very start!
  const heroGroup = new THREE.Group();
  const heroCoreGeo = new THREE.CylinderGeometry(1, 1, 0.16, 56);
  heroCoreGeo.rotateX(Math.PI * 0.5);
  heroCoreGeo.rotateZ(antiClockwiseStraightenRad);

  const heroFaceMat = new THREE.MeshStandardMaterial({
    map: logoTexture,
    bumpMap: logoTexture,
    bumpScale: 0.022,
    metalness: 0.15,
    roughness: 0.26,
  });

  const heroRimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f0d48a'),
    metalness: 0.9,
    roughness: 0.18,
    emissive: new THREE.Color('#1d2b06'),
    emissiveIntensity: 0.2,
  });

  const heroCore = new THREE.Mesh(heroCoreGeo, [heroRimMat, heroFaceMat, heroFaceMat]);
  heroGroup.add(heroCore);

  // Sculpted 3D beveled torus bezel around the circular E-Cell medallion
  const bezelGeo = new THREE.TorusGeometry(1.005, 0.055, 18, 56);
  const bezelMesh = new THREE.Mesh(bezelGeo, heroRimMat);
  heroGroup.add(bezelMesh);

  return {
    coinGeo,
    coinMaterial: unifiedCoinMat,
    atlasTex,
    heroGroup,
    heroMaterials: [heroRimMat, heroFaceMat],
  };
}

/**
 * Evaluates articulated 3D shark vertex position given a live jawOpen (0..1) and swimTime,
 * rotating the hinged lower jaw & lower teeth realistically around the jaw joint + 3D tail Z-wave!
 */
export function evaluateArticulatedSharkPoint(
  pt: Shark3DPoint,
  scale: number,
  jawOpen: number, // 0 = cruising cleft, 1 = wide open bite
  swimTime: number,
  direction: 1 | -1 // 1 = Left->Right (+X), -1 = Right->Left (-X)
): { x: number; y: number; z: number } {
  let x = pt.nx;
  let y = pt.ny;
  let z = pt.nz;

  // Articulated lower jaw hinge at (hx = 0.215, hy = -0.042)
  if (pt.part === 'lowerJaw' || pt.part === 'toothLower') {
    const hx = 0.215;
    const hy = -0.042;
    const angle = -(0.14 + jawOpen * 0.56); // rotates downward/open when jawOpen increases
    const dx = x - hx;
    const dy = y - hy;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    x = hx + dx * cosA - dy * sinA;
    y = hy + dx * sinA + dy * cosA;
  } else if (pt.part === 'upperHead' || pt.part === 'toothUpper' || pt.part === 'eye') {
    // Subtle predatory upper-snout lift during wide bite
    const lift = jawOpen * 0.08;
    if (x > 0.22) {
      y += (x - 0.22) * lift * 1.4;
    }
  }

  // Real 3D lateral Z swimming wave along spine & caudal tail fin
  const tailFactor = x < 0.05 ? Math.pow((0.05 - x) / 0.62, 1.65) : 0;
  const swimZ = Math.sin(swimTime * 11.5 - x * 8.5) * 0.085 * tailFactor;
  z += swimZ;

  // Subtle pectoral fin 3D banking flex
  if (pt.part === 'pectoralFin') {
    y += Math.sin(swimTime * 5.2 + Math.abs(z) * 4) * 0.014;
  }

  return {
    x: x * scale * direction,
    y: y * scale,
    z: z * scale,
  };
}

/**
 * Generates a true 3D volumetric Great White Shark made of 3D particles WITH:
 * - Fusiform 3D body & conical snout
 * - Distinct glowing predator eyes (left & right)
 * - Articulated open mouth cleft + hinged lower jaw
 * - Upper & lower rows of sharp gleaming white teeth
 * - 5 sculpted gill slits on each flank
 * - Tall 3D dorsal fin, swept 3D side pectoral fins (+Z & -Z), and 3D crescent caudal tail fin
 */
export function sample3DAnatomicalShark(targetCount = 1000): Shark3DPoint[] {
  const pts: Shark3DPoint[] = [];

  // Helper profile radii ry(x) and rz(x) for fusiform shark body x in [-0.40, +0.50]
  const bodyRadii = (x: number) => {
    if (x >= 0.08) {
      // Forebody to pointed conical snout (+0.50)
      const u = Math.min(1, (x - 0.08) / 0.42);
      const taper = Math.pow(1 - u, 0.72);
      return {
        ryTop: 0.132 * taper + 0.008 * (1 - u),
        ryBot: 0.108 * Math.pow(1 - u, 0.85),
        rz: 0.118 * Math.pow(1 - u, 0.76),
      };
    } else {
      // Midbody tapering back to narrow muscular caudal peduncle (-0.40)
      const u = Math.min(1, (0.08 - x) / 0.48);
      const taper = Math.pow(1 - u * 0.84, 1.18);
      return {
        ryTop: 0.132 * taper,
        ryBot: 0.108 * taper,
        rz: 0.118 * taper,
      };
    }
  };

  // 1. Predator Eyes (both +Z and -Z sides of head: glowing lime-gold iris ring + dark core)
  for (const side of [-1, 1]) {
    const ex = 0.355;
    const ey = 0.032;
    const ez = side * 0.072;
    pts.push({
      nx: ex,
      ny: ey,
      nz: ez + side * 0.006,
      part: 'eye',
      tint: 'dark',
      scaleMul: 1.15,
      peelOrder: 0,
    });
    const ringCount = 10;
    for (let k = 0; k < ringCount; k++) {
      const a = (k / ringCount) * Math.PI * 2;
      pts.push({
        nx: ex + Math.cos(a) * 0.017,
        ny: ey + Math.sin(a) * 0.015,
        nz: ez + side * 0.005,
        part: 'eye',
        tint: 'eyeGlow',
        scaleMul: 0.92,
        peelOrder: 0,
      });
    }
  }

  // 2. Sharp Conical Upper & Lower Teeth Rows lining the 3D U-shaped predator jaws!
  const teethPerRow = 13;
  for (let i = 0; i < teethPerRow; i++) {
    // u spans -1 (left jaw corner) -> 0 (front symphysis) -> +1 (right jaw corner)
    const u = (i / (teethPerRow - 1)) * 2 - 1;
    const absU = Math.abs(u);
    // Upper dental arch
    const ux = 0.455 - absU * 0.195;
    const uz = u * 0.076;
    const uy = -0.022 - absU * 0.014;
    pts.push({
      nx: ux,
      ny: uy,
      nz: uz,
      part: 'toothUpper',
      tint: 'white',
      scaleMul: 0.88,
      peelOrder: 0,
    });
    // Tip of sharp upper tooth pointing slightly down
    pts.push({
      nx: ux - 0.003,
      ny: uy - 0.013,
      nz: uz * 0.96,
      part: 'toothUpper',
      tint: 'white',
      scaleMul: 0.65,
      peelOrder: 0,
    });

    // Lower articulated dental arch
    const lx = 0.425 - absU * 0.18;
    const lz = u * 0.068;
    const ly = -0.044 - absU * 0.008;
    pts.push({
      nx: lx,
      ny: ly,
      nz: lz,
      part: 'toothLower',
      tint: 'white',
      scaleMul: 0.84,
      peelOrder: 0,
    });
    pts.push({
      nx: lx,
      ny: ly + 0.012,
      nz: lz * 0.96,
      part: 'toothLower',
      tint: 'white',
      scaleMul: 0.62,
      peelOrder: 0,
    });
  }

  // 3. Articulated 3D Lower Jaw Chin & Mandible
  const jawSamples = Math.max(48, Math.floor(targetCount * 0.075));
  for (let i = 0; i < jawSamples; i++) {
    const u = Math.random(); // 0 at hinge (0.215) -> 1 at chin tip (0.425)
    const x = 0.215 + u * 0.21;
    const widthZ = 0.078 * Math.pow(1 - u * 0.72, 0.65);
    const angle = Math.random() * Math.PI; // lower semicircle (-Y)
    const z = Math.cos(angle) * widthZ;
    const depthY = (0.042 + (1 - u) * 0.032) * Math.sin(angle);
    const y = -0.045 - depthY;
    pts.push({
      nx: x,
      ny: y,
      nz: z,
      part: 'lowerJaw',
      tint: 'sand',
      scaleMul: 0.94,
      peelOrder: 0,
    });
  }

  // 4. Five 3D Gill Slits on both flanks (x = 0.14..0.22)
  for (const side of [-1, 1]) {
    for (let g = 0; g < 5; g++) {
      const gx = 0.145 + g * 0.017;
      const { rz } = bodyRadii(gx);
      for (let k = -2; k <= 2; k++) {
        const gy = -0.01 + k * 0.014;
        pts.push({
          nx: gx + Math.abs(k) * 0.002,
          ny: gy,
          nz: side * (rz * 0.92),
          part: 'gill',
          tint: 'dark',
          scaleMul: 0.76,
          peelOrder: 0,
        });
      }
    }
  }

  // 5. Tall Swept 3D Dorsal Fin + Second Small Dorsal Fin
  const dorsalSamples = Math.max(70, Math.floor(targetCount * 0.1));
  for (let i = 0; i < dorsalSamples; i++) {
    const h = Math.pow(Math.random(), 0.85); // 0 at base -> 1 at tip
    const baseFront = 0.085 - h * 0.115;
    const baseBack = -0.085 - h * 0.048;
    const s = Math.random();
    const x = baseBack + s * (baseFront - baseBack);
    const y = 0.118 + h * 0.185;
    // 3D airfoil thickness in Z
    const foilZ = (Math.random() - 0.5) * 0.028 * (1 - h * 0.75) * Math.sin(s * Math.PI);
    const isLeadingEdge = s > 0.82 || h > 0.88;
    pts.push({
      nx: x,
      ny: y,
      nz: foilZ,
      part: 'dorsalFin',
      tint: isLeadingEdge ? 'lime' : 'white',
      scaleMul: isLeadingEdge ? 0.95 : 0.9,
      peelOrder: 0,
    });
  }

  // 6. True 3D Swept Side Pectoral Fins (both +Z and -Z wings!)
  const pecSamplesPerSide = Math.max(55, Math.floor(targetCount * 0.085));
  for (const side of [-1, 1]) {
    for (let i = 0; i < pecSamplesPerSide; i++) {
      const span = Math.pow(Math.random(), 0.82); // 0 at body root -> 1 at wingtip
      const chordS = Math.random();
      const leadX = 0.14 - span * 0.165;
      const trailX = -0.02 - span * 0.095;
      const x = trailX + chordS * (leadX - trailX);
      // Extend strongly out in ±Z and downward in -Y for real 3D wingspan!
      const z = side * (0.085 + span * 0.245);
      const y = -0.068 - span * 0.155 + (Math.random() - 0.5) * 0.012 * (1 - span);
      const isEdge = chordS > 0.82 || span > 0.88;
      pts.push({
        nx: x,
        ny: y,
        nz: z,
        part: 'pectoralFin',
        tint: isEdge ? 'lime' : 'sand',
        scaleMul: 0.92,
        peelOrder: 0,
      });
    }
  }

  // 7. 3D Crescent Caudal (Tail) Fin (asymmetrical taller upper lobe + swept lower lobe)
  const tailSamples = Math.max(85, Math.floor(targetCount * 0.11));
  for (let i = 0; i < tailSamples; i++) {
    const isUpper = Math.random() < 0.58;
    const span = Math.pow(Math.random(), 0.84);
    const chord = Math.random();
    if (isUpper) {
      const leadX = -0.37 - span * 0.185;
      const trailX = -0.43 - span * 0.135;
      const x = trailX + chord * (leadX - trailX);
      const y = 0.005 + span * 0.235;
      const z = (Math.random() - 0.5) * 0.024 * (1 - span * 0.7);
      pts.push({
        nx: x,
        ny: y,
        nz: z,
        part: 'tailFin',
        tint: chord > 0.8 || span > 0.86 ? 'lime' : 'white',
        scaleMul: 0.9,
        peelOrder: 0,
      });
    } else {
      const leadX = -0.37 - span * 0.125;
      const trailX = -0.425 - span * 0.09;
      const x = trailX + chord * (leadX - trailX);
      const y = -0.005 - span * 0.165;
      const z = (Math.random() - 0.5) * 0.022 * (1 - span * 0.7);
      pts.push({
        nx: x,
        ny: y,
        nz: z,
        part: 'tailFin',
        tint: span > 0.85 ? 'lime' : 'sand',
        scaleMul: 0.88,
        peelOrder: 0,
      });
    }
  }

  // 8. Fill remaining quota across the 3D Fusiform Body & Conical Upper Snout (carving open the mouth cleft!)
  const remaining = Math.max(180, targetCount - pts.length);
  for (let i = 0; i < remaining; i++) {
    // Stratified x from -0.39 to +0.505
    const u = (i + Math.random()) / remaining;
    const x = -0.39 + u * 0.895;
    const { ryTop, ryBot, rz } = bodyRadii(x);

    // Sample on 3D elliptical shell (with slight volumetric sub-surface depth so it looks solid 3D)
    const theta = Math.random() * Math.PI * 2;
    const shellR = 0.88 + Math.random() * 0.12;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    let y = (sinT >= 0 ? ryTop * sinT : ryBot * sinT) * shellR;
    const z = rz * cosT * shellR;

    // Carve open the mouth cavity under the upper snout (x > 0.22, y < -0.018) because lowerJaw covers the hinged mandible!
    if (x > 0.22 && y < -0.018) {
      y = Math.abs(y) * 0.75 + 0.005;
    }

    const isHead = x > 0.22;
    const tint: Shark3DPoint['tint'] =
      y > ryTop * 0.58
        ? Math.random() > 0.72
          ? 'lime'
          : 'white'
        : y < -ryBot * 0.45
        ? 'sand'
        : 'white';

    pts.push({
      nx: x,
      ny: y,
      nz: z,
      part: isHead ? 'upperHead' : 'body',
      tint,
      scaleMul: 0.96 + (Math.random() - 0.5) * 0.2,
      peelOrder: 0,
    });
  }

  // Compute smooth continuous disintegration peelOrder from tail (-X) to head (+X) with subtle organic noise
  let minScore = Infinity;
  let maxScore = -Infinity;
  const scores = pts.map((p) => {
    const s = p.nx + (Math.random() - 0.5) * 0.12 + p.ny * 0.08;
    if (s < minScore) minScore = s;
    if (s > maxScore) maxScore = s;
    return s;
  });
  const span = Math.max(0.001, maxScore - minScore);
  pts.forEach((p, idx) => {
    p.peelOrder = (scores[idx] - minScore) / span;
  });

  return pts;
}

/**
 * Builds a sleek semi-translucent 3D inner anatomical shark hull group (body, dorsal fin,
 * swept 3D side pectoral fins, caudal tail, articulated lower jaw, glowing 3D eyes, and 3D conical teeth!)
 * so the jumping & swimming sharks have unmistakable 3D volume, lighting, open mouth, teeth, and eyes.
 */
export function create3DSharkHullRig() {
  const root = new THREE.Group();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#141c28'),
    emissive: new THREE.Color('#0a140d'),
    metalness: 0.65,
    roughness: 0.28,
    clearcoat: 0.85,
    clearcoatRoughness: 0.18,
    transparent: true,
    opacity: 0.76,
  });

  const bellyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d8cab0'),
    metalness: 0.35,
    roughness: 0.42,
    transparent: true,
    opacity: 0.55,
  });

  const toothMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffffff'),
    emissive: new THREE.Color('#d9f5c4'),
    emissiveIntensity: 0.25,
    metalness: 0.1,
    roughness: 0.18,
  });

  const eyeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#9eff1a'),
    emissive: new THREE.Color('#9eff1a'),
    emissiveIntensity: 1.6,
    roughness: 0.1,
  });

  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x030406 });

  // Fusiform lathe-like lofted 3D body along X (-0.41 to +0.50)
  const rings = 28;
  const radialSegs = 20;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= rings; i++) {
    const u = i / rings;
    const x = -0.41 + u * 0.91;
    let ryTop = 0.125;
    let ryBot = 0.1;
    let rz = 0.11;
    if (x >= 0.08) {
      const t = Math.min(1, (x - 0.08) / 0.42);
      ryTop = 0.126 * Math.pow(1 - t, 0.72);
      ryBot = 0.098 * Math.pow(1 - t, 0.88);
      rz = 0.112 * Math.pow(1 - t, 0.76);
    } else {
      const t = Math.min(1, (0.08 - x) / 0.49);
      const k = Math.pow(1 - t * 0.86, 1.18);
      ryTop = 0.126 * k;
      ryBot = 0.098 * k;
      rz = 0.112 * k;
    }

    for (let j = 0; j <= radialSegs; j++) {
      const th = (j / radialSegs) * Math.PI * 2;
      const s = Math.sin(th);
      const c = Math.cos(th);
      let y = s >= 0 ? ryTop * s : ryBot * s;
      // Carve upper jaw mouth arch under snout (x > 0.21)
      if (x > 0.21 && y < -0.016) {
        y = -0.016;
      }
      const z = rz * c;
      positions.push(x, y, z);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const torsoGeo = new THREE.BufferGeometry();
  torsoGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  torsoGeo.setIndex(indices);
  torsoGeo.computeVertexNormals();
  const torsoMesh = new THREE.Mesh(torsoGeo, bodyMat);
  root.add(torsoMesh);

  // Dorsal Fin (extruded 3D fin shape)
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0.085, 0.11);
  dorsalShape.quadraticCurveTo(0.015, 0.23, -0.035, 0.305);
  dorsalShape.quadraticCurveTo(-0.045, 0.2, -0.09, 0.105);
  dorsalShape.closePath();
  const dorsalGeo = new THREE.ExtrudeGeometry(dorsalShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  dorsalGeo.translate(0, 0, -0.009);
  root.add(new THREE.Mesh(dorsalGeo, bodyMat));

  // Swept 3D Left & Right Side Pectoral Fins
  const pecShape = new THREE.Shape();
  pecShape.moveTo(0.14, 0);
  pecShape.quadraticCurveTo(0.05, 0.17, -0.035, 0.265);
  pecShape.quadraticCurveTo(-0.06, 0.14, -0.025, 0);
  pecShape.closePath();
  const pecGeo = new THREE.ExtrudeGeometry(pecShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
  });

  const leftPec = new THREE.Mesh(pecGeo, bodyMat);
  leftPec.position.set(0, -0.065, 0.075);
  leftPec.rotation.x = 1.02; // Swept outward in +Z and downward in -Y!
  root.add(leftPec);

  const rightPec = new THREE.Mesh(pecGeo, bodyMat);
  rightPec.position.set(0, -0.065, -0.075);
  rightPec.rotation.x = -1.02; // Swept outward in -Z and downward in -Y!
  root.add(rightPec);

  // Caudal Tail Pivot Group (allows live Z tail wag!)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.37, 0, 0);
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0.022);
  tailShape.quadraticCurveTo(-0.09, 0.15, -0.185, 0.245);
  tailShape.quadraticCurveTo(-0.125, 0.09, -0.075, 0.005);
  tailShape.quadraticCurveTo(-0.11, -0.08, -0.135, -0.17);
  tailShape.quadraticCurveTo(-0.06, -0.1, 0, -0.02);
  tailShape.closePath();
  const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
  });
  tailGeo.translate(0, 0, -0.007);
  tailPivot.add(new THREE.Mesh(tailGeo, bodyMat));
  root.add(tailPivot);

  // Glowing 3D Predator Eyes on both left & right sides of head
  const eyeGeo = new THREE.SphereGeometry(0.017, 14, 14);
  const pupilGeo = new THREE.SphereGeometry(0.009, 10, 10);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(0.355, 0.032, side * 0.068);
    root.add(eye);

    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(0.36, 0.032, side * 0.079);
    root.add(pupil);
  }

  // Upper 3D Conical Sharp White Teeth Row
  const toothConeGeo = new THREE.ConeGeometry(0.0085, 0.026, 6);
  toothConeGeo.rotateX(Math.PI); // Point downward!
  for (let i = 0; i < 11; i++) {
    const u = (i / 10) * 2 - 1;
    const absU = Math.abs(u);
    const tMesh = new THREE.Mesh(toothConeGeo, toothMat);
    tMesh.position.set(0.448 - absU * 0.18, -0.022, u * 0.07);
    root.add(tMesh);
  }

  // Articulated 3D Lower Jaw Pivot Group + Lower Conical Sharp White Teeth Row!
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0.215, -0.042, 0);

  const jawGeo = new THREE.ConeGeometry(0.072, 0.215, 14);
  jawGeo.rotateZ(-Math.PI * 0.5); // Tip points +X
  jawGeo.scale(1, 0.42, 0.92);
  jawGeo.translate(0.105, -0.01, 0);
  const jawMesh = new THREE.Mesh(jawGeo, bellyMat);
  jawPivot.add(jawMesh);

  const lowerToothGeo = new THREE.ConeGeometry(0.0075, 0.023, 6);
  for (let i = 0; i < 9; i++) {
    const u = (i / 8) * 2 - 1;
    const absU = Math.abs(u);
    const ltMesh = new THREE.Mesh(lowerToothGeo, toothMat);
    ltMesh.position.set(0.205 - absU * 0.16, 0.008, u * 0.06);
    jawPivot.add(ltMesh);
  }

  jawPivot.rotation.z = -0.22; // Menacing default open mouth cleft showing white teeth!
  root.add(jawPivot);

  return {
    root,
    jawPivot,
    tailPivot,
    materials: [bodyMat, bellyMat, toothMat, eyeMat],
  };
}

/**
 * Draws precision monumental architectural glyphs for 'M', 'A', 'S' onto a 2D canvas context
 * centered at (cx, cy) with capHeight = 280 and stroke weight = 50, engineered with generous
 * open counters on 'S' so 3D coin medallions form a razor-sharp, balanced 'S' on mobile & desktop.
 */
function drawArchitecturalMASLetter(
  ctx: CanvasRenderingContext2D,
  letter: 'M' | 'A' | 'S',
  cx: number,
  cy: number
) {
  const H = 280;
  const top = cy - H * 0.5;
  const bot = cy + H * 0.5;

  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';

  if (letter === 'M') {
    // Monumental architectural M (width 272, crisp vertical pillars + deep central V-vertex)
    const w = 272;
    const sw = 50;
    const left = cx - w * 0.5;
    const right = cx + w * 0.5;

    ctx.beginPath();
    ctx.moveTo(left, bot);
    ctx.lineTo(left, top);
    ctx.lineTo(left + sw * 1.18, top);
    ctx.lineTo(cx, cy + 28);
    ctx.lineTo(right - sw * 1.18, top);
    ctx.lineTo(right, top);
    ctx.lineTo(right, bot);
    ctx.lineTo(right - sw, bot);
    ctx.lineTo(right - sw, top + 96);
    ctx.lineTo(cx + 16, bot - 26);
    ctx.lineTo(cx - 16, bot - 26);
    ctx.lineTo(left + sw, top + 96);
    ctx.lineTo(left + sw, bot);
    ctx.closePath();
    ctx.fill();
  } else if (letter === 'A') {
    // Monumental architectural A (width 256, open apex counter + crisp crossbar)
    const w = 256;
    const sw = 52;
    const apexHalf = 28;

    ctx.beginPath();
    // Outer A triangle
    ctx.moveTo(cx - w * 0.5, bot);
    ctx.lineTo(cx - apexHalf, top);
    ctx.lineTo(cx + apexHalf, top);
    ctx.lineTo(cx + w * 0.5, bot);
    ctx.lineTo(cx + w * 0.5 - sw * 1.06, bot);
    ctx.lineTo(cx + 46, cy + 68);
    ctx.lineTo(cx - 46, cy + 68);
    ctx.lineTo(cx - w * 0.5 + sw * 1.06, bot);
    ctx.closePath();

    // Inner triangular counter hole (even-odd cutout for crisp open A window!)
    ctx.moveTo(cx, top + 68);
    ctx.lineTo(cx - 32, cy + 22);
    ctx.lineTo(cx + 32, cy + 22);
    ctx.closePath();
    ctx.fill('evenodd');
  } else if (letter === 'S') {
    // Classic high-legibility geometric 'S' spine stroked with crisp 50px ribbon:
    // Balanced 216 x 280 proportion with wide-open upper & lower bowls so coins NEVER clog or distort!
    const sw = 48;
    const rxTop = 78;
    const rxBot = 84;
    const yTopCenter = top + 72; // upper bowl center
    const yBotCenter = bot - 74; // lower bowl center

    ctx.lineWidth = sw;
    ctx.lineCap = 'butt';

    ctx.beginPath();
    // Start at upper-right terminal with clean opening below it
    ctx.moveTo(cx + rxTop * 0.94, yTopCenter - 12);
    // Smooth top arch curving up to top crest and around upper-left bowl
    ctx.bezierCurveTo(
      cx + rxTop * 0.88,
      top + sw * 0.5 - 2,
      cx - rxTop * 0.96,
      top + sw * 0.5 - 2,
      cx - rxTop * 0.96,
      yTopCenter + 2
    );
    // Sweeping S-spine diagonal from upper-left bowl cleanly across center to lower-right bowl
    ctx.bezierCurveTo(
      cx - rxTop * 0.96,
      cy - 14,
      cx + rxBot * 0.98,
      cy + 10,
      cx + rxBot * 0.98,
      yBotCenter - 2
    );
    // Smooth bottom bowl curving down to baseline crest and up to lower-left terminal
    ctx.bezierCurveTo(
      cx + rxBot * 0.98,
      bot - sw * 0.5 + 2,
      cx - rxBot * 0.94,
      bot - sw * 0.5 + 2,
      cx - rxBot * 0.98,
      yBotCenter + 10
    );
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Samples a large, monumental 3D-extruded "M A S" formation in Three.js world space.
 * Uses custom architectural M-A-S geometry + uniform full-height stratified sampling + crisp front contour rim
 * so 'M', 'A', and 'S' look razor-sharp, balanced, and genuinely 3D on both mobile and desktop!
 */
export function sample3DExtrudedMAS({
  totalCount,
  worldSpanX,
  centerYWorld,
  extrudeDepth,
}: {
  totalCount: number;
  worldSpanX: number;
  centerYWorld: number;
  extrudeDepth: number;
}): Mas3DTarget[] {
  const W = 1400;
  const H = 420;
  const off = document.createElement('canvas');
  off.width = W;
  off.height = H;
  const ctx = off.getContext('2d')!;

  const letters: ['M', 'A', 'S'] = ['M', 'A', 'S'];
  const letterWidths = [272, 256, 218];
  const weights = [0.37, 0.32, 0.31];
  const letterGap = 86;

  const totalPxW =
    letterWidths[0] + letterWidths[1] + letterWidths[2] + letterGap * 2;

  let cursor = W * 0.5 - totalPxW * 0.5;
  const centers = letters.map((_, idx) => {
    const c = cursor + letterWidths[idx] * 0.5;
    cursor += letterWidths[idx] + letterGap;
    return c;
  });

  const worldPerPx = worldSpanX / totalPxW;
  const targets: Mas3DTarget[] = [];

  // Deterministic shuffle so uniform subset covers 100% of top, middle, and bottom of every letter!
  const deterministicShuffle = <T,>(arr: T[], seedOffset: number): T[] => {
    let seed = 1337 + seedOffset * 977;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(nextRand() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  };

  letters.forEach((ch, lIdx) => {
    ctx.clearRect(0, 0, W, H);
    drawArchitecturalMASLetter(ctx, ch, centers[lIdx], H * 0.5);

    const img = ctx.getImageData(0, 0, W, H).data;
    const inside = (x: number, y: number) => {
      if (x < 0 || x >= W || y < 0 || y >= H) return false;
      return img[(y * W + x) * 4 + 3] > 125;
    };

    const edgePts: { x: number; y: number }[] = [];
    const facePts: { x: number; y: number }[] = [];
    const step = 2;

    for (let y = step; y < H - step; y += step) {
      for (let x = step; x < W - step; x += step) {
        if (!inside(x, y)) continue;
        const isEdge =
          !inside(x - 3, y) ||
          !inside(x + 3, y) ||
          !inside(x, y - 3) ||
          !inside(x, y + 3);
        const wx = (x - W * 0.5) * worldPerPx;
        const wy = centerYWorld + (H * 0.5 - y) * worldPerPx;
        if (isEdge) {
          edgePts.push({ x: wx, y: wy });
        } else {
          facePts.push({ x: wx, y: wy });
        }
      }
    }

    deterministicShuffle(edgePts, lIdx * 3 + 1);
    deterministicShuffle(facePts, lIdx * 3 + 2);

    const quota = Math.max(240, Math.round(totalCount * weights[lIdx]));
    // High-volume solid fill: 20% crisp front perimeter rim (+Z), 54% dense multi-depth interior core, 20% 3D extruded bevel walls, 6% back rim
    const frontEdgeQuota = Math.floor(quota * 0.2);
    const frontFillQuota = Math.floor(quota * 0.54);
    const wallQuota = Math.floor(quota * 0.2);
    const backQuota = Math.max(0, quota - frontEdgeQuota - frontFillQuota - wallQuota);

    // 1. Crisp front-face perimeter contour ring (+Z)
    for (let i = 0; i < frontEdgeQuota && edgePts.length > 0; i++) {
      const idx = Math.floor(((i + 0.5) / frontEdgeQuota) * edgePts.length) % edgePts.length;
      const pt = edgePts[idx];
      targets.push({
        x: pt.x,
        y: pt.y,
        z: extrudeDepth * 0.5,
        letterIndex: lIdx as 0 | 1 | 2,
        isSideWall: false,
        tint: i % 9 === 0 ? 'lime' : 'white',
        disintegrationOrder: 0,
      });
    }

    // 2. Dense volumetric front & sub-surface interior fill (zero empty pockets inside strokes!)
    const facePool = facePts.length > 0 ? facePts : edgePts;
    for (let i = 0; i < frontFillQuota && facePool.length > 0; i++) {
      const idx = Math.floor(((i + 0.5) / frontFillQuota) * facePool.length) % facePool.length;
      const pt = facePool[idx];
      // Pack both front plane (+0.5 * depth) and dense sub-layer (+0.18..+0.48 * depth) for rich 3D volume
      const zVol =
        i % 3 === 0
          ? extrudeDepth * (0.16 + (i % 7) * 0.045)
          : extrudeDepth * 0.5 + (Math.random() - 0.5) * 0.025;
      targets.push({
        x: pt.x + (Math.random() - 0.5) * 0.018,
        y: pt.y + (Math.random() - 0.5) * 0.018,
        z: zVol,
        letterIndex: lIdx as 0 | 1 | 2,
        isSideWall: false,
        tint: i % 11 === 0 ? 'lime' : i % 7 === 0 ? 'sand' : 'white',
        disintegrationOrder: 0,
      });
    }

    // 3. True 3D Z-extruded side walls (-Z..+Z)
    for (let i = 0; i < wallQuota && edgePts.length > 0; i++) {
      const idx = Math.floor(((i + 0.5) / wallQuota) * edgePts.length) % edgePts.length;
      const pt = edgePts[idx];
      const zLayer = -extrudeDepth * 0.48 + ((i % 6) / 5) * extrudeDepth * 0.88;
      targets.push({
        x: pt.x,
        y: pt.y,
        z: zLayer,
        letterIndex: lIdx as 0 | 1 | 2,
        isSideWall: true,
        tint: zLayer > 0 ? 'sand' : i % 3 === 0 ? 'lime' : 'gold',
        disintegrationOrder: 0,
      });
    }

    // 4. Back structural depth face (-Z)
    for (let i = 0; i < backQuota && edgePts.length > 0; i++) {
      const idx = Math.floor(((i + 0.5) / backQuota) * edgePts.length) % edgePts.length;
      const pt = edgePts[idx];
      targets.push({
        x: pt.x,
        y: pt.y,
        z: -extrudeDepth * 0.5,
        letterIndex: lIdx as 0 | 1 | 2,
        isSideWall: true,
        tint: 'sand',
        disintegrationOrder: 0,
      });
    }
  });

  // Assign smooth continuous disintegrationOrder along X so M -> A -> S forms continuously as the shark flies across
  let minX = Infinity;
  let maxX = -Infinity;
  for (const t of targets) {
    if (t.x < minX) minX = t.x;
    if (t.x > maxX) maxX = t.x;
  }
  const spanX = Math.max(0.01, maxX - minX);
  for (const t of targets) {
    const normX = (t.x - minX) / spanX;
    t.disintegrationOrder = Math.max(
      0,
      Math.min(1, normX * 0.88 + Math.random() * 0.12)
    );
  }

  return targets;
}

/**
 * Generates a 3D stack/bundle of currency notes (with central wrapper strap + fluttering loose notes)
 * constructed out of 3D E-Cell logo particles!
 */
export function sample3DMoneyBundle(count = 240): MoneyBundle3DPoint[] {
  const pts: MoneyBundle3DPoint[] = [];
  // Dimensions of 3D currency bundle brick in local space
  const W = 0.88; // bill length
  const H = 0.42; // bill width
  const D = 0.34; // thick stack of bills

  const coreCount = Math.floor(count * 0.86);
  const flutterCount = count - coreCount;

  for (let i = 0; i < coreCount; i++) {
    // Concentrate points on outer surfaces and edges of the 3D currency brick so its 3D rectangular wad shape & band are crystal clear!
    const face = i % 6;
    let lx = (Math.random() - 0.5) * W;
    let ly = (Math.random() - 0.5) * H;
    let lz = (Math.random() - 0.5) * D;

    if (face === 0) ly = H * 0.5;
    else if (face === 1) ly = -H * 0.5;
    else if (face === 2) lz = D * 0.5;
    else if (face === 3) lz = -D * 0.5;
    else if (face === 4) lx = W * 0.5;
    else lx = -W * 0.5;

    // Slight curved currency wad flex
    ly += Math.cos((lx / (W * 0.5)) * 1.2) * 0.045;

    // Central currency paper strap around the bundle (|lx| < 0.12)
    const isBand = Math.abs(lx) < 0.125;
    pts.push({
      lx,
      ly,
      lz,
      isBand,
      isFlutterBill: false,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // Trailing loose fluttering 3D notes peeling slightly off the thrown bundle
  for (let i = 0; i < flutterCount; i++) {
    pts.push({
      lx: (Math.random() - 0.5) * W * 1.35,
      ly: (Math.random() - 0.5) * H * 1.45,
      lz: (Math.random() - 0.5) * D * 1.45,
      isBand: false,
      isFlutterBill: true,
      phase: Math.random() * Math.PI * 2,
    });
  }

  return pts;
}
