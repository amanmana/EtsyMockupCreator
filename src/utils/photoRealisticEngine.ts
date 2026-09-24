/**
 * Photorealistic Rendering Engine for Etsy Mockups
 * Crafts authentic, commercial-grade product photography scenes
 * with physical shadows, natural textile drape, realistic wood grain,
 * and genuine fabric weave blending.
 */

// Helper for noise/grain texture cache to avoid recalculating every frame
let noiseCanvasCache: HTMLCanvasElement | null = null;
function getNoisePattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (!noiseCanvasCache) {
    noiseCanvasCache = document.createElement('canvas');
    noiseCanvasCache.width = 128;
    noiseCanvasCache.height = 128;
    const nCtx = noiseCanvasCache.getContext('2d');
    if (nCtx) {
      const imgData = nCtx.createImageData(128, 128);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const val = Math.floor(Math.random() * 255);
        d[i] = val;
        d[i + 1] = val;
        d[i + 2] = val;
        d[i + 3] = 18; // Very subtle noise
      }
      nCtx.putImageData(imgData, 0, 0);
    }
  }
  return ctx.createPattern(noiseCanvasCache, 'repeat');
}

/**
 * 1. PHOTOREALISTIC HARDWOOD OAK FLOOR
 * Renders individual interlocking wooden parquet planks with authentic grain,
 * subtle board color variations, seams, and natural light falloff.
 */
export function drawPhotorealisticFloor(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // Base warm ambient gradient (window sunlight from top-left)
  const roomGrad = ctx.createRadialGradient(w * 0.25, h * 0.15, 100, w * 0.6, h * 0.6, w * 0.95);
  roomGrad.addColorStop(0, '#fbf8f3');
  roomGrad.addColorStop(0.5, '#ede4d4');
  roomGrad.addColorStop(1, '#dfd3c0');
  ctx.fillStyle = roomGrad;
  ctx.fillRect(0, 0, w, h);

  // Hardwood Planks (horizontal planks with staggered joints)
  const plankHeight = 135;
  const numPlanks = Math.ceil(h / plankHeight) + 1;
  const plankTones = [
    { base: '#e8dccb', grain: '#d0c1ad' },
    { base: '#ebd7bf', grain: '#cbaf91' },
    { base: '#ecdcc8', grain: '#d5c4ae' },
    { base: '#e4d2bc', grain: '#c5b198' },
    { base: '#f0e0cd', grain: '#d6c0a8' },
    { base: '#dfcdb7', grain: '#beaa92' },
  ];

  ctx.save();
  for (let i = 0; i < numPlanks; i++) {
    const py = i * plankHeight;
    const tone = plankTones[i % plankTones.length];

    // Plank base
    const pGrad = ctx.createLinearGradient(0, py, 0, py + plankHeight);
    pGrad.addColorStop(0, tone.base);
    pGrad.addColorStop(0.5, tone.grain);
    pGrad.addColorStop(1, tone.base);
    ctx.fillStyle = pGrad;
    ctx.fillRect(0, py, w, plankHeight);

    // Fine organic wood grain lines
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.strokeStyle = '#6e563d';
    ctx.lineWidth = 1.2;
    for (let g = 0; g < 6; g++) {
      const gy = py + (plankHeight / 6) * g + (Math.sin(i * 3 + g) * 8);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(w * 0.25, gy - 6, w * 0.6, gy + 8, w, gy - 2);
      ctx.stroke();
    }
    ctx.restore();

    // Plank horizontal groove/seam with light bevel
    ctx.fillStyle = 'rgba(75, 55, 35, 0.32)'; // Deep groove
    ctx.fillRect(0, py + plankHeight - 2, w, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)'; // Top edge bevel highlight
    ctx.fillRect(0, py, w, 1.5);

    // Staggered vertical plank joints
    const jointOffset = (i % 3) * 680 + 350;
    for (let jx = jointOffset; jx < w; jx += 950) {
      ctx.fillStyle = 'rgba(75, 55, 35, 0.4)';
      ctx.fillRect(jx, py, 2, plankHeight);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(jx + 2, py, 1.5, plankHeight);
    }
  }

  // Soft directional room shadow overlay (vignette + sunlight beam)
  const sunBeam = ctx.createLinearGradient(0, 0, w, h);
  sunBeam.addColorStop(0, 'rgba(255, 252, 242, 0.35)');
  sunBeam.addColorStop(0.4, 'transparent');
  sunBeam.addColorStop(1, 'rgba(40, 25, 15, 0.12)');
  ctx.fillStyle = sunBeam;
  ctx.fillRect(0, 0, w, h);

  ctx.restore();
}

/**
 * 2. PHOTOREALISTIC FOLDED DENIM JEANS
 * Folded indigo denim with authentic washed fade, pocket curve,
 * copper rivet, and gold twill stitching.
 */
export function drawPhotorealisticDenim(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save();

  // Multi-tier drop shadow under folded jeans
  ctx.save();
  ctx.shadowColor = 'rgba(20, 15, 10, 0.35)';
  ctx.shadowBlur = 45;
  ctx.shadowOffsetX = 18;
  ctx.shadowOffsetY = 28;
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, [18, 28, 22, 16]);
  ctx.fill();
  ctx.restore();

  // Contact shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 15;
  ctx.shadowOffsetX = 8;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, [18, 28, 22, 16]);
  ctx.fill();
  ctx.restore();

  // Clip to jeans body for texturing
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, [18, 28, 22, 16]);
  ctx.clip();

  // Base Indigo gradient
  const denimGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  denimGrad.addColorStop(0, '#2d3f66');
  denimGrad.addColorStop(0.3, '#3b5585');
  denimGrad.addColorStop(0.6, '#243454');
  denimGrad.addColorStop(1, '#1b263b');
  ctx.fillStyle = denimGrad;
  ctx.fillRect(x, y, w, h);

  // Stone-washed center thigh fade
  const washGrad = ctx.createRadialGradient(x + w * 0.45, y + h * 0.45, 30, x + w * 0.45, y + h * 0.45, w * 0.55);
  washGrad.addColorStop(0, 'rgba(147, 180, 222, 0.55)');
  washGrad.addColorStop(0.5, 'rgba(74, 105, 153, 0.25)');
  washGrad.addColorStop(1, 'transparent');
  ctx.fillStyle = washGrad;
  ctx.fillRect(x, y, w, h);

  // Micro-denim twill diagonal weave
  const noisePattern = getNoisePattern(ctx);
  if (noisePattern) {
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = noisePattern;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  // Realistic Front Pocket Arc
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x + w * 0.15, y + 140, 180, -0.2 * Math.PI, 0.35 * Math.PI);
  ctx.stroke();

  // Pocket double gold topstitch
  ctx.save();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(x + w * 0.15, y + 140, 184, -0.2 * Math.PI, 0.35 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w * 0.15, y + 140, 192, -0.2 * Math.PI, 0.35 * Math.PI);
  ctx.stroke();
  ctx.restore();

  // Copper Rivet on pocket corner
  const rivetX = x + w * 0.48;
  const rivetY = y + 255;
  ctx.save();
  ctx.beginPath();
  ctx.arc(rivetX, rivetY, 7, 0, Math.PI * 2);
  const rivetGrad = ctx.createRadialGradient(rivetX - 2, rivetY - 2, 1, rivetX, rivetY, 7);
  rivetGrad.addColorStop(0, '#f59e0b');
  rivetGrad.addColorStop(0.6, '#b45309');
  rivetGrad.addColorStop(1, '#78350f');
  ctx.fillStyle = rivetGrad;
  ctx.fill();
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // Folded cuff shadow across the jeans
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.fillRect(x, y + h * 0.48, w, 14);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
  ctx.fillRect(x, y + h * 0.48 + 14, w, 4);

  // Vertical side seam stitching
  ctx.save();
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(x + 35, y);
  ctx.lineTo(x + 35, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 42, y);
  ctx.lineTo(x + 42, y + h);
  ctx.stroke();
  ctx.restore();

  ctx.restore(); // end clip
  ctx.restore();
}

/**
 * 3. PHOTOREALISTIC DESIGNER SUNGLASSES
 * Translucent tortoiseshell acetate frame with shaded gradient lenses and gold hinge.
 */
export function drawPhotorealisticSunglasses(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);

  // Cast drop shadow on the wood floor
  ctx.save();
  ctx.shadowColor = 'rgba(20, 15, 10, 0.35)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = 12;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = '#0f172a';
  // Left rim shadow
  ctx.beginPath();
  ctx.roundRect(0, 0, 145, 95, 28);
  ctx.roundRect(175, 0, 145, 95, 28);
  ctx.fill();
  ctx.restore();

  // Sunglass Rims (Tortoiseshell / Amber acetate)
  const drawRim = (rx: number, ry: number) => {
    ctx.save();
    // Outer frame
    ctx.beginPath();
    ctx.roundRect(rx, ry, 145, 95, 28);
    const frameGrad = ctx.createLinearGradient(rx, ry, rx + 145, ry + 95);
    frameGrad.addColorStop(0, '#451a03');
    frameGrad.addColorStop(0.3, '#78350f');
    frameGrad.addColorStop(0.7, '#271003');
    frameGrad.addColorStop(1, '#451a03');
    ctx.fillStyle = frameGrad;
    ctx.fill();

    // Inner dark tinted polarized lens
    ctx.beginPath();
    ctx.roundRect(rx + 10, ry + 10, 125, 75, 20);
    const lensGrad = ctx.createLinearGradient(rx + 10, ry + 10, rx + 10, ry + 85);
    lensGrad.addColorStop(0, '#0f172a');
    lensGrad.addColorStop(0.4, '#1e293b');
    lensGrad.addColorStop(1, '#334155');
    ctx.fillStyle = lensGrad;
    ctx.fill();

    // Lens specular glare / sunlight reflection
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(rx + 10, ry + 10, 125, 75, 20);
    ctx.clip();
    const glare = ctx.createLinearGradient(rx + 10, ry + 10, rx + 135, ry + 85);
    glare.addColorStop(0, 'rgba(255, 255, 255, 0.45)');
    glare.addColorStop(0.35, 'rgba(255, 255, 255, 0.08)');
    glare.addColorStop(0.6, 'transparent');
    glare.addColorStop(1, 'rgba(255, 255, 255, 0.18)');
    ctx.fillStyle = glare;
    ctx.fillRect(rx + 10, ry + 10, 125, 75);
    ctx.restore();

    ctx.restore();
  };

  drawRim(0, 0); // Left lens
  drawRim(175, 0); // Right lens

  // Bridge
  ctx.save();
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.roundRect(140, 22, 40, 12, 5);
  ctx.fill();
  // Gold metal hinge accent
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(142, 25, 6, 6);
  ctx.fillRect(172, 25, 6, 6);
  ctx.restore();

  // Temples (folded back)
  ctx.fillStyle = '#271003';
  ctx.fillRect(-8, 14, 12, 24);
  ctx.fillRect(316, 14, 12, 24);

  ctx.restore();
}

/**
 * 4. PHOTOREALISTIC COTTON T-SHIRT SCULPTURE
 * Real curved drop shoulders, double-stitched crewneck collar,
 * inside collar depth & label, rolled sleeve cuffs, and authentic
 * multi-tier fabric wrinkles and shadows.
 */
export function drawPhotorealisticTShirtBody(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  colorTone: 'white' | 'cream' | 'heather_grey' | 'black' = 'white'
) {
  ctx.save();

  // Fabric color palette
  let fabricBase = '#faf7f2';
  let fabricShadow = '#e2ded5';
  let fabricHighlight = '#ffffff';

  if (colorTone === 'cream') {
    fabricBase = '#f4ede1';
    fabricShadow = '#ddd1be';
    fabricHighlight = '#fbf7f0';
  } else if (colorTone === 'heather_grey') {
    fabricBase = '#e2e8f0';
    fabricShadow = '#cbd5e1';
    fabricHighlight = '#f1f5f9';
  } else if (colorTone === 'black') {
    fabricBase = '#262626';
    fabricShadow = '#171717';
    fabricHighlight = '#383838';
  }

  // T-Shirt Contour Path Helper
  const defineTShirtPath = () => {
    ctx.beginPath();
    // Neckline collar arc
    ctx.moveTo(sx + sw * 0.38, sy + 65);
    ctx.bezierCurveTo(sx + sw * 0.44, sy + 135, sx + sw * 0.56, sy + 135, sx + sw * 0.62, sy + 65);

    // Right shoulder (relaxed curve)
    ctx.bezierCurveTo(sx + sw * 0.72, sy + 95, sx + sw * 0.82, sy + 135, sx + sw * 0.88, sy + 165);

    // Right sleeve outer curve
    ctx.bezierCurveTo(sx + sw * 0.94, sy + 260, sx + sw * 0.98, sy + 380, sx + sw * 0.97, sy + 440);
    // Right rolled sleeve cuff
    ctx.bezierCurveTo(sx + sw * 0.93, sy + 470, sx + sw * 0.85, sy + 480, sx + sw * 0.81, sy + 460);
    // Right underarm
    ctx.bezierCurveTo(sx + sw * 0.79, sy + 400, sx + sw * 0.77, sy + 360, sx + sw * 0.75, sy + 410);

    // Right waist drape (gentle organic inward curve with subtle ripple)
    ctx.bezierCurveTo(sx + sw * 0.74, sy + 700, sx + sw * 0.76, sy + 1100, sx + sw * 0.75, sy + sh);

    // Bottom hem curve
    ctx.bezierCurveTo(sx + sw * 0.5, sy + sh + 24, sx + sw * 0.25, sy + sh + 24, sx + sw * 0.25, sy + sh);

    // Left waist drape
    ctx.bezierCurveTo(sx + sw * 0.24, sy + 1100, sx + sw * 0.26, sy + 700, sx + sw * 0.25, sy + 410);

    // Left underarm
    ctx.bezierCurveTo(sx + sw * 0.23, sy + 360, sx + sw * 0.21, sy + 400, sx + sw * 0.19, sy + 460);
    // Left rolled sleeve cuff
    ctx.bezierCurveTo(sx + sw * 0.15, sy + 480, sx + sw * 0.07, sy + 470, sx + sw * 0.03, sy + 440);
    // Left sleeve outer curve
    ctx.bezierCurveTo(sx + sw * 0.02, sy + 380, sx + sw * 0.06, sy + 260, sx + sw * 0.12, sy + 165);

    // Left shoulder (relaxed curve)
    ctx.bezierCurveTo(sx + sw * 0.18, sy + 135, sx + sw * 0.28, sy + 95, sx + sw * 0.38, sy + 65);
    ctx.closePath();
  };

  // 1. Multi-tier Realistic Drop Shadow
  // Soft ambient wide room shadow
  ctx.save();
  ctx.shadowColor = 'rgba(25, 18, 12, 0.22)';
  ctx.shadowBlur = 60;
  ctx.shadowOffsetX = 18;
  ctx.shadowOffsetY = 32;
  defineTShirtPath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  // Contact ground shadow
  ctx.save();
  ctx.shadowColor = 'rgba(15, 10, 5, 0.35)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetX = 8;
  ctx.shadowOffsetY = 14;
  defineTShirtPath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  // 2. Base Fabric Lighting Gradient
  ctx.save();
  defineTShirtPath();
  ctx.clip();

  const baseGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
  baseGrad.addColorStop(0, fabricHighlight);
  baseGrad.addColorStop(0.3, fabricBase);
  baseGrad.addColorStop(0.7, fabricBase);
  baseGrad.addColorStop(1, fabricShadow);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(sx, sy, sw, sh + 40);

  // Directional window sunlight from top-left
  const sunLight = ctx.createRadialGradient(sx + sw * 0.3, sy + sh * 0.2, 80, sx + sw * 0.5, sy + sh * 0.5, sw * 0.8);
  sunLight.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
  sunLight.addColorStop(0.6, 'transparent');
  sunLight.addColorStop(1, 'rgba(30, 20, 10, 0.14)');
  ctx.fillStyle = sunLight;
  ctx.fillRect(sx, sy, sw, sh + 40);

  // Cotton Micro-texture weave
  const noise = getNoisePattern(ctx);
  if (noise) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = noise;
    ctx.fillRect(sx, sy, sw, sh + 40);
    ctx.restore();
  }

  // 3. Realistic Fabric Wrinkles & Body Drape
  // We sculpt realistic soft light & dark creases across chest, waist, and sleeves
  const drawCrease = (
    x1: number,
    y1: number,
    cx1: number,
    cy1: number,
    cx2: number,
    cy2: number,
    x2: number,
    y2: number,
    width = 8,
    intensity = 0.08
  ) => {
    // Shadow line
    ctx.save();
    ctx.strokeStyle = `rgba(15, 12, 10, ${intensity * 1.5})`;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(cx1, cy1, cx2, cy2, x2, y2);
    ctx.stroke();

    // Highlight ridge line right above the shadow
    ctx.strokeStyle = `rgba(255, 255, 255, ${intensity * 2.2})`;
    ctx.lineWidth = width * 0.7;
    ctx.beginPath();
    ctx.moveTo(x1, y1 - width * 0.8);
    ctx.bezierCurveTo(cx1, cy1 - width * 0.8, cx2, cy2 - width * 0.8, x2, y2 - width * 0.8);
    ctx.stroke();
    ctx.restore();
  };

  // Shoulder and chest natural tension creases
  drawCrease(
    sx + sw * 0.35,
    sy + 240,
    sx + sw * 0.45,
    sy + 260,
    sx + sw * 0.55,
    sy + 260,
    sx + sw * 0.65,
    sy + 240,
    14,
    0.05
  );

  // Left sleeve roll crease
  drawCrease(
    sx + sw * 0.08,
    sy + 420,
    sx + sw * 0.12,
    sy + 430,
    sx + sw * 0.16,
    sy + 425,
    sx + sw * 0.18,
    sy + 410,
    10,
    0.08
  );

  // Right sleeve roll crease
  drawCrease(
    sx + sw * 0.92,
    sy + 420,
    sx + sw * 0.88,
    sy + 430,
    sx + sw * 0.84,
    sy + 425,
    sx + sw * 0.82,
    sy + 410,
    10,
    0.08
  );

  // Mid-torso gentle diagonal drape
  drawCrease(
    sx + sw * 0.28,
    sy + 520,
    sx + sw * 0.38,
    sy + 550,
    sx + sw * 0.45,
    sy + 560,
    sx + sw * 0.52,
    sy + 540,
    16,
    0.04
  );

  drawCrease(
    sx + sw * 0.48,
    sy + 550,
    sx + sw * 0.58,
    sy + 570,
    sx + sw * 0.66,
    sy + 560,
    sx + sw * 0.72,
    sy + 530,
    14,
    0.04
  );

  // Lower stomach and hem folds
  drawCrease(
    sx + sw * 0.29,
    sy + 1020,
    sx + sw * 0.42,
    sy + 1050,
    sx + sw * 0.58,
    sy + 1050,
    sx + sw * 0.71,
    sy + 1010,
    18,
    0.06
  );

  drawCrease(
    sx + sw * 0.32,
    sy + 1280,
    sx + sw * 0.46,
    sy + 1310,
    sx + sw * 0.54,
    sy + 1310,
    sx + sw * 0.68,
    sy + 1270,
    16,
    0.05
  );

  // Twin-needle hem stitching line near bottom
  ctx.save();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(sx + sw * 0.26, sy + sh - 22);
  ctx.bezierCurveTo(sx + sw * 0.5, sy + sh + 2, sx + sw * 0.5, sy + sh + 2, sx + sw * 0.74, sy + sh - 22);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(sx + sw * 0.26, sy + sh - 16);
  ctx.bezierCurveTo(sx + sw * 0.5, sy + sh + 8, sx + sw * 0.5, sy + sh + 8, sx + sw * 0.74, sy + sh - 16);
  ctx.stroke();
  ctx.restore();

  ctx.restore(); // end clip

  // 4. Photorealistic Collar & Inner Neck Depth
  ctx.save();
  // Inside collar depth (dark cavity inside the back neck)
  const neckCx = sx + sw * 0.5;
  const neckCy = sy + 70;
  ctx.beginPath();
  ctx.ellipse(neckCx, neckCy, sw * 0.125, 48, 0, 0, Math.PI);
  const insideNeckGrad = ctx.createLinearGradient(neckCx, neckCy, neckCx, neckCy + 60);
  insideNeckGrad.addColorStop(0, '#78716c');
  insideNeckGrad.addColorStop(0.5, '#44403c');
  insideNeckGrad.addColorStop(1, '#292524');
  ctx.fillStyle = insideNeckGrad;
  ctx.fill();

  // Subtle interior brand/size tag printed inside neck
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('100% ORGANIC COTTON', neckCx, neckCy + 28);
  ctx.font = '9px monospace';
  ctx.fillText('MADE WITH CARE &bull; S / M / L', neckCx, neckCy + 42);
  ctx.restore();

  // Front Ribbed Collar Band
  ctx.beginPath();
  ctx.moveTo(sx + sw * 0.375, sy + 65);
  ctx.bezierCurveTo(sx + sw * 0.44, sy + 140, sx + sw * 0.56, sy + 140, sx + sw * 0.625, sy + 65);
  ctx.bezierCurveTo(sx + sw * 0.57, sy + 160, sx + sw * 0.43, sy + 160, sx + sw * 0.375, sy + 65);
  const collarGrad = ctx.createLinearGradient(sx + sw * 0.38, sy + 65, sx + sw * 0.62, sy + 140);
  collarGrad.addColorStop(0, fabricHighlight);
  collarGrad.addColorStop(0.5, fabricBase);
  collarGrad.addColorStop(1, fabricShadow);
  ctx.fillStyle = collarGrad;
  ctx.fill();

  // Ribbed collar seam line
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx + sw * 0.38, sy + 66);
  ctx.bezierCurveTo(sx + sw * 0.44, sy + 141, sx + sw * 0.56, sy + 141, sx + sw * 0.62, sy + 66);
  ctx.stroke();

  // Collar outer stitch
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 3]);
  ctx.beginPath();
  ctx.moveTo(sx + sw * 0.37, sy + 75);
  ctx.bezierCurveTo(sx + sw * 0.43, sy + 155, sx + sw * 0.57, sy + 155, sx + sw * 0.63, sy + 75);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * 5. DIRECT-TO-GARMENT (DTG) FABRIC INTEGRATION BLEND
 * Composites authentic cotton weave texture and organic wrinkle shading
 * over the user's artwork. This makes clipart and graphics look truly
 * screen-printed onto physical fabric rather than floating artificially!
 */
export function applyPhotorealisticFabricBlend(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();

  // Subtle directional lighting and ambient shading overlay
  ctx.globalCompositeOperation = 'multiply';
  const ambientDrape = ctx.createLinearGradient(x, y, x + w, y + h);
  ambientDrape.addColorStop(0, '#ffffff');
  ambientDrape.addColorStop(0.3, '#fbfaf8');
  ambientDrape.addColorStop(0.7, '#f4f0eb');
  ambientDrape.addColorStop(1, '#ece7e0');
  ctx.fillStyle = ambientDrape;
  ctx.fillRect(x, y, w, h);

  // Soft fabric crease luminance lines across the artwork
  ctx.globalCompositeOperation = 'multiply';
  ctx.strokeStyle = 'rgba(50, 40, 30, 0.12)';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(x + w * 0.05, y + h * 0.28);
  ctx.bezierCurveTo(x + w * 0.35, y + h * 0.34, x + w * 0.65, y + h * 0.32, x + w * 0.95, y + h * 0.26);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x + w * 0.08, y + h * 0.72);
  ctx.bezierCurveTo(x + w * 0.4, y + h * 0.78, x + w * 0.6, y + h * 0.76, x + w * 0.92, y + h * 0.7);
  ctx.stroke();

  // Soft highlight ridge (simulating thread catching light)
  ctx.globalCompositeOperation = 'screen';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.05, y + h * 0.26);
  ctx.bezierCurveTo(x + w * 0.35, y + h * 0.32, x + w * 0.65, y + h * 0.3, x + w * 0.95, y + h * 0.24);
  ctx.stroke();

  // Fine micro-cotton textile grain
  const noise = getNoisePattern(ctx);
  if (noise) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = noise;
    ctx.fillRect(x, y, w, h);
  }

  ctx.restore();
}

/**
 * 6. PHOTOREALISTIC CERAMIC MUG GLOSS & 3D CYLINDRICAL CURVATURE
 */
export function applyCeramicGlossHighlight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  // Cylindrical curvature shadow on left & right sides
  const curveGrad = ctx.createLinearGradient(x, y, x + w, y);
  curveGrad.addColorStop(0, 'rgba(0, 0, 0, 0.28)');
  curveGrad.addColorStop(0.12, 'rgba(0, 0, 0, 0.08)');
  curveGrad.addColorStop(0.3, 'transparent');
  curveGrad.addColorStop(0.7, 'transparent');
  curveGrad.addColorStop(0.9, 'rgba(0, 0, 0, 0.12)');
  curveGrad.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
  ctx.fillStyle = curveGrad;
  ctx.fillRect(x, y, w, h);

  // Sharp vertical specular gloss streak (ceramic glaze reflection)
  const glossStreak = ctx.createLinearGradient(x, y, x + w, y);
  glossStreak.addColorStop(0.18, 'transparent');
  glossStreak.addColorStop(0.24, 'rgba(255, 255, 255, 0.65)');
  glossStreak.addColorStop(0.28, 'rgba(255, 255, 255, 0.2)');
  glossStreak.addColorStop(0.34, 'transparent');
  ctx.fillStyle = glossStreak;
  ctx.fillRect(x, y, w, h);

  ctx.restore();
}

/**
 * 7. PHOTOREALISTIC ART FRAME GLASS REFLECTION
 */
export function applyGlassReflection(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  // Subtle diagonal window pane light reflection
  ctx.globalAlpha = 0.07;
  const glassGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  glassGrad.addColorStop(0, '#ffffff');
  glassGrad.addColorStop(0.25, '#ffffff');
  glassGrad.addColorStop(0.38, 'transparent');
  glassGrad.addColorStop(0.68, '#ffffff');
  glassGrad.addColorStop(0.82, 'transparent');
  ctx.fillStyle = glassGrad;
  ctx.fillRect(x, y, w, h);

  // Museum glass subtle top corner light bounce
  const cornerBounce = ctx.createRadialGradient(x + w * 0.1, y + h * 0.1, 10, x + w * 0.3, y + h * 0.3, w * 0.6);
  cornerBounce.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
  cornerBounce.addColorStop(1, 'transparent');
  ctx.fillStyle = cornerBounce;
  ctx.fillRect(x, y, w, h);

  ctx.restore();
}

