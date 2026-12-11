import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Film,
  Play,
  Pause,
  RotateCcw,
  Download,
  Plus,
  Upload,
  Trash2,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  VolumeX,
  Eye,
  EyeOff,
  SlidersHorizontal,
  Wand2,
  Image as ImageIcon,
  GripVertical,
} from 'lucide-react';
import { SavedBatchMockupRecord } from '../utils/artworkStorage';
import {
  ETSY_VIDEO_LIMITS,
  ETSY_VIDEO_PRESETS,
  VIDEO_TRANSITION_OPTIONS,
  VideoAspectPreset,
  VideoExportSettings,
  VideoSlide,
  VideoTransitionType,
} from '../types/video';
import {
  buildVideoTimeline,
  preloadSlideImages,
  renderVideoFrameAtTime,
} from '../utils/videoRenderer';
import {
  downloadMp4File,
  exportSlideshowToMp4,
  VideoExportProgress,
} from '../utils/videoEncoder';
import { fileToDataUrl } from '../utils/imageAnalyzer';

interface VideoCreatorPageProps {
  savedBatchMockups: SavedBatchMockupRecord[];
  onBackToStudio: () => void;
}

function computeSmartSlideDuration(count: number, transitionSec: number): number {
  if (count <= 1) return 5.0;
  // Aim for ~12s total duration (sweet spot within Etsy's 5-15s guideline)
  const targetTotal = Math.min(13.5, Math.max(6, count * 2.2));
  const raw = (targetTotal + (count - 1) * transitionSec) / count;
  const rounded = Math.round(raw * 10) / 10;
  return Math.max(1.2, Math.min(4.0, rounded));
}

export const VideoCreatorPage: React.FC<VideoCreatorPageProps> = ({
  savedBatchMockups,
  onBackToStudio,
}) => {
  const [preset, setPreset] = useState<VideoAspectPreset>(ETSY_VIDEO_PRESETS[0]);
  const [transitionDurationSec, setTransitionDurationSec] = useState<number>(0.5);
  const [defaultTransition, setDefaultTransition] = useState<VideoTransitionType>('fade');
  const [enableKenBurns, setEnableKenBurns] = useState<boolean>(true);
  const [slides, setSlides] = useState<VideoSlide[]>(() => {
    const smartDur = computeSmartSlideDuration(savedBatchMockups.length, 0.5);
    return savedBatchMockups.map((m) => ({
      id: `slide_mockup_${m.id}`,
      sourceId: m.id,
      sourceType: 'mockup',
      title: m.mockupTitle || 'Mockup Etsy',
      dataUrl: m.dataUrl,
      durationSec: smartDur,
      transitionToNext: 'fade',
      enabled: true,
    }));
  });

  // Preview playback state
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loadedImagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [imagesVersion, setImagesVersion] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const playbackRef = useRef<{ rafId: number | null; lastFrameMs: number }>({
    rafId: null,
    lastFrameMs: 0,
  });

  // Upload & Export state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [draggedSlideIdx, setDraggedSlideIdx] = useState<number | null>(null);
  const [dragOverSlideIdx, setDragOverSlideIdx] = useState<number | null>(null);
  const [hoveredPreview, setHoveredPreview] = useState<{
    slide: VideoSlide;
    index: number;
    left: number;
    top: number;
  } | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<VideoExportProgress | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastExportInfo, setLastExportInfo] = useState<{
    fileName: string;
    sizeMB: string;
    durationSec: number;
  } | null>(null);

  const exportSettings: VideoExportSettings = useMemo(
    () => ({
      preset,
      fps: 30,
      transitionDurationSec,
      enableKenBurns,
    }),
    [preset, transitionDurationSec, enableKenBurns]
  );

  // Sync newly added savedBatchMockups automatically without losing user edits or external slides
  useEffect(() => {
    setSlides((prev) => {
      const existingSourceIds = new Set(prev.map((s) => s.sourceId).filter(Boolean));
      const newlySaved = savedBatchMockups.filter((m) => !existingSourceIds.has(m.id));
      if (newlySaved.length === 0) return prev;

      const dur =
        prev.length > 0
          ? prev[0].durationSec
          : computeSmartSlideDuration(newlySaved.length, transitionDurationSec);

      const added: VideoSlide[] = newlySaved.map((m) => ({
        id: `slide_mockup_${m.id}`,
        sourceId: m.id,
        sourceType: 'mockup',
        title: m.mockupTitle || 'Mockup Etsy',
        dataUrl: m.dataUrl,
        durationSec: dur,
        transitionToNext: defaultTransition,
        enabled: true,
      }));
      return [...prev, ...added];
    });
  }, [savedBatchMockups]);

  // Preload slide images whenever slides change
  useEffect(() => {
    let cancelled = false;
    preloadSlideImages(slides).then((map) => {
      if (!cancelled) {
        loadedImagesRef.current = map;
        setImagesVersion((v) => v + 1);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [slides]);

  const timeline = useMemo(
    () => buildVideoTimeline(slides, transitionDurationSec),
    [slides, transitionDurationSec]
  );

  const enabledSlidesCount = useMemo(() => slides.filter((s) => s.enabled).length, [slides]);
  const totalDurationSec = timeline.totalDurationSec;

  // Clamp currentTimeSec when timeline shrinks
  useEffect(() => {
    if (currentTimeSec > totalDurationSec) {
      setCurrentTimeSec(0);
    }
  }, [totalDurationSec, currentTimeSec]);

  // Etsy compliance status
  const etsyStatus = useMemo(() => {
    if (enabledSlidesCount === 0) {
      return {
        ok: false,
        tone: 'neutral' as const,
        label: 'Tiada slaid aktif',
        detail: 'Tambah sekurang-kurangnya 1 gambar mockup untuk mula.',
      };
    }
    if (totalDurationSec < ETSY_VIDEO_LIMITS.MIN_DURATION_SEC) {
      return {
        ok: false,
        tone: 'warning' as const,
        label: `Terlalu Pendek (${totalDurationSec.toFixed(1)}s)`,
        detail: `Etsy memerlukan minimum ${ETSY_VIDEO_LIMITS.MIN_DURATION_SEC} saat. Naikkan durasi slaid atau tambah mockup.`,
      };
    }
    if (totalDurationSec > ETSY_VIDEO_LIMITS.MAX_DURATION_SEC) {
      return {
        ok: false,
        tone: 'error' as const,
        label: `Melebihi Had 15s Etsy (${totalDurationSec.toFixed(1)}s)`,
        detail: 'Etsy mengehadkan video kepada 15 saat maksimum. Klik "Auto-Fit 14s" untuk laras automatik.',
      };
    }
    return {
      ok: true,
      tone: 'success' as const,
      label: `Mematuhi Syarat Etsy (${totalDurationSec.toFixed(1)}s)`,
      detail: 'Durasi 3–15s, format MP4 H.264, 1080p HD, tanpa audio — sedia untuk upload terus ke Etsy!',
    };
  }, [enabledSlidesCount, totalDurationSec]);

  // Draw preview frame whenever time, timeline, images, or settings change
  const drawPreviewFrame = useCallback(
    (timeSec: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Render preview at crisp 720p-equivalent resolution for smooth 60fps playback
      const previewScale = Math.min(1, 960 / Math.max(preset.width, preset.height));
      const pw = Math.round(preset.width * previewScale);
      const ph = Math.round(preset.height * previewScale);
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }

      renderVideoFrameAtTime(
        ctx,
        pw,
        ph,
        timeline,
        loadedImagesRef.current,
        timeSec,
        exportSettings
      );
    },
    [preset, timeline, exportSettings]
  );

  useEffect(() => {
    drawPreviewFrame(currentTimeSec);
  }, [drawPreviewFrame, currentTimeSec, imagesVersion]);

  // Animation loop while playing
  useEffect(() => {
    if (!isPlaying || totalDurationSec <= 0) {
      if (playbackRef.current.rafId !== null) {
        cancelAnimationFrame(playbackRef.current.rafId);
        playbackRef.current.rafId = null;
      }
      return;
    }

    playbackRef.current.lastFrameMs = performance.now();

    const step = (now: number) => {
      const dt = (now - playbackRef.current.lastFrameMs) / 1000;
      playbackRef.current.lastFrameMs = now;

      setCurrentTimeSec((prev) => {
        const next = prev + dt;
        if (next >= totalDurationSec) {
          return 0; // Loop smoothly during preview
        }
        return next;
      });

      playbackRef.current.rafId = requestAnimationFrame(step);
    };

    playbackRef.current.rafId = requestAnimationFrame(step);

    return () => {
      if (playbackRef.current.rafId !== null) {
        cancelAnimationFrame(playbackRef.current.rafId);
        playbackRef.current.rafId = null;
      }
    };
  }, [isPlaying, totalDurationSec]);

  // Handlers
  const handleApplyGlobalTransition = (type: VideoTransitionType) => {
    setDefaultTransition(type);
    setSlides((prev) => prev.map((s) => ({ ...s, transitionToNext: type })));
  };

  const handleSlideTransitionChange = (slideId: string, type: VideoTransitionType) => {
    setSlides((prev) =>
      prev.map((s) => (s.id === slideId ? { ...s, transitionToNext: type } : s))
    );
  };

  const handleSlideDurationChange = (slideId: string, deltaOrValue: number, isDelta = false) => {
    setSlides((prev) =>
      prev.map((s) => {
        if (s.id !== slideId) return s;
        const next = isDelta ? s.durationSec + deltaOrValue : deltaOrValue;
        return {
          ...s,
          durationSec: Math.max(0.8, Math.min(8.0, Math.round(next * 10) / 10)),
        };
      })
    );
  };

  const handleApplyGlobalDuration = (sec: number) => {
    const clamped = Math.max(0.8, Math.min(8.0, Math.round(sec * 10) / 10));
    setSlides((prev) => prev.map((s) => ({ ...s, durationSec: clamped })));
  };

  const handleAutoFitDuration = (targetSec: number) => {
    const active = slides.filter((s) => s.enabled);
    if (active.length === 0) return;

    // Count how many non-'none' transitions exist between active slides
    let transCount = 0;
    for (let i = 0; i < active.length - 1; i++) {
      if (active[i].transitionToNext !== 'none') transCount++;
    }

    // total = N * d - transCount * T  =>  d = (targetSec + transCount * T) / N
    const idealPerSlide = (targetSec + transCount * transitionDurationSec) / active.length;
    const clamped = Math.max(0.8, Math.min(8.0, Math.floor(idealPerSlide * 10) / 10));

    setSlides((prev) => prev.map((s) => (s.enabled ? { ...s, durationSec: clamped } : s)));
  };

  const handleMoveSlide = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= slides.length) return;
    setSlides((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  const handleReorderSlide = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= slides.length || toIdx >= slides.length) {
      return;
    }
    setSlides((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const handleThumbnailMouseEnter = (
    e: React.MouseEvent<HTMLDivElement>,
    slide: VideoSlide,
    index: number
  ) => {
    if (draggedSlideIdx !== null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const previewW = 300;
    const previewH = 270;
    // Prefer showing to the left of the slide list so it sits over the preview column cleanly
    let left = rect.left - previewW - 14;
    if (left < 12) {
      left = Math.min(window.innerWidth - previewW - 12, rect.right + 14);
    }
    let top = rect.top + rect.height / 2 - previewH / 2;
    top = Math.max(12, Math.min(window.innerHeight - previewH - 12, top));
    setHoveredPreview({ slide, index, left, top });
  };

  const handleToggleSlideEnabled = (slideId: string) => {
    setSlides((prev) =>
      prev.map((s) => (s.id === slideId ? { ...s, enabled: !s.enabled } : s))
    );
  };

  const handleDeleteSlide = (slideId: string) => {
    setSlides((prev) => prev.filter((s) => s.id !== slideId));
  };

  const handleSyncFromCollection = () => {
    const smartDur = computeSmartSlideDuration(savedBatchMockups.length, transitionDurationSec);
    setSlides((prev) => {
      const externalSlides = prev.filter((s) => s.sourceType === 'external');
      const mockupSlides: VideoSlide[] = savedBatchMockups.map((m) => ({
        id: `slide_mockup_${m.id}`,
        sourceId: m.id,
        sourceType: 'mockup',
        title: m.mockupTitle || 'Mockup Etsy',
        dataUrl: m.dataUrl,
        durationSec: smartDur,
        transitionToNext: defaultTransition,
        enabled: true,
      }));
      return [...mockupSlides, ...externalSlides];
    });
    setCurrentTimeSec(0);
  };

  const handleAddExternalFiles = async (fileList: FileList | File[]) => {
    const newSlides: VideoSlide[] = [];
    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      if (!file.type.startsWith('image/')) continue;
      try {
        const dataUrl = await fileToDataUrl(file);
        newSlides.push({
          id: `slide_ext_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          sourceType: 'external',
          title: file.name.replace(/\.[^/.]+$/, ''),
          dataUrl,
          durationSec: slides.length > 0 ? slides[0].durationSec : 2.5,
          transitionToNext: defaultTransition,
          enabled: true,
        });
      } catch (err) {
        console.error('Gagal membaca gambar luar:', err);
      }
    }
    if (newSlides.length > 0) {
      setSlides((prev) => [...prev, ...newSlides]);
    }
  };

  const handleExportMp4 = async () => {
    if (enabledSlidesCount === 0 || isExporting) return;
    setIsPlaying(false);
    setIsExporting(true);
    setExportError(null);
    setLastExportInfo(null);
    setExportProgress({
      phase: 'preparing',
      percent: 1,
      currentFrame: 0,
      totalFrames: Math.round(totalDurationSec * exportSettings.fps),
    });

    try {
      const blob = await exportSlideshowToMp4(slides, exportSettings, (prog) => {
        setExportProgress(prog);
      });

      const dateTag = new Date().toISOString().slice(0, 10);
      const ratioTag = preset.ratio.replace(':', 'x');
      const fileName = `etsy_video_${ratioTag}_${Math.round(totalDurationSec)}s_${dateTag}.mp4`;
      downloadMp4File(blob, fileName);

      setLastExportInfo({
        fileName,
        sizeMB: (blob.size / (1024 * 1024)).toFixed(2),
        durationSec: totalDurationSec,
      });
    } catch (err: any) {
      console.error('Ralat menjana video MP4:', err);
      setExportError(err?.message || 'Gagal menjana video MP4. Sila cuba lagi.');
    } finally {
      setIsExporting(false);
    }
  };

  const avgSlideDuration = useMemo(() => {
    const active = slides.filter((s) => s.enabled);
    if (active.length === 0) return 2.5;
    const sum = active.reduce((acc, s) => acc + s.durationSec, 0);
    return Math.round((sum / active.length) * 10) / 10;
  }, [slides]);

  return (
    <div className="space-y-6">
      {/* Top Page Header & Etsy Compliance Bar */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3">
          <button
            onClick={onBackToStudio}
            className="p-2 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 transition-colors cursor-pointer shrink-0"
            title="Kembali ke Studio Mockup"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-600 text-white text-[10px] font-bold uppercase tracking-wide">
                <Film className="w-3 h-3" />
                Buat Video Etsy
              </span>
              <h1 className="text-base sm:text-lg font-bold text-stone-900">
                Penjana Video Slideshow Listing Etsy
              </h1>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Format rasmi Etsy: <strong>MP4 (H.264)</strong> &middot; <strong>3–15 saat</strong> &middot;{' '}
              <strong>1080p HD</strong> &middot; <strong>Tanpa Audio</strong> &middot; Maks 100 MB
            </p>
          </div>
        </div>

        {/* Etsy Duration Compliance Pill + Auto-Fit Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold ${
              etsyStatus.tone === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : etsyStatus.tone === 'error'
                ? 'bg-red-50 border-red-200 text-red-800'
                : etsyStatus.tone === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-stone-100 border-stone-200 text-stone-600'
            }`}
            title={etsyStatus.detail}
          >
            {etsyStatus.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{etsyStatus.label}</span>
          </div>

          {enabledSlidesCount > 0 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleAutoFitDuration(12)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 transition-colors cursor-pointer"
                title="Laras automatik durasi semua slaid supaya jumlah video ~12 saat (ideal untuk Etsy)"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Auto-Fit 12s</span>
              </button>
              <button
                type="button"
                onClick={() => handleAutoFitDuration(14.8)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200 transition-colors cursor-pointer"
                title="Laras automatik durasi semua slaid supaya muat tepat dalam had 15 saat Etsy"
              >
                <span>Maks 15s</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Live Video Preview + Export Settings */}
        <div className="lg:col-span-7 space-y-5">
          {/* Preview Player Card */}
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden">
            {/* Player Top Bar */}
            <div className="px-4 py-2.5 bg-stone-50 border-b border-stone-200 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-semibold text-stone-800">
                <Film className="w-4 h-4 text-orange-600" />
                <span>Pratonton Video Langsung</span>
                <span className="px-2 py-0.5 rounded-full bg-stone-200/80 text-stone-700 font-mono text-[10px]">
                  {preset.width}&times;{preset.height} ({preset.ratio})
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-stone-500">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-stone-100 border border-stone-200">
                  <VolumeX className="w-3 h-3 text-stone-500" />
                  Tanpa Bunyi
                </span>
                <span className="font-mono font-semibold text-stone-700">30 FPS</span>
              </div>
            </div>

            {/* Canvas Stage */}
            <div className="bg-stone-900/95 p-4 sm:p-6 flex items-center justify-center min-h-[320px] sm:min-h-[400px] relative">
              {enabledSlidesCount === 0 ? (
                <div className="text-center text-stone-400 space-y-3 py-12">
                  <div className="w-14 h-14 rounded-2xl bg-stone-800 border border-stone-700 flex items-center justify-center mx-auto text-stone-500">
                    <ImageIcon className="w-7 h-7" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-stone-200">
                      Tiada gambar mockup dipilih lagi
                    </p>
                    <p className="text-xs text-stone-400 mt-1 max-w-sm mx-auto">
                      Simpan mockup di Studio Mockup terlebih dahulu, atau klik{' '}
                      <strong>+ Tambah Gambar Luar</strong> di sebelah kanan untuk mula membina video.
                    </p>
                  </div>
                </div>
              ) : (
                <div
                  className="relative rounded-lg overflow-hidden shadow-2xl ring-1 ring-white/10 max-h-[440px] flex items-center justify-center cursor-pointer group"
                  onClick={() => setIsPlaying((p) => !p)}
                >
                  <canvas
                    ref={canvasRef}
                    className="max-w-full max-h-[440px] w-auto h-auto block"
                  />
                  {!isPlaying && (
                    <div className="absolute inset-0 bg-black/20 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                      <div className="w-14 h-14 rounded-full bg-orange-600/95 text-white flex items-center justify-center shadow-xl group-hover:scale-105 transition-transform">
                        <Play className="w-6 h-6 ml-0.5" />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Transport & Scrubber Bar */}
            <div className="px-4 py-3 bg-stone-50 border-t border-stone-200 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                disabled={enabledSlidesCount === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 disabled:bg-stone-300 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'Jeda' : 'Main'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setCurrentTimeSec(0);
                }}
                disabled={enabledSlidesCount === 0}
                className="p-1.5 rounded-lg bg-white hover:bg-stone-100 border border-stone-200 text-stone-600 disabled:opacity-40 transition-colors cursor-pointer shrink-0"
                title="Mula semula dari 0.0s"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <input
                type="range"
                min={0}
                max={Math.max(0.1, totalDurationSec)}
                step={0.05}
                value={Math.min(currentTimeSec, totalDurationSec)}
                onChange={(e) => {
                  setIsPlaying(false);
                  setCurrentTimeSec(parseFloat(e.target.value));
                }}
                disabled={enabledSlidesCount === 0}
                className="flex-1 accent-orange-600 h-1.5 bg-stone-200 rounded-lg cursor-pointer"
              />

              <span className="text-xs font-mono font-semibold text-stone-700 shrink-0 min-w-[78px] text-right">
                {currentTimeSec.toFixed(1)}s / {totalDurationSec.toFixed(1)}s
              </span>
            </div>
          </div>

          {/* Export Settings & Download Card */}
          <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-orange-600" />
                <h2 className="text-sm font-bold text-stone-900">
                  Tetapan Video &amp; Transisi
                </h2>
              </div>
              <span className="text-[11px] text-stone-500">
                {enabledSlidesCount} slaid aktif
              </span>
            </div>

            {/* 1. Etsy Aspect Ratio Preset */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-2">
                Nisbah &amp; Resolusi Video Etsy
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {ETSY_VIDEO_PRESETS.map((p) => {
                  const isSel = preset.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPreset(p)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isSel
                          ? 'bg-orange-50/70 border-orange-500 ring-1 ring-orange-500/20 shadow-2xs'
                          : 'bg-stone-50/60 border-stone-200 hover:bg-stone-100/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-stone-900">{p.name}</span>
                        {p.recommended && (
                          <span className="px-1.5 py-0.2 rounded bg-orange-600 text-white text-[9px] font-bold">
                            Disyorkan
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] font-mono text-stone-500 mt-0.5">
                        {p.width} &times; {p.height} px
                      </p>
                      <p className="text-[10px] text-stone-500 mt-0.5 leading-snug">
                        {p.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Global Transition Selector */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-stone-700">
                  Transisi Lalai (Untuk Semua Slaid)
                </label>
                <span className="text-[10px] text-stone-400">
                  Boleh juga tukar satu per satu di senarai slaid
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                {VIDEO_TRANSITION_OPTIONS.map((opt) => {
                  const isSel = defaultTransition === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleApplyGlobalTransition(opt.id)}
                      className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                        isSel
                          ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                          : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                      }`}
                      title={opt.description}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Timing & Ken Burns Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {/* Global Slide Duration */}
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/80">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-stone-700">Masa / Slaid</span>
                  <span className="font-mono font-bold text-orange-700">
                    {avgSlideDuration.toFixed(1)}s
                  </span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={5.0}
                  step={0.1}
                  value={avgSlideDuration}
                  onChange={(e) => handleApplyGlobalDuration(parseFloat(e.target.value))}
                  className="w-full accent-orange-600 h-1.5 bg-stone-200 rounded cursor-pointer"
                />
              </div>

              {/* Transition Speed */}
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/80">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-stone-700">Tempoh Transisi</span>
                  <span className="font-mono font-bold text-stone-800">
                    {transitionDurationSec}s
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {[0.3, 0.5, 0.8].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setTransitionDurationSec(val)}
                      className={`py-1 rounded text-[11px] font-semibold border cursor-pointer transition-colors ${
                        transitionDurationSec === val
                          ? 'bg-orange-600 text-white border-orange-600'
                          : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      {val}s
                    </button>
                  ))}
                </div>
              </div>

              {/* Subtle Ken Burns Zoom */}
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/80 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-stone-700 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    Zum Sinematik
                  </span>
                  <button
                    type="button"
                    onClick={() => setEnableKenBurns((v) => !v)}
                    className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer ${
                      enableKenBurns ? 'bg-orange-600' : 'bg-stone-300'
                    }`}
                    title="Aktifkan gerakan zum perlahan pada setiap gambar mockup"
                  >
                    <div
                      className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                        enableKenBurns ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
                <p className="text-[10px] text-stone-500 mt-1">
                  Gerakan zum halus supaya mockup statik nampak hidup
                </p>
              </div>
            </div>

            {/* Export Error / Success Feedback */}
            {exportError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{exportError}</span>
              </div>
            )}

            {lastExportInfo && !isExporting && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    <strong>Video MP4 berjaya dimuat turun!</strong> ({lastExportInfo.sizeMB} MB &middot;{' '}
                    {lastExportInfo.durationSec.toFixed(1)}s &middot; Sedia untuk upload ke Etsy)
                  </span>
                </div>
                <span className="font-mono text-[10px] text-emerald-700">
                  {lastExportInfo.fileName}
                </span>
              </div>
            )}

            {/* Progress Bar during Export */}
            {isExporting && exportProgress && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold text-stone-700">
                  <span>
                    {exportProgress.phase === 'preparing'
                      ? 'Menyediakan gambar mockup...'
                      : exportProgress.phase === 'encoding'
                      ? `Menjana Video MP4 (Bingkai ${exportProgress.currentFrame}/${exportProgress.totalFrames})...`
                      : 'Memuktamadkan fail MP4...'}
                  </span>
                  <span className="font-mono text-orange-600">{exportProgress.percent}%</span>
                </div>
                <div className="w-full h-2.5 bg-stone-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-orange-500 to-amber-500 transition-all duration-150"
                    style={{ width: `${exportProgress.percent}%` }}
                  />
                </div>
              </div>
            )}

            {/* Primary Download MP4 Button */}
            <button
              type="button"
              onClick={handleExportMp4}
              disabled={enabledSlidesCount === 0 || isExporting}
              className="w-full py-3.5 px-5 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:bg-stone-300 disabled:text-stone-500 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Download className={`w-4 h-4 ${isExporting ? 'animate-bounce' : ''}`} />
              <span>
                {isExporting
                  ? `Sedang Menjana Video MP4... (${exportProgress?.percent ?? 0}%)`
                  : `Muat Turun Video MP4 (Format Etsy · ${totalDurationSec.toFixed(1)}s)`}
              </span>
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: Slides & Between-Slide Transitions */}
        <div className="lg:col-span-5 space-y-4">
          <div
            onDragOver={(e) => {
              if (draggedSlideIdx !== null) return;
              if (e.dataTransfer.types.includes('Files')) {
                e.preventDefault();
                setIsDraggingFiles(true);
              }
            }}
            onDragLeave={() => setIsDraggingFiles(false)}
            onDrop={(e) => {
              if (draggedSlideIdx !== null) return;
              e.preventDefault();
              setIsDraggingFiles(false);
              if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                handleAddExternalFiles(e.dataTransfer.files);
              }
            }}
            className={`bg-white rounded-2xl border p-4 shadow-xs space-y-3.5 transition-all ${
              isDraggingFiles
                ? 'border-orange-500 ring-2 ring-orange-400/40 bg-orange-50/30'
                : 'border-stone-200'
            }`}
          >
            {/* Hidden External File Input */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  handleAddExternalFiles(e.target.files);
                  e.target.value = '';
                }
              }}
              className="hidden"
            />

            {/* Header */}
            <div className="flex items-center justify-between gap-2 flex-wrap border-b border-stone-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-stone-900">
                  Slaid Video &amp; Transisi ({slides.length})
                </h2>
                <p className="text-[11px] text-stone-500">
                  Klik &amp; seret kad untuk susun turutan &middot; Halakan tetikus pada thumbnail untuk pratonton besar.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {savedBatchMockups.length > 0 && (
                  <button
                    type="button"
                    onClick={handleSyncFromCollection}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors cursor-pointer"
                    title="Muat semula semua mockup daripada Koleksi Mockup Siap"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Segerak ({savedBatchMockups.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 transition-colors cursor-pointer"
                  title="Muat naik gambar mockup atau cover tambahan dari komputer anda"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Gambar Luar</span>
                </button>
              </div>
            </div>

            {/* External Upload Drop Strip */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-stone-200 hover:border-orange-400 hover:bg-orange-50/40 rounded-xl p-3 text-center cursor-pointer transition-all flex items-center justify-center gap-2.5"
            >
              <Upload className="w-4 h-4 text-orange-600 shrink-0" />
              <span className="text-xs text-stone-600">
                Seret &amp; lepas gambar luar (JPG/PNG/WebP) atau{' '}
                <strong className="text-orange-700">klik untuk tambah</strong>
              </span>
            </div>

            {/* Slides List with Inline Between-Slide Transitions */}
            {slides.length === 0 ? (
              <div className="py-10 text-center text-xs text-stone-400 space-y-2">
                <p>Belum ada slaid dalam senarai.</p>
                <p>
                  Simpan mockup di <strong>Studio Mockup</strong> atau muat naik gambar di atas.
                </p>
              </div>
            ) : (
              <div
                onScroll={() => setHoveredPreview(null)}
                className="space-y-1 max-h-[620px] overflow-y-auto pr-1 scrollbar-thin"
              >
                {slides.map((slide, idx) => {
                  const isLast = idx === slides.length - 1;
                  const isBeingDragged = draggedSlideIdx === idx;
                  const isDropTarget =
                    dragOverSlideIdx === idx && draggedSlideIdx !== null && draggedSlideIdx !== idx;
                  return (
                    <React.Fragment key={slide.id}>
                      {/* Slide Card (Draggable for Reordering) */}
                      <div
                        draggable
                        onDragStart={(e) => {
                          setDraggedSlideIdx(idx);
                          setHoveredPreview(null);
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData('text/plain', String(idx));
                        }}
                        onDragOver={(e) => {
                          if (draggedSlideIdx === null) return;
                          e.preventDefault();
                          e.stopPropagation();
                          e.dataTransfer.dropEffect = 'move';
                          if (dragOverSlideIdx !== idx) {
                            setDragOverSlideIdx(idx);
                          }
                        }}
                        onDragLeave={() => {
                          if (dragOverSlideIdx === idx) {
                            setDragOverSlideIdx(null);
                          }
                        }}
                        onDrop={(e) => {
                          if (draggedSlideIdx === null) return;
                          e.preventDefault();
                          e.stopPropagation();
                          handleReorderSlide(draggedSlideIdx, idx);
                          setDraggedSlideIdx(null);
                          setDragOverSlideIdx(null);
                        }}
                        onDragEnd={() => {
                          setDraggedSlideIdx(null);
                          setDragOverSlideIdx(null);
                        }}
                        className={`p-2.5 rounded-xl border transition-all flex items-center gap-2 cursor-grab active:cursor-grabbing select-none ${
                          isBeingDragged
                            ? 'opacity-45 border-dashed border-orange-400 bg-orange-50/40 scale-[0.99]'
                            : isDropTarget
                            ? 'border-orange-500 ring-2 ring-orange-500/35 bg-orange-50/50 shadow-sm'
                            : slide.enabled
                            ? 'bg-white border-stone-200 hover:border-stone-300 shadow-2xs'
                            : 'bg-stone-50 border-stone-200/60 opacity-55'
                        }`}
                        title="Klik dan seret ke atas atau bawah untuk susun semula turutan slaid"
                      >
                        {/* Drag Handle */}
                        <div className="text-stone-300 hover:text-stone-500 shrink-0 -ml-0.5">
                          <GripVertical className="w-4 h-4" />
                        </div>

                        {/* Thumbnail with Rollover Preview */}
                        <div
                          onMouseEnter={(e) => handleThumbnailMouseEnter(e, slide, idx)}
                          onMouseLeave={() => setHoveredPreview(null)}
                          className="relative w-14 h-11 rounded-lg bg-stone-100 border border-stone-200 hover:border-orange-400 hover:ring-2 hover:ring-orange-400/30 overflow-hidden shrink-0 cursor-zoom-in transition-all"
                        >
                          <img
                            src={slide.dataUrl}
                            alt={slide.title}
                            draggable={false}
                            className="w-full h-full object-cover pointer-events-none"
                          />
                          <span className="absolute top-0.5 left-0.5 px-1 py-0.2 rounded bg-stone-900/80 text-white text-[9px] font-bold pointer-events-none">
                            #{idx + 1}
                          </span>
                        </div>

                        {/* Info & Duration Control */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-stone-800 truncate" title={slide.title}>
                              {slide.title}
                            </p>
                            <span
                              className={`px-1.5 py-0.2 rounded text-[9px] font-bold shrink-0 ${
                                slide.sourceType === 'mockup'
                                  ? 'bg-orange-100 text-orange-800'
                                  : 'bg-indigo-100 text-indigo-800'
                              }`}
                            >
                              {slide.sourceType === 'mockup' ? 'Mockup' : 'Luar'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="text-[10px] text-stone-500">Durasi:</span>
                            <button
                              type="button"
                              onClick={() => handleSlideDurationChange(slide.id, -0.2, true)}
                              className="w-5 h-5 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center justify-center cursor-pointer"
                            >
                              -
                            </button>
                            <span className="text-[11px] font-mono font-bold text-stone-800 min-w-[32px] text-center">
                              {slide.durationSec.toFixed(1)}s
                            </span>
                            <button
                              type="button"
                              onClick={() => handleSlideDurationChange(slide.id, 0.2, true)}
                              className="w-5 h-5 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center justify-center cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleSlideEnabled(slide.id)}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              slide.enabled
                                ? 'text-stone-600 hover:bg-stone-100'
                                : 'text-stone-400 bg-stone-200/70'
                            }`}
                            title={slide.enabled ? 'Sembunyikan slaid ini dari video' : 'Sertakan slaid ini'}
                          >
                            {slide.enabled ? (
                              <Eye className="w-3.5 h-3.5" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleMoveSlide(idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 disabled:opacity-25 cursor-pointer"
                            title="Alih ke atas"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleMoveSlide(idx, 1)}
                            disabled={isLast}
                            className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-100 disabled:opacity-25 cursor-pointer"
                            title="Alih ke bawah"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteSlide(slide.id)}
                            className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Buang slaid ini dari video"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Inline Transition Selector Between Slide idx and idx+1 */}
                      {!isLast && (
                        <div className="flex items-center justify-center py-0.5">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-stone-100 border border-stone-200/90 text-[10px] text-stone-600">
                            <span className="font-semibold text-stone-500">Transisi:</span>
                            <select
                              value={slide.transitionToNext}
                              onChange={(e) =>
                                handleSlideTransitionChange(
                                  slide.id,
                                  e.target.value as VideoTransitionType
                                )
                              }
                              className="bg-transparent font-bold text-orange-700 outline-none cursor-pointer"
                            >
                              {VIDEO_TRANSITION_OPTIONS.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.shortLabel}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
      {/* Floating Rollover Image Preview Popover */}
      {hoveredPreview && draggedSlideIdx === null && (
        <div
          className="fixed z-50 pointer-events-none w-[300px] bg-white rounded-2xl border border-stone-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100"
          style={{ left: `${hoveredPreview.left}px`, top: `${hoveredPreview.top}px` }}
        >
          <div className="bg-stone-100 flex items-center justify-center p-2">
            <img
              src={hoveredPreview.slide.dataUrl}
              alt={hoveredPreview.slide.title}
              className="w-full max-h-[210px] object-contain rounded-lg"
            />
          </div>
          <div className="px-3 py-2 bg-white border-t border-stone-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="px-1.5 py-0.5 rounded bg-stone-900 text-white text-[10px] font-bold shrink-0">
                #{hoveredPreview.index + 1}
              </span>
              <span className="text-xs font-bold text-stone-800 truncate">
                {hoveredPreview.slide.title}
              </span>
            </div>
            <span className="text-[11px] font-mono font-semibold text-orange-700 shrink-0">
              {hoveredPreview.slide.durationSec.toFixed(1)}s
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
