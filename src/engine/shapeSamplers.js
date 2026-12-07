/**
 * Pre-renders crisp circular E-Cell logo sprite variants at 64x64
 * so thousands of tiny circular logos draw at 60-120fps with zero outer artifacts.
 */
export function createECellSpriteVariants(baseImage) {
  const size = 64;

  const makeTinted = (rMul, gMul, bMul, glowColor = null) => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');

    // Strictly clip to clean circle
    ctx.save();
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.47, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    ctx.drawImage(baseImage, 2, 2, size - 4, size - 4);

    // Apply color tinting while preserving the dark 'e' and 16 sun dots inside
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = `rgb(${Math.round(255 * rMul)}, ${Math.round(255 * gMul)}, ${Math.round(255 * bMul)})`;
    ctx.fillRect(0, 0, size, size);

    ctx.restore();

    // Restore crisp circular alpha mask
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.47, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (glowColor) {
      const out = document.createElement('canvas');
      out.width = size;
      out.height = size;
      const octx = out.getContext('2d');
      octx.shadowColor = glowColor;
      octx.shadowBlur = 4;
      octx.drawImage(c, 0, 0);
      return out;
    }

    return c;
  };

  return {
    white: makeTinted(1.0, 1.0, 1.0),
    sand: makeTinted(0.91, 0.85, 0.73),
    lime: makeTinted(0.64, 1.0, 0.14, 'rgba(158, 255, 26, 0.45)'),
    gold: makeTinted(0.95, 0.84, 0.55),
  };
}

/**
 * Draws a sleek shark silhouette facing +X (nose at +0.5, crescent tail at -0.5, dorsal fin at -Y)
 * and samples stratified normalized coordinates so the shark is clearly recognizable as a shark
 * formed entirely out of E-Cell circular logos.
 */
export function sampleSharkSilhouette(targetCount = 900) {
  const W = 520;
  const H = 260;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#ffffff';

  const cx = W * 0.5;
  const cy = H * 0.54;

  ctx.beginPath();
  // Pointed shark snout (+X)
  ctx.moveTo(cx + 225, cy - 4);
  // Upper forehead & arched muscular back toward tall dorsal fin
  ctx.bezierCurveTo(cx + 182, cy - 30, cx + 108, cy - 44, cx + 44, cy - 46);
  // Iconic tall sharp dorsal fin
  ctx.bezierCurveTo(cx + 24, cy - 82, cx - 2, cy - 108, cx - 24, cy - 116);
  ctx.bezierCurveTo(cx - 16, cy - 86, cx - 18, cy - 62, cx - 28, cy - 44);
  // Posterior dorsal ridge tapering to caudal peduncle
  ctx.bezierCurveTo(cx - 76, cy - 36, cx - 126, cy - 22, cx - 162, cy - 13);
  // Upper lobe of sharp crescent shark tail fin
  ctx.bezierCurveTo(cx - 190, cy - 48, cx - 216, cy - 78, cx - 236, cy - 92);
  ctx.bezierCurveTo(cx - 222, cy - 52, cx - 206, cy - 20, cx - 196, cy - 3);
  // Lower lobe of shark tail fin
  ctx.bezierCurveTo(cx - 206, cy + 16, cx - 218, cy + 44, cx - 226, cy + 66);
  ctx.bezierCurveTo(cx - 202, cy + 48, cx - 180, cy + 24, cx - 162, cy + 9);
  // Belly contour from tail forward toward pectoral fin
  ctx.bezierCurveTo(cx - 120, cy + 18, cx - 64, cy + 30, cx - 12, cy + 34);
  // Swept shark pectoral fin
  ctx.bezierCurveTo(cx + 6, cy + 62, cx + 2, cy + 88, cx - 10, cy + 102);
  ctx.bezierCurveTo(cx + 22, cy + 86, cx + 46, cy + 58, cx + 62, cy + 34);
  // Lower jaw & sharp shark under-snout back to nose tip
  ctx.bezierCurveTo(cx + 122, cy + 32, cx + 180, cy + 18, cx + 225, cy - 4);
  ctx.closePath();
  ctx.fill();

  const imgData = ctx.getImageData(0, 0, W, H).data;
  const isInside = (x, y) => {
    if (x < 0 || x >= W || y < 0 || y >= H) return false;
    return imgData[(y * W + x) * 4 + 3] > 128;
  };

  const contourCandidates = [];
  const interiorCandidates = [];

  const step = 3;
  for (let y = step; y < H - step; y += step) {
    for (let x = step; x < W - step; x += step) {
      if (!isInside(x, y)) continue;
      const boundary =
        !isInside(x - step, y) ||
        !isInside(x + step, y) ||
        !isInside(x, y - step) ||
        !isInside(x, y + step);
      const nx = (x - cx) / 460;
      const ny = (y - cy) / 460;
      if (boundary) {
        contourCandidates.push({ nx, ny, isEdge: true });
      } else {
        interiorCandidates.push({
          nx: nx + (Math.random() - 0.5) * 0.005,
          ny: ny + (Math.random() - 0.5) * 0.005,
          isEdge: false,
        });
      }
    }
  }

  // Shuffle deterministically-ish for uniform coverage
  const shuffle = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  };

  shuffle(contourCandidates);
  shuffle(interiorCandidates);

  const edgeQuota = Math.min(contourCandidates.length, Math.floor(targetCount * 0.36));
  const bodyQuota = Math.max(0, targetCount - edgeQuota);

  const selected = [];
  for (let i = 0; i < edgeQuota; i++) {
    selected.push(contourCandidates[i]);
  }
  for (let i = 0; i < bodyQuota; i++) {
    if (interiorCandidates.length > 0) {
      selected.push(interiorCandidates[i % interiorCandidates.length]);
    }
  }

  return selected;
}

/**
 * Samples target positions for 'M', 'A', 'S' individually so they form one by one:
 * first M (letterIndex = 0), then A (letterIndex = 1), and last S (letterIndex = 2).
 * Positioned horizontally in the exact middle (x = width/2) and just above the bottom
 * water surface with comfortable padding.
 */
export function sampleMASLetters({
  width,
  height,
  masCenterY,
  fontSize,
  letterGap,
  totalCount,
}) {
  const letters = ['M', 'A', 'S'];
  const weights = [0.38, 0.32, 0.30]; // M has slightly more stroke area than A and S

  const off = document.createElement('canvas');
  off.width = Math.max(320, Math.floor(width));
  off.height = Math.max(240, Math.floor(height));
  const ctx = off.getContext('2d');

  const fontSpec = `800 ${Math.round(fontSize)}px "Syne", "Plus Jakarta Sans", sans-serif`;
  ctx.font = fontSpec;
  ctx.textBaseline = 'middle';

  const widths = letters.map((ch) => ctx.measureText(ch).width);
  const totalTextWidth =
    widths[0] + widths[1] + widths[2] + letterGap * 2;

  let cursorX = width * 0.5 - totalTextWidth * 0.5;
  const letterCenters = letters.map((_, idx) => {
    const cx = cursorX + widths[idx] * 0.5;
    cursorX += widths[idx] + letterGap;
    return cx;
  });

  const resultByLetter = [[], [], []];

  letters.forEach((ch, idx) => {
    ctx.clearRect(0, 0, off.width, off.height);
    ctx.font = fontSpec;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(ch, letterCenters[idx], masCenterY);

    const pad = Math.ceil(fontSize * 0.85);
    const minX = Math.max(0, Math.floor(letterCenters[idx] - pad));
    const maxX = Math.min(off.width - 1, Math.ceil(letterCenters[idx] + pad));
    const minY = Math.max(0, Math.floor(masCenterY - pad));
    const maxY = Math.min(off.height - 1, Math.ceil(masCenterY + pad));

    const boxW = Math.max(1, maxX - minX + 1);
    const boxH = Math.max(1, maxY - minY + 1);
    const data = ctx.getImageData(minX, minY, boxW, boxH).data;

    const inside = (lx, ly) => {
      if (lx < 0 || lx >= boxW || ly < 0 || ly >= boxH) return false;
      return data[(ly * boxW + lx) * 4 + 3] > 120;
    };

    const edges = [];
    const fills = [];
    const step = width < 640 ? 2 : 3;

    for (let ly = 1; ly < boxH - 1; ly += step) {
      for (let lx = 1; lx < boxW - 1; lx += step) {
        if (!inside(lx, ly)) continue;
        const isEdge =
          !inside(lx - step, ly) ||
          !inside(lx + step, ly) ||
          !inside(lx, ly - step) ||
          !inside(lx, ly + step);
        const px = minX + lx + (Math.random() - 0.5) * 1.2;
        const py = minY + ly + (Math.random() - 0.5) * 1.2;
        if (isEdge) {
          edges.push({ x: px, y: py, isEdge: true, letterIndex: idx });
        } else {
          fills.push({ x: px, y: py, isEdge: false, letterIndex: idx });
        }
      }
    }

    for (let i = edges.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [edges[i], edges[j]] = [edges[j], edges[i]];
    }
    for (let i = fills.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [fills[i], fills[j]] = [fills[j], fills[i]];
    }

    const quota = Math.max(80, Math.round(totalCount * weights[idx]));
    const edgeTake = Math.min(edges.length, Math.floor(quota * 0.42));
    const fillTake = Math.max(0, quota - edgeTake);

    for (let i = 0; i < edgeTake; i++) {
      resultByLetter[idx].push(edges[i]);
    }
    const pool = fills.length > 0 ? fills : edges;
    if (pool.length > 0) {
      for (let i = 0; i < fillTake; i++) {
        const pt = pool[i % pool.length];
        resultByLetter[idx].push({
          x: pt.x + (i >= pool.length ? (Math.random() - 0.5) * 1.6 : 0),
          y: pt.y + (i >= pool.length ? (Math.random() - 0.5) * 1.6 : 0),
          isEdge: pt.isEdge,
          letterIndex: idx,
        });
      }
    }
  });

  return {
    byLetter: resultByLetter,
    allTargets: [...resultByLetter[0], ...resultByLetter[1], ...resultByLetter[2]],
    bounds: {
      left: width * 0.5 - totalTextWidth * 0.5,
      right: width * 0.5 + totalTextWidth * 0.5,
      top: masCenterY - fontSize * 0.55,
      bottom: masCenterY + fontSize * 0.55,
    },
  };
}
