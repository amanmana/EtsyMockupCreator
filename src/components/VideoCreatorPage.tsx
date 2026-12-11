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
  ArrowLeft,
  ArrowRight,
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
    const previewH = 264;
    // On the bottom horizontal timeline, pop the preview cleanly ABOVE the thumbnail
    let left = rect.left + rect.width / 2 - previewW / 2;
    left = Math.max(12, Math.min(window.innerWidth - previewW - 12, left));
    let top = rect.top - previewH - 12;
    if (top < 12) {
      top = Math.min(window.innerHeight - previewH - 12, rect.bottom + 12);
    }
    setHoveredPreview({ slide, index, left, top });
  };

  const handleSeekToSlide = (slideId: string) => {
    const seg = timeline.segments.find((s) => s.slide.id === slideId);
    if (seg) {
      setIsPlaying(false);
      setCurrentTimeSec(seg.startSec + 0.05);
    }
  };

  const handleToggleSlideEnabled = (slideId: string) => {
    setSlides((prev) =>
      prev.map((s) => (s.id === slideId ? { ...s, enabled: !s.enabled } : s))
    );
  };

  const handleDeleteSlide = (slideId: string) => {
    setSlides((prev) => prev.filter((s) => s.id !== slideId));
  };

  const handleClearAllSlides = () => {
    setIsPlaying(false);
    setCurrentTimeSec(0);
    setHoveredPreview(null);
    setSlides([]);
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

      {/* TOP ROW (CapCut-style Universal Video Editor Layout): Preview Left + Inspector Settings Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* LEFT COLUMN (7/12): Live Video Preview Player */}
        <div className="lg:col-span-7 flex flex-col">
          {/* Preview Player Card */}
          <div className="bg-white rounded-2xl border border-stone-200 shadow-xs overflow-hidden flex flex-col flex-1">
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
            <div className="bg-stone-900/95 p-4 sm:p-6 flex-1 flex items-center justify-center min-h-[340px] sm:min-h-[420px] relative">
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
                      <strong>+ Tambah Gambar Luar</strong> di garis masa bawah untuk mula membina video.
                    </p>
                  </div>
                </div>
              ) : (
                <div
                  className="relative rounded-lg overflow-hidden shadow-2xl ring-1 ring-white/10 max-h-[430px] flex items-center justify-center cursor-pointer group"
                  onClick={() => setIsPlaying((p) => !p)}
                >
                  <canvas
                    ref={canvasRef}
                    className="max-w-full max-h-[430px] w-auto h-auto block"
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
        </div>

        {/* RIGHT COLUMN (5/12): Video & Transition Inspector Settings */}
        <div className="lg:col-span-5 flex flex-col">
          {/* Export Settings & Download Card */}
          <div className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-xs space-y-4 flex-1 flex flex-col justify-between">
            <div className="space-y-4">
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
                <div className="grid grid-cols-3 gap-2">
                  {ETSY_VIDEO_PRESETS.map((p) => {
                    const isSel = preset.id === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPreset(p)}
                        className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                          isSel
                            ? 'bg-orange-50/70 border-orange-500 ring-1 ring-orange-500/20 shadow-2xs'
                            : 'bg-stone-50/60 border-stone-200 hover:bg-stone-100/70'
                        }`}
                        title={p.description}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-stone-900">{p.ratio}</span>
                          {p.recommended && (
                            <span className="px-1 py-0.2 rounded bg-orange-600 text-white text-[8px] font-bold">
                              Syorkan
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] font-mono text-stone-500 mt-0.5">
                          {p.width}&times;{p.height}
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
                    Transisi Lalai (Semua Slaid)
                  </label>
                  <span className="text-[10px] text-stone-400">
                    Atau pilih antara klip di bawah
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                  {VIDEO_TRANSITION_OPTIONS.map((opt) => {
                    const isSel = defaultTransition === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleApplyGlobalTransition(opt.id)}
                        className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer ${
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

              {/* 3. Timing & Ken Burns */}
              <div className="grid grid-cols-2 gap-2.5">
                {/* Global Slide Duration */}
                <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200/80">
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
                <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200/80">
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
              </div>

              {/* Subtle Ken Burns Zoom */}
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/80 flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    Zum Sinematik (Ken Burns)
                  </span>
                  <p className="text-[10px] text-stone-500 mt-0.5">
                    Gerakan zum halus supaya mockup statik nampak lebih hidup
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEnableKenBurns((v) => !v)}
                  className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer shrink-0 ${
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
            </div>

            {/* Bottom Export Action Area */}
            <div className="space-y-3 pt-2 border-t border-stone-100">
              {exportError && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{exportError}</span>
                </div>
              )}

              {lastExportInfo && !isExporting && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-0.5">
                  <div className="flex items-center gap-1.5 font-bold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Video MP4 dimuat turun! ({lastExportInfo.sizeMB} MB &middot;{' '}
                      {lastExportInfo.durationSec.toFixed(1)}s)
                    </span>
                  </div>
                  <p className="font-mono text-[10px] text-emerald-700 truncate pl-5">
                    {lastExportInfo.fileName}
                  </p>
                </div>
              )}

              {isExporting && exportProgress && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-stone-700">
                    <span>
                      {exportProgress.phase === 'preparing'
                        ? 'Menyediakan gambar mockup...'
                        : exportProgress.phase === 'encoding'
                        ? `Menjana Video MP4 (${exportProgress.currentFrame}/${exportProgress.totalFrames})...`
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

              <button
                type="button"
                onClick={handleExportMp4}
                disabled={enabledSlidesCount === 0 || isExporting}
                className="w-full py-3.5 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:bg-stone-300 disabled:text-stone-500 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Download className={`w-4 h-4 ${isExporting ? 'animate-bounce' : ''}`} />
                <span>
                  {isExporting
                    ? `Menjana Video MP4... (${exportProgress?.percent ?? 0}%)`
                    : `Muat Turun Video MP4 (${totalDurationSec.toFixed(1)}s)`}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM ROW (100% Full-Width Horizontal Timeline Dock — CapCut Style) */}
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
        className={`bg-white rounded-2xl border p-4 shadow-xs space-y-3 transition-all ${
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

        {/* Timeline Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-stone-900">
                Slaid Video &amp; Transisi ({slides.length})
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-stone-100 border border-stone-200 text-[10px] font-mono font-semibold text-stone-600">
                Jumlah {totalDurationSec.toFixed(1)}s
              </span>
            </div>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Klik &amp; seret klip ke kiri/kanan untuk susun &middot; Halakan tetikus pada thumbnail untuk pratonton besar &middot; Seret fail gambar dari komputer ke sini untuk tambah.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {slides.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      `Padam semua ${slides.length} slaid daripada garis masa video ini?`
                    )
                  ) {
                    handleClearAllSlides();
                  }
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors cursor-pointer"
                title="Kosongkan semua slaid daripada garis masa video"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Padam Semua</span>
              </button>
            )}
            {savedBatchMockups.length > 0 && (
              <button
                type="button"
                onClick={handleSyncFromCollection}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors cursor-pointer"
                title="Muat semula semua mockup daripada Koleksi Mockup Siap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Segerak ({savedBatchMockups.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 transition-colors cursor-pointer"
              title="Muat naik gambar mockup atau cover tambahan dari komputer anda"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Gambar Luar</span>
            </button>
          </div>
        </div>

        {/* Horizontal Timeline Strip */}
        {slides.length === 0 ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-stone-200 hover:border-orange-400 hover:bg-orange-50/40 rounded-xl py-10 text-center cursor-pointer transition-all space-y-2"
          >
            <Upload className="w-6 h-6 text-orange-600 mx-auto" />
            <p className="text-xs font-semibold text-stone-700">
              Belum ada slaid dalam garis masa.
            </p>
            <p className="text-[11px] text-stone-500">
              Simpan mockup di <strong>Studio Mockup</strong> atau klik / seret gambar luar (JPG/PNG/WebP) ke sini.
            </p>
          </div>
        ) : (
          <div
            onScroll={() => setHoveredPreview(null)}
            className="flex items-stretch gap-2 overflow-x-auto pb-2 pt-1 scrollbar-thin"
          >
            {slides.map((slide, idx) => {
              const isLast = idx === slides.length - 1;
              const isBeingDragged = draggedSlideIdx === idx;
              const isDropTarget =
                dragOverSlideIdx === idx && draggedSlideIdx !== null && draggedSlideIdx !== idx;
              return (
                <React.Fragment key={slide.id}>
                  {/* Horizontal Timeline Clip Card (Draggable) */}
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
                    className={`w-[178px] shrink-0 p-2 rounded-xl border transition-all flex flex-col justify-between gap-2 cursor-grab active:cursor-grabbing select-none ${
                      isBeingDragged
                        ? 'opacity-45 border-dashed border-orange-400 bg-orange-50/40 scale-[0.98]'
                        : isDropTarget
                        ? 'border-orange-500 ring-2 ring-orange-500/35 bg-orange-50/50 shadow-sm'
                        : slide.enabled
                        ? 'bg-white border-stone-200 hover:border-stone-300 shadow-2xs'
                        : 'bg-stone-50 border-stone-200/60 opacity-55'
                    }`}
                    title="Klik & seret ke kiri/kanan untuk susun semula turutan klip"
                  >
                    {/* Card Top Bar: Drag Handle + Index + Source + Hide/Delete */}
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1 min-w-0">
                        <GripVertical className="w-3.5 h-3.5 text-stone-300 shrink-0" />
                        <span className="px-1.5 py-0.2 rounded bg-stone-900 text-white text-[9px] font-bold shrink-0">
                          #{idx + 1}
                        </span>
                        <span
                          className={`px-1.5 py-0.2 rounded text-[9px] font-bold truncate ${
                            slide.sourceType === 'mockup'
                              ? 'bg-orange-100 text-orange-800'
                              : 'bg-indigo-100 text-indigo-800'
                          }`}
                        >
                          {slide.sourceType === 'mockup' ? 'Mockup' : 'Luar'}
                        </span>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleSlideEnabled(slide.id);
                          }}
                          className={`p-1 rounded transition-colors cursor-pointer ${
                            slide.enabled
                              ? 'text-stone-500 hover:bg-stone-100'
                              : 'text-stone-400 bg-stone-200/70'
                          }`}
                          title={slide.enabled ? 'Sembunyikan slaid ini' : 'Sertakan slaid ini'}
                        >
                          {slide.enabled ? (
                            <Eye className="w-3 h-3" />
                          ) : (
                            <EyeOff className="w-3 h-3" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteSlide(slide.id);
                          }}
                          className="p-1 rounded text-stone-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Buang slaid ini"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Thumbnail with Rollover Preview & Click-to-Seek */}
                    <div
                      onMouseEnter={(e) => handleThumbnailMouseEnter(e, slide, idx)}
                      onMouseLeave={() => setHoveredPreview(null)}
                      onClick={() => handleSeekToSlide(slide.id)}
                      className="relative w-full h-[98px] rounded-lg bg-stone-100 border border-stone-200 hover:border-orange-400 hover:ring-2 hover:ring-orange-400/30 overflow-hidden cursor-zoom-in transition-all"
                    >
                      <img
                        src={slide.dataUrl}
                        alt={slide.title}
                        draggable={false}
                        className="w-full h-full object-cover pointer-events-none"
                      />
                    </div>

                    {/* Title + Duration & Left/Right Reorder Row */}
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold text-stone-800 truncate" title={slide.title}>
                        {slide.title}
                      </p>

                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleSlideDurationChange(slide.id, -0.2, true)}
                            className="w-5 h-5 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center justify-center cursor-pointer"
                            title="Kurangkan durasi"
                          >
                            -
                          </button>
                          <span className="text-[11px] font-mono font-bold text-stone-800 min-w-[30px] text-center">
                            {slide.durationSec.toFixed(1)}s
                          </span>
                          <button
                            type="button"
                            onClick={() => handleSlideDurationChange(slide.id, 0.2, true)}
                            className="w-5 h-5 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center justify-center cursor-pointer"
                            title="Tambah durasi"
                          >
                            +
                          </button>
                        </div>

                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => handleMoveSlide(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 rounded text-stone-500 hover:text-stone-900 hover:bg-stone-100 disabled:opacity-25 cursor-pointer"
                            title="Alih ke kiri"
                          >
                            <ArrowLeft className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveSlide(idx, 1)}
                            disabled={isLast}
                            className="p-1 rounded text-stone-500 hover:text-stone-900 hover:bg-stone-100 disabled:opacity-25 cursor-pointer"
                            title="Alih ke kanan"
                          >
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Inline Horizontal Transition Connector Between Clips (CapCut Style) */}
                  {!isLast && (
                    <div className="flex flex-col items-center justify-center shrink-0 px-0.5">
                      <div className="w-px h-6 bg-stone-200" />
                      <div
                        className="px-2 py-1 rounded-lg bg-stone-100 hover:bg-orange-50 border border-stone-200 hover:border-orange-300 transition-colors flex flex-col items-center gap-0.5"
                        title={`Transisi antara #${idx + 1} dan #${idx + 2}`}
                      >
                        <span className="text-[8px] font-bold uppercase tracking-wider text-stone-400">
                          Transisi
                        </span>
                        <select
                          value={slide.transitionToNext}
                          onChange={(e) =>
                            handleSlideTransitionChange(
                              slide.id,
                              e.target.value as VideoTransitionType
                            )
                          }
                          className="bg-transparent text-[10px] font-bold text-orange-700 outline-none cursor-pointer text-center"
                        >
                          {VIDEO_TRANSITION_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.shortLabel}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="w-px h-6 bg-stone-200" />
                    </div>
                  )}
                </React.Fragment>
              );
            })}

            {/* Quick "+ Tambah Gambar Luar" End-of-Timeline Tile */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-[124px] shrink-0 rounded-xl border-2 border-dashed border-stone-200 hover:border-orange-400 hover:bg-orange-50/40 p-3 flex flex-col items-center justify-center gap-2 text-center cursor-pointer transition-all group"
              title="Tambah gambar mockup atau cover luar ke hujung garis masa"
            >
              <div className="w-9 h-9 rounded-full bg-orange-50 group-hover:bg-orange-100 border border-orange-200 text-orange-600 flex items-center justify-center transition-transform group-hover:scale-105">
                <Plus className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-bold text-stone-700 group-hover:text-orange-800 leading-tight">
                Tambah Gambar
              </span>
              <span className="text-[9px] text-stone-400">JPG / PNG / WebP</span>
            </button>
          </div>
        )}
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
