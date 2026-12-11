import { ArtworkTransform, MockupTemplate, PlacementArea, EtsyPreset, PlacedClipart } from '../types/mockup';
import {
  applyPhotorealisticFabricBlend,
  applyCeramicGlossHighlight,
  applyGlassReflection,
} from './photoRealisticEngine';

export interface RenderOptions {
  mockup: MockupTemplate;
  userImage?: HTMLImageElement | null;
  transform?: ArtworkTransform;
  placedCliparts?: PlacedClipart[];
  selectedClipartId?: string | null;
  preset: EtsyPreset;
  showSafeZone?: boolean;
  showSelectionOutline?: boolean;
  enablePhotorealisticOverlay?: boolean;
  garmentColor?: 'white' | 'cream' | 'heather_grey' | 'black';
  customBlendMode?: GlobalCompositeOperation | 'multiply' | 'source-over' | 'darken' | 'overlay' | 'soft-light';
  customOpacity?: number;
  clipToSlot?: boolean;
  fallbackBackgroundUrl?: string;
  onPhotoLoaded?: () => void;
}

// In-memory image cache for real photographic templates and multiple clipart images
const imageCache = new Map<string, HTMLImageElement>();
const loadingListeners = new Map<string, Set<() => void>>();

// Reusable offscreen canvas for synchronous, crisp SVG color tinting
let svgTintCanvas: HTMLCanvasElement | null = null;

function getTintedImage(
  img: HTMLImageElement,
  width: number,
  height: number,
  color: string
): HTMLCanvasElement | HTMLImageElement {
  const w = Math.max(1, Math.min(4096, Math.round(width)));
  const h = Math.max(1, Math.min(4096, Math.round(height)));

  if (!svgTintCanvas) {
    svgTintCanvas = document.createElement('canvas');
  }
  if (svgTintCanvas.width !== w || svgTintCanvas.height !== h) {
    svgTintCanvas.width = w;
    svgTintCanvas.height = h;
  }

  const tCtx = svgTintCanvas.getContext('2d');
  if (!tCtx) return img;

  tCtx.clearRect(0, 0, w, h);
  tCtx.imageSmoothingEnabled = true;
  tCtx.imageSmoothingQuality = 'high';
  tCtx.globalCompositeOperation = 'source-over';
  tCtx.drawImage(img, 0, 0, w, h);
  tCtx.globalCompositeOperation = 'source-in';
  tCtx.fillStyle = color;
  tCtx.fillRect(0, 0, w, h);
  tCtx.globalCompositeOperation = 'source-over';

  return svgTintCanvas;
}

export function getCachedImage(url: string, onLoaded?: () => void): HTMLImageElement | null {
  if (!url) return null;

  if (imageCache.has(url)) {
    const cached = imageCache.get(url)!;
    if (cached.complete && cached.naturalWidth > 0) return cached;
    // If it's still loading or waiting, register the callback so it redraws upon completion
    if (onLoaded && (!cached.complete || cached.naturalWidth === 0)) {
      if (!loadingListeners.has(url)) loadingListeners.set(url, new Set());
      loadingListeners.get(url)!.add(onLoaded);
    }
    return null;
  }

  const img = new Image();
  // Only set anonymous crossOrigin for external http(s) URLs, not local relative paths or data URLs
  if (url.startsWith('http://') || url.startsWith('https://')) {
    img.crossOrigin = 'anonymous';
  }

  img.onload = () => {
    if (onLoaded) onLoaded();
    const listeners = loadingListeners.get(url);
    if (listeners) {
      listeners.forEach((cb) => {
        try {
          cb();
        } catch {
          // ignore
        }
      });
      loadingListeners.delete(url);
    }
  };

  img.onerror = () => {
    if (img.crossOrigin) {
      img.removeAttribute('crossorigin');
      img.src = url;
    }
  };

  img.src = url;
  imageCache.set(url, img);
  if (onLoaded) {
    if (!loadingListeners.has(url)) loadingListeners.set(url, new Set());
    loadingListeners.get(url)!.add(onLoaded);
  }
  return null;
}

export const getCachedPhoto = getCachedImage;

/**
 * Draws an image with 'cover' aspect ratio sizing, filling the destination rect seamlessly.
 */
function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) {
  const imgW = img.naturalWidth || img.width;
  const imgH = img.naturalHeight || img.height;
  const imgRatio = imgW / imgH;
  const targetRatio = w / h;

  let sx = 0;
  let sy = 0;
  let sw = imgW;
  let sh = imgH;

  if (imgRatio > targetRatio) {
    sw = imgH * targetRatio;
    sx = (imgW - sw) / 2;
  } else {
    sh = imgW / targetRatio;
    sy = (imgH - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/**
 * Calculates the inner artwork slot accounting for matting / passepartout
 */
export function getArtworkSlot(placement: PlacementArea, canvasWidth: number, canvasHeight: number, baseW = 2700, baseH = 2025) {
  const scaleX = canvasWidth / baseW;
  const scaleY = canvasHeight / baseH;

  const x = placement.x * scaleX;
  const y = placement.y * scaleY;
  const w = placement.width * scaleX;
  const h = placement.height * scaleY;

  const mat = (placement.mattingWidth || 0) * scaleX;
  const cornerR = (placement.cornerRadius || 0) * scaleX;

  return {
    outerX: x,
    outerY: y,
    outerW: w,
    outerH: h,
    innerX: x + mat,
    innerY: y + mat,
    innerW: Math.max(10, w - mat * 2),
    innerH: Math.max(10, h - mat * 2),
    cornerRadius: cornerR,
  };
}

export type CornerHandleId = 'tl' | 'tr' | 'bl' | 'br';

export interface ClipartGeometry {
  slotCenterX: number;
  slotCenterY: number;
  baseDrawW: number;
  baseDrawH: number;
  finalDrawW: number;
  finalDrawH: number;
  rotation: number;
  corners: Record<CornerHandleId, { x: number; y: number }>;
}

export function getClipartGeometry(
  clipart: PlacedClipart,
  slot: ReturnType<typeof getArtworkSlot>,
  scaleX: number,
  scaleY: number
): ClipartGeometry {
  const slotCenterX = slot.innerX + slot.innerW / 2 + (clipart.transform.offsetX * scaleX);
  const slotCenterY = slot.innerY + slot.innerH / 2 + (clipart.transform.offsetY * scaleY);

  const imgRatio = (clipart.width || 1) / (clipart.height || 1);
  const slotRatio = slot.innerW / slot.innerH;
  let baseDrawW = slot.innerW;
  let baseDrawH = slot.innerH;

  if (clipart.transform.fitMode === 'fit') {
    if (imgRatio > slotRatio) {
      baseDrawW = slot.innerW;
      baseDrawH = slot.innerW / imgRatio;
    } else {
      baseDrawH = slot.innerH;
      baseDrawW = slot.innerH * imgRatio;
    }
  } else if (clipart.transform.fitMode === 'fill') {
    if (imgRatio > slotRatio) {
      baseDrawH = slot.innerH;
      baseDrawW = slot.innerH * imgRatio;
    } else {
      baseDrawW = slot.innerW;
      baseDrawH = slot.innerW / imgRatio;
    }
  } else if (clipart.transform.fitMode === 'original') {
    baseDrawW = (clipart.width || slot.innerW) * scaleX;
    baseDrawH = (clipart.height || slot.innerH) * scaleY;
  } else {
    if (imgRatio > slotRatio) {
      baseDrawW = slot.innerW;
      baseDrawH = slot.innerW / imgRatio;
    } else {
      baseDrawH = slot.innerH;
      baseDrawW = slot.innerH * imgRatio;
    }
  }

  const finalDrawW = baseDrawW * (clipart.transform.scale || 1);
  const finalDrawH = baseDrawH * (clipart.transform.scale || 1);
  const halfW = finalDrawW / 2 + 4;
  const halfH = finalDrawH / 2 + 4;

  return {
    slotCenterX,
    slotCenterY,
    baseDrawW,
    baseDrawH,
    finalDrawW,
    finalDrawH,
    rotation: clipart.transform.rotation || 0,
    corners: {
      tl: { x: -halfW, y: -halfH },
      tr: { x: halfW, y: -halfH },
      bl: { x: -halfW, y: halfH },
      br: { x: halfW, y: halfH },
    },
  };
}

/**
 * Calculates hit test on corner handles of a clipart
 */
export function hitTestClipartCorner(
  clickX: number,
  clickY: number,
  clipart: PlacedClipart,
  slot: ReturnType<typeof getArtworkSlot>,
  scaleX: number,
  scaleY: number
): CornerHandleId | null {
  const geom = getClipartGeometry(clipart, slot, scaleX, scaleY);
  const dx = clickX - geom.slotCenterX;
  const dy = clickY - geom.slotCenterY;

  const angleRad = (-geom.rotation * Math.PI) / 180;
  const localX = dx * Math.cos(angleRad) - dy * Math.sin(angleRad);
  const localY = dx * Math.sin(angleRad) + dy * Math.cos(angleRad);

  // Touch threshold in canvas pixels for corner handles
  const threshold = Math.max(26, 30 * scaleX);

  const cornerKeys: CornerHandleId[] = ['tl', 'tr', 'bl', 'br'];
  for (const key of cornerKeys) {
    const c = geom.corners[key];
    const dist = Math.hypot(localX - c.x, localY - c.y);
    if (dist <= threshold) {
      return key;
    }
  }
  return null;
}

/**
 * Calculates hit test on a placed clipart layer from canvas coordinates (clickX, clickY)
 */
export function hitTestClipart(
  clickX: number,
  clickY: number,
  clipart: PlacedClipart,
  slot: ReturnType<typeof getArtworkSlot>,
  scaleX: number,
  scaleY: number
): boolean {
  const geom = getClipartGeometry(clipart, slot, scaleX, scaleY);
  const dx = clickX - geom.slotCenterX;
  const dy = clickY - geom.slotCenterY;

  const angleRad = (-geom.rotation * Math.PI) / 180;
  const unrotX = dx * Math.cos(angleRad) - dy * Math.sin(angleRad);
  const unrotY = dx * Math.sin(angleRad) + dy * Math.cos(angleRad);

  const halfW = geom.finalDrawW / 2;
  const halfH = geom.finalDrawH / 2;

  // Add 12px touch padding for comfortable selection
  return Math.abs(unrotX) <= halfW + 14 && Math.abs(unrotY) <= halfH + 14;
}

/**
 * Draws an individual clipart with its specific transform, blend mode, opacity, lighting, and optional selection outline
 */
function drawSingleClipart(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  transform: ArtworkTransform,
  slot: ReturnType<typeof getArtworkSlot>,
  scaleX: number,
  scaleY: number,
  mockup: MockupTemplate,
  options: RenderOptions,
  isSelected: boolean
) {
  ctx.save();

  if (options.clipToSlot) {
    ctx.beginPath();
    if (slot.cornerRadius > 0) {
      ctx.roundRect(slot.innerX, slot.innerY, slot.innerW, slot.innerH, slot.cornerRadius);
    } else {
      ctx.rect(slot.innerX, slot.innerY, slot.innerW, slot.innerH);
    }
    ctx.clip();
  }

  const slotCenterX = slot.innerX + slot.innerW / 2 + (transform.offsetX * scaleX);
  const slotCenterY = slot.innerY + slot.innerH / 2 + (transform.offsetY * scaleY);

  const imgW = img.naturalWidth || img.width;
  const imgH = img.naturalHeight || img.height;
  const imgRatio = imgW / imgH;
  const slotRatio = slot.innerW / slot.innerH;

  let baseDrawW = slot.innerW;
  let baseDrawH = slot.innerH;

  if (transform.fitMode === 'fit') {
    if (imgRatio > slotRatio) {
      baseDrawW = slot.innerW;
      baseDrawH = slot.innerW / imgRatio;
    } else {
      baseDrawH = slot.innerH;
      baseDrawW = slot.innerH * imgRatio;
    }
  } else if (transform.fitMode === 'fill') {
    if (imgRatio > slotRatio) {
      baseDrawH = slot.innerH;
      baseDrawW = slot.innerH * imgRatio;
    } else {
      baseDrawW = slot.innerW;
      baseDrawH = slot.innerW / imgRatio;
    }
  } else if (transform.fitMode === 'original') {
    baseDrawW = imgW * scaleX;
    baseDrawH = imgH * scaleY;
  } else {
    if (imgRatio > slotRatio) {
      baseDrawW = slot.innerW;
      baseDrawH = slot.innerW / imgRatio;
    } else {
      baseDrawH = slot.innerH;
      baseDrawW = slot.innerH * imgRatio;
    }
  }

  const finalDrawW = baseDrawW * transform.scale;
  const finalDrawH = baseDrawH * transform.scale;

  // Apply translation and rotation
  ctx.translate(slotCenterX, slotCenterY);
  ctx.rotate((transform.rotation * Math.PI) / 180);

  // Apply realistic ink blend mode or original solid mode
  const activeBlend =
    transform.blendMode ||
    options.customBlendMode ||
    mockup.blendMode ||
    (mockup.isRealPhoto ? 'multiply' : 'source-over');
  ctx.globalCompositeOperation = activeBlend as GlobalCompositeOperation;

  // Apply custom opacity:
  // When activeBlend is 'source-over' (Original Opaque mode), honor 100% opacity without automatic reduction
  let finalAlpha = 1.0;
  if (activeBlend === 'source-over') {
    finalAlpha = (transform.opacity ?? 100) / 100;
  } else {
    const baseOpacity = options.customOpacity ?? (mockup.artworkOpacity ?? 0.96);
    const transformOpacityMultiplier = (transform.opacity ?? 100) / 100;
    finalAlpha = baseOpacity * transformOpacityMultiplier;
  }
  ctx.globalAlpha = Math.max(0.05, Math.min(1.0, finalAlpha));

  // Apply brightness and contrast filters
  const brightnessVal = transform.brightness ?? 100;
  const contrastVal = transform.contrast ?? 100;
  const filterParts: string[] = [];
  if (brightnessVal !== 100) filterParts.push(`brightness(${brightnessVal}%)`);
  if (contrastVal !== 100) filterParts.push(`contrast(${contrastVal}%)`);
  if (filterParts.length > 0) {
    ctx.filter = filterParts.join(' ');
  } else {
    ctx.filter = 'none';
  }

  // Apply SVG color override via offscreen source-in tinting if set
  const drawSource = transform.svgColor
    ? getTintedImage(img, finalDrawW, finalDrawH, transform.svgColor)
    : img;

  // Draw clipart (with horizontal left-right flip if enabled)
  if (transform.flipHorizontal) {
    ctx.save();
    ctx.scale(-1, 1);
    ctx.drawImage(drawSource, -finalDrawW / 2, -finalDrawH / 2, finalDrawW, finalDrawH);
    ctx.restore();
  } else {
    ctx.drawImage(drawSource, -finalDrawW / 2, -finalDrawH / 2, finalDrawW, finalDrawH);
  }

  // Reset filter, blend mode & alpha
  ctx.filter = 'none';
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1.0;

  // Authentic texture overlay (only applied if not in pure original source-over mode)
  if (options.enablePhotorealisticOverlay && !mockup.isRealPhoto && activeBlend !== 'source-over') {
    if (mockup.category === 'apparel' || mockup.id.includes('tshirt') || mockup.id.includes('tote') || mockup.id.includes('pillow')) {
      applyPhotorealisticFabricBlend(ctx, -finalDrawW / 2, -finalDrawH / 2, finalDrawW, finalDrawH);
    } else if (mockup.category === 'drinkware' || mockup.id.includes('mug')) {
      applyCeramicGlossHighlight(ctx, -finalDrawW / 2, -finalDrawH / 2, finalDrawW, finalDrawH);
    }
  }

  // Draw selection highlight bounding box when active in canvas view
  if (isSelected && options.showSelectionOutline) {
    ctx.save();
    ctx.strokeStyle = '#ea580c'; // orange-600
    ctx.lineWidth = Math.max(1.5, 2 * scaleX);
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(-finalDrawW / 2 - 4, -finalDrawH / 2 - 4, finalDrawW + 8, finalDrawH + 8);

    // 4 Corner handles with high visibility & drop shadow
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ea580c';
    ctx.lineWidth = Math.max(2, 2.5 * scaleX);
    ctx.setLineDash([]);
    const hSize = Math.max(12, 14 * scaleX);
    const corners = [
      [-finalDrawW / 2 - 4, -finalDrawH / 2 - 4],
      [finalDrawW / 2 + 4, -finalDrawH / 2 - 4],
      [-finalDrawW / 2 - 4, finalDrawH / 2 + 4],
      [finalDrawW / 2 + 4, finalDrawH / 2 + 4],
    ];
    corners.forEach(([cx, cy]) => {
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = 4;
      ctx.fillRect(cx - hSize / 2, cy - hSize / 2, hSize, hSize);
      ctx.shadowColor = 'transparent';
      ctx.strokeRect(cx - hSize / 2, cy - hSize / 2, hSize, hSize);
    });
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Renders the full mockup onto a 2D canvas context.
 * Strictly guarantees that the user's original artwork is NEVER altered:
 * only scaled (rescaled), rotated, and positioned.
 */
export function renderMockup(ctx: CanvasRenderingContext2D, options: RenderOptions) {
  const { mockup, userImage, transform, preset, showSafeZone, enablePhotorealisticOverlay = true } = options;
  const width = preset.width;
  const height = preset.height;

  // Clear canvas
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Render background scene (Real photo or procedural background)
  ctx.save();
  const scaleX = width / mockup.canvasWidth;
  const scaleY = height / mockup.canvasHeight;

  let photoRendered = false;
  if (mockup.photoUrl) {
    const photo = getCachedPhoto(mockup.photoUrl, options.onPhotoLoaded);
    if (photo && photo.complete && photo.naturalWidth > 0) {
      drawImageCover(ctx, photo, 0, 0, width, height);
      photoRendered = true;
    }
  }

  // Fallback to saved batch mockup image if available and photo hasn't loaded yet
  if (!photoRendered && options.fallbackBackgroundUrl) {
    const fallbackPhoto = getCachedPhoto(options.fallbackBackgroundUrl, options.onPhotoLoaded);
    if (fallbackPhoto && fallbackPhoto.complete && fallbackPhoto.naturalWidth > 0) {
      drawImageCover(ctx, fallbackPhoto, 0, 0, width, height);
      photoRendered = true;
    }
  }

  if (!photoRendered) {
    ctx.scale(scaleX, scaleY);
    mockup.renderSceneBackground(ctx, mockup.canvasWidth, mockup.canvasHeight, options.garmentColor);
  }
  ctx.restore();

  // 2. Render outer product overlay/frame background (if any)
  const slot = getArtworkSlot(mockup.placement, width, height, mockup.canvasWidth, mockup.canvasHeight);

  if (enablePhotorealisticOverlay && mockup.renderProductOverlay && !mockup.isRealPhoto) {
    ctx.save();
    ctx.scale(scaleX, scaleY);
    // Draw frame backing and mats
    mockup.renderProductOverlay(ctx, mockup.canvasWidth, mockup.canvasHeight, mockup.placement);
    ctx.restore();
  }

  // 3. Render User Artworks / Multiple Cliparts in designated placement slot
  const hasVisibleCliparts =
    options.placedCliparts !== undefined &&
    options.placedCliparts.some((c) => c.visible !== false);

  if (hasVisibleCliparts) {
    // Authoritative multi-layer clipart system: render only active cliparts in array
    for (const clipart of options.placedCliparts!) {
      if (clipart.visible === false) continue;
      const img = getCachedImage(clipart.dataUrl, options.onPhotoLoaded);
      if (img && img.complete && img.naturalWidth > 0) {
        const isSelected = clipart.id === options.selectedClipartId;
        drawSingleClipart(
          ctx,
          img,
          clipart.transform,
          slot,
          scaleX,
          scaleY,
          mockup,
          options,
          isSelected
        );
      }
    }
  } else if (userImage && userImage.complete && userImage.naturalWidth > 0) {
    // Single image fallback only when placedCliparts is not provided at all
    drawSingleClipart(
      ctx,
      userImage,
      transform || { scale: 1, rotation: 0, offsetX: 0, offsetY: 0, fitMode: 'custom' },
      slot,
      scaleX,
      scaleY,
      mockup,
      options,
      false
    );
  } else if (options.fallbackBackgroundUrl) {
    // If no cliparts or artwork are provided yet, draw the saved batch mockup snapshot directly!
    const fallbackPhoto = getCachedPhoto(options.fallbackBackgroundUrl, options.onPhotoLoaded);
    if (fallbackPhoto && fallbackPhoto.complete && fallbackPhoto.naturalWidth > 0) {
      drawImageCover(ctx, fallbackPhoto, 0, 0, width, height);
    }
  }
  // When no clipart or userImage is loaded, keep mockup completely clean without obstructing grey box

  // 4. Subtle physical environment reflections & overlays (for framed art)
  if (enablePhotorealisticOverlay && !mockup.isRealPhoto) {
    if (mockup.category === 'wall_art') {
      ctx.save();
      ctx.scale(scaleX, scaleY);
      applyGlassReflection(ctx, mockup.placement.x, mockup.placement.y, mockup.placement.width, mockup.placement.height);
      ctx.restore();
    }
    if (mockup.renderProductOverlay) {
      ctx.save();
      ctx.scale(scaleX, scaleY);
      mockup.renderProductOverlay(ctx, mockup.canvasWidth, mockup.canvasHeight, mockup.placement);
      ctx.restore();
    }
  }

  // 5. Etsy Safe Zone Guide Overlay (Visual guide for seller listing optimization)
  if (showSafeZone) {
    renderEtsySafeZoneOverlay(ctx, width, height);
  }
}

/**
 * Draws the official Etsy Thumbnail Safe Zone grid:
 * Shows where Etsy app and search results will crop the primary listing photo
 */
function renderEtsySafeZoneOverlay(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.save();
  const scale = width / 2700;

  // Dim the unsafe outer region
  const squareSize = Math.min(width, height) * 0.86;
  const sqX = (width - squareSize) / 2;
  const sqY = (height - squareSize) / 2;

  // Dashed bounding box for Etsy 1:1 mobile search crop
  ctx.strokeStyle = 'rgba(234, 88, 12, 0.85)'; // Etsy orange
  ctx.lineWidth = Math.max(2, Math.round(3 * scale));
  ctx.setLineDash([12 * scale, 8 * scale]);
  ctx.strokeRect(sqX, sqY, squareSize, squareSize);

  // Outer 4:3 safe zone
  const safeW = width * 0.92;
  const safeH = height * 0.92;
  const safeX = (width - safeW) / 2;
  const safeY = (height - safeH) / 2;
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.7)';
  ctx.lineWidth = Math.max(1.5, Math.round(2 * scale));
  ctx.setLineDash([8 * scale, 6 * scale]);
  ctx.strokeRect(safeX, safeY, safeW, safeH);

  // Center crosshair
  ctx.strokeStyle = 'rgba(234, 88, 12, 0.35)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4 * scale, 4 * scale]);
  ctx.beginPath();
  ctx.moveTo(width / 2, 0);
  ctx.lineTo(width / 2, height);
  ctx.moveTo(0, height / 2);
  ctx.lineTo(width, height / 2);
  ctx.stroke();

  // Subtle badge indicator
  ctx.setLineDash([]);
  const badgeW = 340 * scale;
  const badgeH = 42 * scale;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.beginPath();
  ctx.roundRect(sqX + 16 * scale, sqY + 16 * scale, badgeW, badgeH, 6 * scale);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.round(15 * scale)}px 'Plus Jakarta Sans', sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Zon Selamat Carian Etsy (Mobile 1:1)', sqX + 32 * scale, sqY + (16 + 21) * scale);

  ctx.restore();
}

/**
 * Exports current canvas as high quality JPG blob according to Etsy listing standard
 */
export async function exportCanvasToJpgBlob(
  options: RenderOptions,
  quality = 0.95
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = options.preset.width;
  canvas.height = options.preset.height;
  const ctx = canvas.getContext('2d', { alpha: false });

  if (!ctx) {
    throw new Error('Gagal memulakan enjin Canvas');
  }

  // Always render with full overlay and without safe zone or selection boxes in exported JPG
  renderMockup(ctx, {
    ...options,
    showSafeZone: false,
    showSelectionOutline: false,
    enablePhotorealisticOverlay: true,
  });

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Gagal menghasilkan fail JPG'));
        }
      },
      'image/jpeg',
      quality
    );
  });
}

/**
 * Triggers instant browser download of the JPG file
 */
export function downloadJpgFile(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
