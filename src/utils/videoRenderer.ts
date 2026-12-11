import { VideoExportSettings, VideoSlide, VideoTransitionType } from '../types/video';

export interface SlideTimelineSegment {
  slide: VideoSlide;
  index: number;
  startSec: number;
  endSec: number;
  transitionOutSec: number;
  transitionOutType: VideoTransitionType;
}

export interface VideoTimeline {
  segments: SlideTimelineSegment[];
  totalDurationSec: number;
}

/**
 * Smooth cubic ease-in-out curve for professional transitions.
 */
function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Builds the exact timestamp timeline for all enabled slides,
 * accounting for overlapping transition durations.
 */
export function buildVideoTimeline(
  slides: VideoSlide[],
  transitionDurationSec: number
): VideoTimeline {
  const activeSlides = slides.filter((s) => s.enabled);
  if (activeSlides.length === 0) {
    return { segments: [], totalDurationSec: 0 };
  }

  const segments: SlideTimelineSegment[] = [];
  let cursor = 0;

  for (let i = 0; i < activeSlides.length; i++) {
    const slide = activeSlides[i];
    const nextSlide = i < activeSlides.length - 1 ? activeSlides[i + 1] : null;
    const duration = Math.max(0.5, slide.durationSec);

    let transOutSec = 0;
    const transOutType: VideoTransitionType = nextSlide ? slide.transitionToNext : 'none';
    if (nextSlide && transOutType !== 'none') {
      const nextDuration = Math.max(0.5, nextSlide.durationSec);
      transOutSec = Math.min(transitionDurationSec, duration * 0.45, nextDuration * 0.45);
    }

    const startSec = cursor;
    const endSec = startSec + duration;

    segments.push({
      slide,
      index: i,
      startSec,
      endSec,
      transitionOutSec: transOutSec,
      transitionOutType: transOutType,
    });

    cursor = endSec - transOutSec;
  }

  const totalDurationSec = segments[segments.length - 1].endSec;
  return { segments, totalDurationSec };
}

/**
 * Draws an image covering the target width x height, with optional Ken Burns zoom,
 * translation offset, and alpha opacity.
 */
function drawCoverSlide(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  canvasW: number,
  canvasH: number,
  options: {
    zoom?: number;
    offsetX?: number;
    offsetY?: number;
    alpha?: number;
  } = {}
) {
  const { zoom = 1, offsetX = 0, offsetY = 0, alpha = 1 } = options;
  const imgW = img.naturalWidth || img.width || 1;
  const imgH = img.naturalHeight || img.height || 1;
  const imgRatio = imgW / imgH;
  const targetRatio = canvasW / canvasH;

  let drawW = canvasW;
  let drawH = canvasH;

  if (imgRatio > targetRatio) {
    drawH = canvasH;
    drawW = canvasH * imgRatio;
  } else {
    drawW = canvasW;
    drawH = canvasW / imgRatio;
  }

  drawW *= zoom;
  drawH *= zoom;

  const dx = (canvasW - drawW) / 2 + offsetX;
  const dy = (canvasH - drawH) / 2 + offsetY;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();
}

/**
 * Computes Ken Burns zoom factor (1.0 -> 1.06) based on progress within a slide.
 */
function getKenBurnsZoom(
  segment: SlideTimelineSegment,
  timeSec: number,
  enableKenBurns: boolean
): number {
  if (!enableKenBurns) return 1;
  const dur = Math.max(0.1, segment.endSec - segment.startSec);
  const localProgress = Math.max(0, Math.min(1, (timeSec - segment.startSec) / dur));
  // Subtle alternating zoom in / zoom out for visual polish
  const isEven = segment.index % 2 === 0;
  return isEven ? 1.0 + localProgress * 0.06 : 1.06 - localProgress * 0.06;
}

/**
 * Renders a single frame of the slideshow video at the exact timestamp `timeSec`.
 * Used identically by both the live preview canvas and the MP4 exporter.
 */
export function renderVideoFrameAtTime(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeline: VideoTimeline,
  loadedImages: Map<string, HTMLImageElement>,
  timeSec: number,
  settings: VideoExportSettings
) {
  // Background fill (clean warm paper tone)
  ctx.save();
  ctx.fillStyle = '#f5f5f4';
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  if (timeline.segments.length === 0) return;

  const clampedTime = Math.max(0, Math.min(timeline.totalDurationSec, timeSec));

  // Find active segments at clampedTime (1 segment normally, 2 during transition overlap)
  let currentIdx = timeline.segments.length - 1;
  for (let i = 0; i < timeline.segments.length; i++) {
    const seg = timeline.segments[i];
    if (clampedTime >= seg.startSec && clampedTime <= seg.endSec) {
      currentIdx = i;
      break;
    }
  }

  const segA = timeline.segments[currentIdx];
  const segB =
    currentIdx + 1 < timeline.segments.length ? timeline.segments[currentIdx + 1] : null;

  const isInTransition =
    segB !== null &&
    segA.transitionOutSec > 0 &&
    clampedTime >= segB.startSec &&
    clampedTime <= segA.endSec;

  const imgA = loadedImages.get(segA.slide.id);

  if (!isInTransition || !segB) {
    if (imgA && imgA.complete && imgA.naturalWidth > 0) {
      const zoomA = getKenBurnsZoom(segA, clampedTime, settings.enableKenBurns);
      drawCoverSlide(ctx, imgA, width, height, { zoom: zoomA, alpha: 1 });
    }
    return;
  }

  // Transition between segA (outgoing) and segB (incoming)
  const rawProgress = (clampedTime - segB.startSec) / segA.transitionOutSec;
  const p = easeInOutCubic(rawProgress);
  const imgB = loadedImages.get(segB.slide.id);
  const zoomA = getKenBurnsZoom(segA, clampedTime, settings.enableKenBurns);
  const zoomB = getKenBurnsZoom(segB, clampedTime, settings.enableKenBurns);
  const transition = segA.transitionOutType;

  if (transition === 'fade') {
    if (imgA && imgA.complete && imgA.naturalWidth > 0) {
      drawCoverSlide(ctx, imgA, width, height, { zoom: zoomA, alpha: 1 });
    }
    if (imgB && imgB.complete && imgB.naturalWidth > 0) {
      drawCoverSlide(ctx, imgB, width, height, { zoom: zoomB, alpha: p });
    }
  } else if (transition === 'slide-left') {
    if (imgA && imgA.complete && imgA.naturalWidth > 0) {
      drawCoverSlide(ctx, imgA, width, height, {
        zoom: zoomA,
        offsetX: -width * p * 0.35,
        alpha: 1 - p * 0.25,
      });
    }
    if (imgB && imgB.complete && imgB.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(width * (1 - p), 0, width * p, height);
      ctx.clip();
      drawCoverSlide(ctx, imgB, width, height, {
        zoom: zoomB,
        offsetX: width * (1 - p),
        alpha: 1,
      });
      ctx.restore();
    }
  } else if (transition === 'slide-up') {
    if (imgA && imgA.complete && imgA.naturalWidth > 0) {
      drawCoverSlide(ctx, imgA, width, height, {
        zoom: zoomA,
        offsetY: -height * p * 0.35,
        alpha: 1 - p * 0.25,
      });
    }
    if (imgB && imgB.complete && imgB.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, height * (1 - p), width, height * p);
      ctx.clip();
      drawCoverSlide(ctx, imgB, width, height, {
        zoom: zoomB,
        offsetY: height * (1 - p),
        alpha: 1,
      });
      ctx.restore();
    }
  } else if (transition === 'zoom-in') {
    if (imgA && imgA.complete && imgA.naturalWidth > 0) {
      drawCoverSlide(ctx, imgA, width, height, {
        zoom: zoomA * (1 + p * 0.14),
        alpha: 1 - p,
      });
    }
    if (imgB && imgB.complete && imgB.naturalWidth > 0) {
      drawCoverSlide(ctx, imgB, width, height, {
        zoom: zoomB * (0.92 + p * 0.08),
        alpha: p,
      });
    }
  } else {
    // 'none' fallback
    const targetImg = p < 0.5 ? imgA : imgB;
    const targetZoom = p < 0.5 ? zoomA : zoomB;
    if (targetImg && targetImg.complete && targetImg.naturalWidth > 0) {
      drawCoverSlide(ctx, targetImg, width, height, { zoom: targetZoom, alpha: 1 });
    }
  }
}

/**
 * Helper to preload all slide images into a Map<slideId, HTMLImageElement>.
 */
export async function preloadSlideImages(
  slides: VideoSlide[]
): Promise<Map<string, HTMLImageElement>> {
  const map = new Map<string, HTMLImageElement>();
  await Promise.all(
    slides.map(
      (slide) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            map.set(slide.id, img);
            resolve();
          };
          img.onerror = () => {
            resolve();
          };
          img.src = slide.dataUrl;
        })
    )
  );
  return map;
}
