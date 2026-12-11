import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { VideoExportSettings, VideoSlide } from '../types/video';
import {
  buildVideoTimeline,
  preloadSlideImages,
  renderVideoFrameAtTime,
} from './videoRenderer';

export interface VideoExportProgress {
  phase: 'preparing' | 'encoding' | 'finalizing';
  percent: number; // 0 to 100
  currentFrame: number;
  totalFrames: number;
}

const H264_CODEC_CANDIDATES = [
  'avc1.640028', // High Profile Level 4.0 (best quality for 1080p)
  'avc1.4D002A', // Main Profile Level 4.2
  'avc1.42002A', // Baseline Profile Level 4.2
  'avc1.42E01F', // Constrained Baseline Level 3.1
];

async function findSupportedH264Config(
  width: number,
  height: number,
  fps: number
): Promise<VideoEncoderConfig | null> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    return null;
  }

  for (const codec of H264_CODEC_CANDIDATES) {
    const config: VideoEncoderConfig = {
      codec,
      width,
      height,
      bitrate: 5_000_000, // 5 Mbps — crisp mockup clarity, ~5-9MB for 15s (well under Etsy 100MB limit)
      framerate: fps,
      hardwareAcceleration: 'prefer-hardware',
    };
    try {
      const support = await VideoEncoder.isConfigSupported(config);
      if (support.supported) {
        return config;
      }
    } catch {
      // Try next codec candidate
    }
  }

  // Retry with no hardware preference (software encoder fallback)
  for (const codec of H264_CODEC_CANDIDATES) {
    const config: VideoEncoderConfig = {
      codec,
      width,
      height,
      bitrate: 4_500_000,
      framerate: fps,
    };
    try {
      const support = await VideoEncoder.isConfigSupported(config);
      if (support.supported) {
        return config;
      }
    } catch {
      // Try next
    }
  }

  return null;
}

/**
 * Encodes slideshow into a standard silent MP4 (H.264) Blob using WebCodecs + mp4-muxer.
 * Faster than real-time and 100% compatible with Etsy's video listing requirements.
 */
async function encodeWithWebCodecs(
  slides: VideoSlide[],
  settings: VideoExportSettings,
  onProgress?: (p: VideoExportProgress) => void
): Promise<Blob> {
  const width = settings.preset.width - (settings.preset.width % 2);
  const height = settings.preset.height - (settings.preset.height % 2);
  const fps = settings.fps || 30;

  const encoderConfig = await findSupportedH264Config(width, height, fps);
  if (!encoderConfig) {
    throw new Error('WEBCODECS_UNSUPPORTED');
  }

  const timeline = buildVideoTimeline(slides, settings.transitionDurationSec);
  if (timeline.totalDurationSec <= 0 || timeline.segments.length === 0) {
    throw new Error('Tiada slaid aktif untuk dijana.');
  }

  const totalFrames = Math.max(1, Math.round(timeline.totalDurationSec * fps));
  onProgress?.({ phase: 'preparing', percent: 2, currentFrame: 0, totalFrames });

  const loadedImages = await preloadSlideImages(slides.filter((s) => s.enabled));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Gagal memulakan kanvas video.');
  }

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width,
      height,
    },
    fastStart: 'in-memory', // Places moov atom at front for instant Etsy processing
    firstTimestampBehavior: 'offset',
  });

  let encodeError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      muxer.addVideoChunk(chunk, meta);
    },
    error: (err) => {
      encodeError = err instanceof Error ? err : new Error(String(err));
    },
  });

  encoder.configure(encoderConfig);

  const frameDurationUs = Math.round(1_000_000 / fps);
  const keyFrameInterval = fps * 2; // Keyframe every 2 seconds

  for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
    if (encodeError) {
      throw encodeError;
    }

    const timeSec = frameIdx / fps;
    renderVideoFrameAtTime(ctx, width, height, timeline, loadedImages, timeSec, settings);

    const timestampUs = frameIdx * frameDurationUs;
    const frame = new VideoFrame(canvas, {
      timestamp: timestampUs,
      duration: frameDurationUs,
    });

    const isKeyFrame = frameIdx % keyFrameInterval === 0;
    encoder.encode(frame, { keyFrame: isKeyFrame });
    frame.close();

    // Backpressure: prevent queue buildup and keep UI responsive
    if (encoder.encodeQueueSize > 8) {
      await new Promise((resolve) => setTimeout(resolve, 8));
    } else if (frameIdx % 10 === 0) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }

    if (frameIdx % 3 === 0 || frameIdx === totalFrames - 1) {
      const percent = Math.min(95, Math.round(5 + ((frameIdx + 1) / totalFrames) * 90));
      onProgress?.({
        phase: 'encoding',
        percent,
        currentFrame: frameIdx + 1,
        totalFrames,
      });
    }
  }

  onProgress?.({
    phase: 'finalizing',
    percent: 97,
    currentFrame: totalFrames,
    totalFrames,
  });

  await encoder.flush();
  encoder.close();

  if (encodeError) {
    throw encodeError;
  }

  muxer.finalize();

  onProgress?.({
    phase: 'finalizing',
    percent: 100,
    currentFrame: totalFrames,
    totalFrames,
  });

  return new Blob([target.buffer], { type: 'video/mp4' });
}

/**
 * Fallback encoder using MediaRecorder when WebCodecs VideoEncoder is not available.
 */
async function encodeWithMediaRecorderFallback(
  slides: VideoSlide[],
  settings: VideoExportSettings,
  onProgress?: (p: VideoExportProgress) => void
): Promise<Blob> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error(
      'Pelayar ini tidak menyokong penjanaan video MP4. Sila gunakan Chrome, Edge, atau Safari versi terkini.'
    );
  }

  const mp4MimeTypes = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4;codecs=avc1',
    'video/mp4',
  ];
  const supportedMime = mp4MimeTypes.find((m) => MediaRecorder.isTypeSupported(m));
  if (!supportedMime) {
    throw new Error(
      'Pelayar ini tidak menyokong eksport format MP4 secara terus. Sila gunakan Google Chrome, Edge, atau Safari untuk memuat turun video MP4 serasi Etsy.'
    );
  }

  const width = settings.preset.width;
  const height = settings.preset.height;
  const fps = settings.fps || 30;
  const timeline = buildVideoTimeline(slides, settings.transitionDurationSec);
  const totalFrames = Math.max(1, Math.round(timeline.totalDurationSec * fps));

  onProgress?.({ phase: 'preparing', percent: 2, currentFrame: 0, totalFrames });
  const loadedImages = await preloadSlideImages(slides.filter((s) => s.enabled));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Gagal memulakan kanvas video.');
  }

  const stream = canvas.captureStream(fps);
  const chunks: Blob[] = [];
  const recorder = new MediaRecorder(stream, {
    mimeType: supportedMime,
    videoBitsPerSecond: 5_000_000,
  });

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data);
    }
  };

  return new Promise<Blob>((resolve, reject) => {
    recorder.onerror = () => reject(new Error('Ralat semasa merakam video MP4.'));
    recorder.onstop = () => {
      onProgress?.({ phase: 'finalizing', percent: 100, currentFrame: totalFrames, totalFrames });
      resolve(new Blob(chunks, { type: 'video/mp4' }));
    };

    recorder.start(250);
    const startMs = performance.now();
    const totalMs = timeline.totalDurationSec * 1000;

    const tick = () => {
      const elapsedMs = performance.now() - startMs;
      const clampedSec = Math.min(timeline.totalDurationSec, elapsedMs / 1000);
      renderVideoFrameAtTime(ctx, width, height, timeline, loadedImages, clampedSec, settings);

      const currentFrame = Math.min(totalFrames, Math.round(clampedSec * fps));
      const percent = Math.min(96, Math.round(5 + (clampedSec / timeline.totalDurationSec) * 91));
      onProgress?.({ phase: 'encoding', percent, currentFrame, totalFrames });

      if (elapsedMs < totalMs) {
        requestAnimationFrame(tick);
      } else {
        recorder.stop();
      }
    };

    requestAnimationFrame(tick);
  });
}

/**
 * Main entry point: exports slideshow to a silent, Etsy-ready MP4 (H.264) Blob.
 */
export async function exportSlideshowToMp4(
  slides: VideoSlide[],
  settings: VideoExportSettings,
  onProgress?: (p: VideoExportProgress) => void
): Promise<Blob> {
  try {
    return await encodeWithWebCodecs(slides, settings, onProgress);
  } catch (err) {
    if (err instanceof Error && err.message === 'WEBCODECS_UNSUPPORTED') {
      return await encodeWithMediaRecorderFallback(slides, settings, onProgress);
    }
    throw err;
  }
}

/**
 * Triggers instant browser download of the generated MP4 video file.
 */
export function downloadMp4File(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.endsWith('.mp4') ? fileName : `${fileName}.mp4`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
