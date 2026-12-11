import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  Sparkles,
  Camera,
  Layers,
  Maximize,
  Minimize,
  Move,
  Trash2,
  Check,
  BookmarkPlus,
  PackageCheck,
  Archive,
  CheckCircle2,
  FolderDown,
  RefreshCw,
  FlipHorizontal,
  Palette,
  X,
  Film,
} from 'lucide-react';
import {
  MockupTemplate,
  UserArtwork,
  ArtworkTransform,
  EtsyPreset,
  PlacedClipart,
} from '../types/mockup';
import { ETSY_PRESETS } from '../utils/etsyGuidelines';
import {
  renderMockup,
  exportCanvasToJpgBlob,
  downloadJpgFile,
  hitTestClipart,
  hitTestClipartCorner,
  getClipartGeometry,
  getArtworkSlot,
  CornerHandleId,
} from '../utils/canvasRenderer';
import { SavedBatchMockupRecord } from '../utils/artworkStorage';
import { isSvgArtwork } from '../utils/imageAnalyzer';

interface MockupCanvasViewProps {
  mockup: MockupTemplate;
  artwork: UserArtwork | null;
  transform: ArtworkTransform;
  onTransformChange: (t: ArtworkTransform) => void;
  activePreset: EtsyPreset;
  onSelectPreset: (preset: EtsyPreset) => void;
  onOpenGuidelines: () => void;
  onOpenAIAdvisor: () => void;
  placedCliparts?: PlacedClipart[];
  selectedClipartId?: string | null;
  onSelectClipart?: (id: string | null) => void;
  onRemoveClipart?: (id: string) => void;
  savedBatchMockups?: SavedBatchMockupRecord[];
  onSaveBatchMockup?: (item: SavedBatchMockupRecord) => Promise<void>;
  onDeleteBatchMockup?: (id: string) => void;
  onClearBatchMockups?: () => void;
  onDownloadBatchZip?: () => Promise<void>;
  activeBatchItemId?: string | null;
  onSelectBatchMockup?: (item: SavedBatchMockupRecord) => void;
  onClearActiveBatchSelection?: () => void;
  fallbackPreviewUrl?: string | null;
  onOpenVideoCreator?: () => void;
}

function getCornerCursor(corner: CornerHandleId, rotationDeg: number): string {
  let baseAngle = corner === 'tr' || corner === 'bl' ? 135 : 45;
  const screenAngle = (((baseAngle + rotationDeg) % 180) + 180) % 180;
  if (screenAngle >= 22.5 && screenAngle < 67.5) {
    return 'nwse-resize';
  } else if (screenAngle >= 67.5 && screenAngle < 112.5) {
    return 'ns-resize';
  } else if (screenAngle >= 112.5 && screenAngle < 157.5) {
    return 'nesw-resize';
  } else {
    return 'ew-resize';
  }
}

export const MockupCanvasView: React.FC<MockupCanvasViewProps> = ({
  mockup,
  artwork,
  transform,
  onTransformChange,
  activePreset,
  onSelectPreset,
  placedCliparts = [],
  selectedClipartId = null,
  onSelectClipart,
  onRemoveClipart,
  savedBatchMockups = [],
  onSaveBatchMockup,
  onDeleteBatchMockup,
  onClearBatchMockups,
  onDownloadBatchZip,
  activeBatchItemId = null,
  onSelectBatchMockup,
  onClearActiveBatchSelection,
  fallbackPreviewUrl = null,
  onOpenVideoCreator,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [clipToSlot, setClipToSlot] = useState(false); // Default: FREE PLACEMENT, NO CLIPPING
  const [enablePhotorealisticOverlay, setEnablePhotorealisticOverlay] = useState(true);
  const [garmentColor, setGarmentColor] = useState<'white' | 'cream' | 'heather_grey' | 'black'>('white');
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSavingBatch, setIsSavingBatch] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  const activeBatchIndex = savedBatchMockups.findIndex((x) => x.id === activeBatchItemId);
  const activeBatchItem = activeBatchIndex >= 0 ? savedBatchMockups[activeBatchIndex] : null;
  const selectedPlacedClipart =
    placedCliparts.find((c) => c.id === selectedClipartId) || placedCliparts[0] || null;
  const isCurrentSvg = isSvgArtwork(
    selectedPlacedClipart?.dataUrl || artwork?.dataUrl,
    selectedPlacedClipart?.name || artwork?.name
  );
  const [blendMode, setBlendMode] = useState<GlobalCompositeOperation | 'multiply' | 'source-over' | 'darken' | 'overlay'>(
    transform.blendMode || (mockup.isRealPhoto ? 'multiply' : 'source-over')
  );

  // Sync blend mode when mockup or transform changes
  useEffect(() => {
    if (transform.blendMode) {
      setBlendMode(transform.blendMode);
    } else if (mockup.isRealPhoto) {
      setBlendMode(mockup.blendMode === 'source-over' ? 'source-over' : 'multiply');
    }
  }, [mockup.id, mockup.isRealPhoto, mockup.blendMode, transform.blendMode]);

  // Drag interaction states: 'none' | 'move' | 'resize'
  type DragMode = 'none' | 'move' | 'resize';
  const [dragMode, setDragMode] = useState<DragMode>('none');
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [initialOffsets, setInitialOffsets] = useState({ x: 0, y: 0 });
  const [resizeCorner, setResizeCorner] = useState<CornerHandleId | null>(null);
  const [resizeInfo, setResizeInfo] = useState<{
    slotCenterX: number;
    slotCenterY: number;
    baseHalfW: number;
    baseHalfH: number;
    diag0: number;
    angleRad: number;
    sx: number;
    sy: number;
  }>({
    slotCenterX: 0,
    slotCenterY: 0,
    baseHalfW: 100,
    baseHalfH: 100,
    diag0: 141.42,
    angleRad: 0,
    sx: 1,
    sy: 1,
  });
  const [canvasCursor, setCanvasCursor] = useState<string>('default');

  // Load the active artwork image whenever artwork dataUrl changes
  useEffect(() => {
    if (!artwork || !artwork.dataUrl) {
      setLoadedImage(null);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = artwork.dataUrl;
    img.onload = () => {
      setLoadedImage(img);
    };
    img.onerror = (e) => {
      console.error('Gagal memuat naik imej untuk canvas:', e);
    };
  }, [artwork?.dataUrl]);

  // Redraw canvas whenever dependencies change
  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = activePreset.width;
    canvas.height = activePreset.height;

    renderMockup(ctx, {
      mockup,
      userImage: loadedImage,
      transform,
      placedCliparts,
      selectedClipartId,
      showSelectionOutline: true,
      preset: activePreset,
      showSafeZone,
      enablePhotorealisticOverlay,
      garmentColor,
      customBlendMode: blendMode,
      clipToSlot,
      fallbackBackgroundUrl: fallbackPreviewUrl || undefined,
      onPhotoLoaded: () => {
        // Redraw when background real photo finishes downloading
        if (canvasRef.current) {
          const c = canvasRef.current.getContext('2d');
          if (c) {
            renderMockup(c, {
              mockup,
              userImage: loadedImage,
              transform,
              placedCliparts,
              selectedClipartId,
              showSelectionOutline: true,
              preset: activePreset,
              showSafeZone,
              enablePhotorealisticOverlay,
              garmentColor,
              customBlendMode: blendMode,
              clipToSlot,
              fallbackBackgroundUrl: fallbackPreviewUrl || undefined,
            });
          }
        }
      },
    });
  }, [mockup, loadedImage, transform, placedCliparts, selectedClipartId, activePreset, showSafeZone, enablePhotorealisticOverlay, garmentColor, blendMode, clipToSlot, fallbackPreviewUrl]);

  useEffect(() => {
    redraw();
  }, [redraw, activeBatchItemId, fallbackPreviewUrl]);

  // Handle pointer down with corner resize, clipart selection & outside click deselect
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const clickCanvasX = (e.clientX - rect.left) * (canvas.width / rect.width);
    const clickCanvasY = (e.clientY - rect.top) * (canvas.height / rect.height);
    const slot = getArtworkSlot(mockup.placement, canvas.width, canvas.height, mockup.canvasWidth, mockup.canvasHeight);
    const scaleX = canvas.width / mockup.canvasWidth;
    const scaleY = canvas.height / mockup.canvasHeight;

    // 1. Check if user clicked on any of the 4 CORNER RESIZE HANDLES of the selected clipart
    const selectedClipart = placedCliparts.find((c) => c.id === selectedClipartId);
    if (selectedClipart && selectedClipart.visible !== false) {
      const hitCorner = hitTestClipartCorner(clickCanvasX, clickCanvasY, selectedClipart, slot, scaleX, scaleY);
      if (hitCorner) {
        // User clicked a corner handle -> Start RESIZE drag!
        const geom = getClipartGeometry(selectedClipart, slot, scaleX, scaleY);
        const cornerSign = {
          tl: { sx: -1, sy: -1 },
          tr: { sx: 1, sy: -1 },
          bl: { sx: -1, sy: 1 },
          br: { sx: 1, sy: 1 },
        }[hitCorner];

        const diag0 = Math.hypot(geom.baseDrawW / 2, geom.baseDrawH / 2) || 1;
        const angleRad = (-geom.rotation * Math.PI) / 180;

        setDragMode('resize');
        setResizeCorner(hitCorner);
        setResizeInfo({
          slotCenterX: geom.slotCenterX,
          slotCenterY: geom.slotCenterY,
          baseHalfW: geom.baseDrawW / 2,
          baseHalfH: geom.baseDrawH / 2,
          diag0,
          angleRad,
          sx: cornerSign.sx,
          sy: cornerSign.sy,
        });

        const cursor = getCornerCursor(hitCorner, geom.rotation);
        setCanvasCursor(cursor);

        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {}
        return;
      }
    }

    // 2. Check if user clicked on any clipart body (top-most layer to bottom-most)
    let hitClipart: PlacedClipart | null = null;
    if (placedCliparts && placedCliparts.length > 0) {
      for (let i = placedCliparts.length - 1; i >= 0; i--) {
        const clp = placedCliparts[i];
        if (clp.visible === false) continue;
        if (hitTestClipart(clickCanvasX, clickCanvasY, clp, slot, scaleX, scaleY)) {
          hitClipart = clp;
          break;
        }
      }
    }

    if (hitClipart) {
      // User clicked on a clipart -> select it and start MOVE drag!
      if (onSelectClipart) {
        onSelectClipart(hitClipart.id);
      }
      setDragMode('move');
      setDragStart({ x: e.clientX, y: e.clientY });
      setInitialOffsets({ x: hitClipart.transform.offsetX, y: hitClipart.transform.offsetY });
      setCanvasCursor('grabbing');
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
      return;
    }

    // 3. User clicked OUTSIDE any clipart
    // Requirement 2: "apabila user click luar clipart, bounding box hide"
    if (onSelectClipart) {
      onSelectClipart(null);
    }
    setDragMode('none');
    setCanvasCursor('default');
  };

  // Handle pointer movement for resizing, moving, or updating hover cursor
  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();

    if (dragMode === 'resize') {
      const currCanvasX = (e.clientX - rect.left) * (canvas.width / rect.width);
      const currCanvasY = (e.clientY - rect.top) * (canvas.height / rect.height);

      const dx = currCanvasX - resizeInfo.slotCenterX;
      const dy = currCanvasY - resizeInfo.slotCenterY;

      // Project onto unrotated coordinate frame
      const localX = dx * Math.cos(resizeInfo.angleRad) - dy * Math.sin(resizeInfo.angleRad);
      const localY = dx * Math.sin(resizeInfo.angleRad) + dy * Math.cos(resizeInfo.angleRad);

      const projected =
        (localX * resizeInfo.sx * resizeInfo.baseHalfW + localY * resizeInfo.sy * resizeInfo.baseHalfH) /
        resizeInfo.diag0;
      const rawScale = projected / resizeInfo.diag0;

      // Clamp scale between 0.08 (8%) and 4.0 (400%)
      const clampedScale = Math.max(0.08, Math.min(4.0, Math.round(rawScale * 100) / 100));

      onTransformChange({
        ...transform,
        scale: clampedScale,
        fitMode: 'custom',
      });
      return;
    }

    if (dragMode === 'move') {
      const factorX = canvas.width / rect.width;
      const factorY = canvas.height / rect.height;

      const deltaX = (e.clientX - dragStart.x) * factorX;
      const deltaY = (e.clientY - dragStart.y) * factorY;

      onTransformChange({
        ...transform,
        offsetX: Math.round(initialOffsets.x + deltaX),
        offsetY: Math.round(initialOffsets.y + deltaY),
      });
      return;
    }

    // Dynamic hover cursor when hovering (not dragging)
    const clickCanvasX = (e.clientX - rect.left) * (canvas.width / rect.width);
    const clickCanvasY = (e.clientY - rect.top) * (canvas.height / rect.height);
    const slot = getArtworkSlot(mockup.placement, canvas.width, canvas.height, mockup.canvasWidth, mockup.canvasHeight);
    const scaleX = canvas.width / mockup.canvasWidth;
    const scaleY = canvas.height / mockup.canvasHeight;

    const selectedClipart = placedCliparts.find((c) => c.id === selectedClipartId);
    if (selectedClipart && selectedClipart.visible !== false) {
      const hitCorner = hitTestClipartCorner(clickCanvasX, clickCanvasY, selectedClipart, slot, scaleX, scaleY);
      if (hitCorner) {
        const cursor = getCornerCursor(hitCorner, selectedClipart.transform.rotation || 0);
        setCanvasCursor(cursor);
        return;
      }
    }

    for (let i = placedCliparts.length - 1; i >= 0; i--) {
      const clp = placedCliparts[i];
      if (clp.visible === false) continue;
      if (hitTestClipart(clickCanvasX, clickCanvasY, clp, slot, scaleX, scaleY)) {
        setCanvasCursor('grab');
        return;
      }
    }

    setCanvasCursor('default');
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragMode !== 'none') {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
      setDragMode('none');
      setResizeCorner(null);
      setCanvasCursor('default');
    }
  };

  // Quick single JPG download
  const handleQuickDownload = async () => {
    if (!mockup) return;
    setIsDownloading(true);
    try {
      const blob = await exportCanvasToJpgBlob(
        {
          mockup,
          userImage: loadedImage,
          transform,
          placedCliparts,
          preset: activePreset,
          enablePhotorealisticOverlay,
          garmentColor,
          customBlendMode: blendMode,
          clipToSlot,
        },
        0.95
      );

      const cleanArtName = artwork ? artwork.name.replace(/\.[^/.]+$/, '') : 'product';
      const cleanMockupId = mockup.id;
      const fileName = `etsy_${cleanArtName}_${cleanMockupId}_${activePreset.width}x${activePreset.height}.jpg`;

      downloadJpgFile(blob, fileName);
    } catch (err) {
      console.error('Ralat muat turun JPG:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleSaveToBatch = async (mode: 'save_new' | 'update_active' = 'save_new') => {
    if (!artwork && (!placedCliparts || placedCliparts.length === 0)) return;
    setIsSavingBatch(true);
    try {
      const blob = await exportCanvasToJpgBlob(
        {
          mockup,
          userImage: loadedImage,
          transform,
          placedCliparts,
          preset: activePreset,
          garmentColor: isApparel ? garmentColor : undefined,
          clipToSlot,
        },
        0.95
      );

      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = reader.result as string;
        const isUpdating = mode === 'update_active' && !!activeBatchItemId;
        const targetId = isUpdating
          ? activeBatchItemId!
          : `batch_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

        const newBatchItem: SavedBatchMockupRecord = {
          id: targetId,
          mockupId: mockup.id,
          mockupTitle: mockup.title,
          categoryLabel: mockup.categoryLabel,
          dataUrl,
          width: activePreset.width,
          height: activePreset.height,
          ratio: activePreset.ratio,
          createdAt: isUpdating
            ? (savedBatchMockups.find((x) => x.id === targetId)?.createdAt || Date.now())
            : Date.now(),
          placedCliparts:
            placedCliparts && placedCliparts.length > 0
              ? JSON.parse(JSON.stringify(placedCliparts))
              : artwork
              ? [
                  {
                    id: `clipart_${Date.now()}`,
                    artworkId: artwork.id,
                    name: artwork.name,
                    dataUrl: artwork.dataUrl,
                    width: artwork.width,
                    height: artwork.height,
                    hasTransparency: artwork.hasTransparency,
                    transform: { ...transform },
                    visible: true,
                  },
                ]
              : [],
          transform: { ...transform },
          presetRatio: activePreset.ratio,
          garmentColor: isApparel ? garmentColor : undefined,
          clipToSlot,
        };

        if (onSaveBatchMockup) {
          await onSaveBatchMockup(newBatchItem);
        }
        setSaveToast(
          isUpdating
            ? `Mockup #${activeBatchIndex + 1} "${mockup.title}" berjaya dikemas kini!`
            : `Mockup "${mockup.title}" berjaya disimpan! (${(savedBatchMockups?.length || 0) + 1} tersimpan)`
        );
        setTimeout(() => setSaveToast(null), 3500);
      };
      reader.readAsDataURL(blob);
    } catch (err: any) {
      console.error('Ralat menyimpan batch:', err);
      alert('Ralat menyimpan mockup: ' + (err?.message || 'Sila cuba lagi'));
    } finally {
      setIsSavingBatch(false);
    }
  };

  const handleDownloadSavedSingle = (item: SavedBatchMockupRecord) => {
    const cleanTitle = (item.mockupTitle || 'mockup')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_');
    const filename = `etsy_${cleanTitle}_${item.width}x${item.height}.jpg`;
    const a = document.createElement('a');
    a.href = item.dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadZip = async () => {
    if (!onDownloadBatchZip || savedBatchMockups.length === 0) return;
    setIsZipping(true);
    try {
      await onDownloadBatchZip();
    } catch (err: any) {
      console.error('Ralat muat turun ZIP:', err);
      alert('Ralat muat turun ZIP: ' + (err?.message || 'Sila cuba lagi'));
    } finally {
      setIsZipping(false);
    }
  };

  const isApparel = (mockup.category === 'apparel' || mockup.id.includes('tshirt')) && !mockup.isRealPhoto;

  return (
    <div className="bg-white rounded-xl border border-stone-200 overflow-hidden shadow-xs flex flex-col">
      {/* Top Toolbar */}
      <div className="p-3 sm:px-4 border-b border-stone-100 flex flex-wrap items-center justify-between gap-2 bg-stone-50/50">
        {/* Etsy Dimension Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-stone-700 whitespace-nowrap">
            Format Etsy:
          </span>
          <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-stone-200 shadow-2xs">
            {ETSY_PRESETS.map((preset) => {
              const isSelected = activePreset.id === preset.id;
              return (
                <button
                  key={preset.id}
                  onClick={() => onSelectPreset(preset)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-stone-900 text-white shadow-xs'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                  }`}
                  title={`${preset.name}: ${preset.width}x${preset.height}px - ${preset.description}`}
                >
                  <span>{preset.ratio}</span>
                  {preset.isDefault && (
                    <span className="ml-1 text-[10px] text-orange-400 font-bold">&bull;</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* View Controls & Action */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Free Placement / Clip Area Toggle */}
          <button
            onClick={() => setClipToSlot(!clipToSlot)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
              !clipToSlot
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-2xs'
                : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-100'
            }`}
            title={
              !clipToSlot
                ? 'Ruang Bebas Penuh: Imej bebas diletakkan di mana-mana bahagian tanpa terpotong (Klik untuk hadkan sempadan)'
                : 'Klip Sempadan Aktif: Imej dihadkan mengikut kotak produk (Klik untuk bebaskan ruang)'
            }
          >
            {!clipToSlot ? (
              <>
                <Maximize className="w-3.5 h-3.5 text-emerald-600" />
                <span className="font-semibold text-emerald-800">Ruang Bebas (Aktif)</span>
              </>
            ) : (
              <>
                <Minimize className="w-3.5 h-3.5 text-stone-500" />
                <span>Klip Sempadan</span>
              </>
            )}
          </button>

          {/* Original Solid Clipart vs Realistic Blend Toggle */}
          <button
            onClick={() => {
              const isCurrentlyOriginal =
                (transform.blendMode === 'source-over' || blendMode === 'source-over') &&
                (transform.opacity ?? 95) >= 99;
              const nextBlend = isCurrentlyOriginal ? 'multiply' : 'source-over';
              const nextOpacity = isCurrentlyOriginal ? 95 : 100;
              setBlendMode(nextBlend);
              onTransformChange({
                ...transform,
                blendMode: nextBlend,
                opacity: nextOpacity,
                ...(nextBlend === 'source-over' ? { brightness: 100, contrast: 100 } : {}),
              });
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
              (transform.blendMode === 'source-over' || blendMode === 'source-over') && (transform.opacity ?? 95) >= 99
                ? 'bg-amber-50 border-amber-300 text-amber-900 shadow-2xs font-semibold'
                : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-100'
            }`}
            title={
              (transform.blendMode === 'source-over' || blendMode === 'source-over') && (transform.opacity ?? 95) >= 99
                ? 'Mod Clipart Asal Aktif (100% Padu / Opaque tanpa kesan telus). Klik untuk tukar ke Mod Serapan Realistik (Multiply).'
                : 'Mod Serapan Realistik Aktif. Klik untuk jadikan Clipart Asal 100% Padu & Opaque (tiada kesan telus).'
            }
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>
              {(transform.blendMode === 'source-over' || blendMode === 'source-over') && (transform.opacity ?? 95) >= 99
                ? '✨ Clipart Asal (Padu)'
                : '🎨 Serapan (Blend)'}
            </span>
          </button>

          {/* Quick SVG Color Picker Toggle (shown only when active clipart is SVG) */}
          {isCurrentSvg && (
            <div className="flex items-center rounded-lg border border-indigo-200 bg-indigo-50/70 shadow-2xs overflow-hidden">
              <label
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-indigo-900 hover:bg-indigo-100/70 transition-colors cursor-pointer"
                title="Tukar warna fail SVG secara terus"
              >
                <Palette className="w-3.5 h-3.5 text-indigo-600" />
                <span>Warna SVG</span>
                <span
                  className="w-4 h-4 rounded-full border border-stone-300 shadow-2xs inline-block shrink-0"
                  style={{
                    background: transform.svgColor
                      ? transform.svgColor
                      : 'conic-gradient(#ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ef4444)',
                  }}
                />
                <input
                  type="color"
                  value={transform.svgColor || '#1E3A8A'}
                  onChange={(e) =>
                    onTransformChange({
                      ...transform,
                      svgColor: e.target.value.toUpperCase(),
                    })
                  }
                  className="sr-only"
                />
              </label>
              {transform.svgColor && (
                <button
                  type="button"
                  onClick={() =>
                    onTransformChange({
                      ...transform,
                      svgColor: undefined,
                    })
                  }
                  className="px-1.5 py-1 text-indigo-600 hover:text-indigo-950 hover:bg-indigo-200/70 border-l border-indigo-200 transition-colors cursor-pointer"
                  title="Kembalikan kepada warna asal SVG"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          {/* Quick Horizontal Flip Toggle */}
          <button
            onClick={() => {
              onTransformChange({
                ...transform,
                flipHorizontal: !transform.flipHorizontal,
              });
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
              transform.flipHorizontal
                ? 'bg-orange-600 border-orange-600 text-white shadow-2xs font-semibold'
                : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-100 hover:text-stone-900'
            }`}
            title={
              transform.flipHorizontal
                ? 'Imej sedang diflip secara mendatar (Kanan ke Kiri). Klik untuk kembali ke asal.'
                : 'Flip Imej Mendatar (Pantul Kiri ↔ Kanan)'
            }
          >
            <FlipHorizontal className="w-3.5 h-3.5" />
            <span>{transform.flipHorizontal ? 'Flipped ⇄' : 'Flip Kiri/Kanan'}</span>
          </button>

          {/* Etsy Safe Zone Toggle */}
          <button
            onClick={() => setShowSafeZone(!showSafeZone)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              showSafeZone
                ? 'bg-orange-50 border-orange-200 text-orange-700'
                : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-100'
            }`}
            title="Panduan Nisbah 1:1 Etsy Search Feed Mobile"
          >
            {showSafeZone ? (
              <EyeOff className="w-3.5 h-3.5 text-orange-600" />
            ) : (
              <Eye className="w-3.5 h-3.5 text-stone-500" />
            )}
            <span className="hidden sm:inline">Zon Selamat</span>
          </button>

          {/* Save / Update Mockup to Batch Button */}
          {activeBatchItemId ? (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => handleSaveToBatch('update_active')}
                disabled={(!artwork && (!placedCliparts || placedCliparts.length === 0)) || isSavingBatch}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-600 hover:bg-orange-700 disabled:bg-stone-200 disabled:text-stone-400 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
                title="Kemas kini rekaan mockup terpilih ini dengan perubahan terbaru"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSavingBatch ? 'animate-spin' : ''}`} />
                <span>{isSavingBatch ? 'Mengemas kini...' : `🔄 Kemas Kini #${activeBatchIndex + 1}`}</span>
              </button>
              <button
                onClick={() => handleSaveToBatch('save_new')}
                disabled={(!artwork && (!placedCliparts || placedCliparts.length === 0)) || isSavingBatch}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-stone-200 disabled:text-stone-400 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
                title="Simpan sebagai mockup baharu ke dalam koleksi siap"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">➕ Baharu</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => handleSaveToBatch('save_new')}
              disabled={(!artwork && (!placedCliparts || placedCliparts.length === 0)) || isSavingBatch}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-stone-200 disabled:text-stone-400 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
              title="Simpan mockup yang sudah siap ini ke dalam senarai siap untuk dimuat turun sekali gus kemudian"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>{isSavingBatch ? 'Menyimpan...' : '💾 Simpan Mockup Ini'}</span>
              {savedBatchMockups.length > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 bg-emerald-900/60 text-white rounded-full text-[10px] font-mono">
                  {savedBatchMockups.length}
                </span>
              )}
            </button>
          )}

          {/* Quick Download JPG Button (Langkah 4) */}
          <button
            onClick={handleQuickDownload}
            disabled={(!artwork && (!placedCliparts || placedCliparts.length === 0)) || isDownloading}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-600 hover:bg-orange-700 disabled:bg-stone-200 disabled:text-stone-400 text-white rounded-lg text-xs font-bold shadow-xs transition-colors cursor-pointer"
            title="Muat turun hasil gabungan mockup & clipart dalam format JPG 2000px+ Etsy"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isDownloading ? 'Menjana...' : 'Langkah 4: Muat Turun JPG'}</span>
          </button>
        </div>
      </div>

      {/* Multi-Clipart Quick Selector Bar on Canvas */}
      {placedCliparts.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto py-1.5 px-3 bg-amber-50/70 border-b border-amber-200/60 scrollbar-thin">
          <span className="text-[11px] font-bold text-amber-950 uppercase shrink-0 flex items-center gap-1">
            <Layers className="w-3 h-3 text-orange-600" />
            Pilih Clipart:
          </span>
          <div className="flex items-center gap-1.5">
            {placedCliparts.map((c, i) => {
              const isSel = c.id === selectedClipartId;
              return (
                <button
                  key={c.id}
                  onClick={() => onSelectClipart && onSelectClipart(c.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs transition-all cursor-pointer shrink-0 ${
                    isSel
                      ? 'bg-orange-600 text-white font-bold shadow-xs ring-1 ring-orange-400'
                      : 'bg-white text-stone-700 hover:bg-stone-100 border border-stone-200'
                  }`}
                >
                  <img src={c.dataUrl} alt="" className="w-3.5 h-3.5 object-contain rounded-xs bg-white" />
                  <span className="truncate max-w-[120px]">#{i + 1} {c.name}</span>
                </button>
              );
            })}
          </div>
          <span className="text-[10px] text-amber-800 ml-auto hidden md:inline shrink-0">
            Tip: Klik atau seret mana-mana clipart atas canvas
          </span>
        </div>
      )}

      {/* Status / Clipart Interactive Help Bar */}
      <div
        className={`px-4 py-2 border-b flex items-center justify-between text-xs transition-colors ${
          selectedClipartId && placedCliparts.find((c) => c.id === selectedClipartId)
            ? 'bg-orange-50/90 border-orange-200 text-orange-950'
            : 'bg-stone-50 border-stone-200/80 text-stone-700'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {selectedClipartId && placedCliparts.find((c) => c.id === selectedClipartId) ? (
            <>
              <span className="w-2 h-2 rounded-full bg-orange-600 animate-pulse shrink-0" />
              <span className="truncate">
                <strong>Clipart Dipilih ({placedCliparts.find((c) => c.id === selectedClipartId)?.name}):</strong>{' '}
                Tarik 4 bucu kotak untuk ubah saiz &bull; Tekan{' '}
                <kbd className="px-1.5 py-0.5 bg-white border border-orange-300 rounded text-[10px] font-mono font-bold text-orange-800 shadow-2xs">
                  Delete
                </kbd>{' '}
                untuk padam &bull; Klik luar untuk tutup kotak.
              </span>
            </>
          ) : (
            <>
              <Move className="w-3.5 h-3.5 text-stone-500 shrink-0" />
              <span className="truncate">
                <strong>Pratonton Bersih:</strong> Bounding box disembunyikan. Klik mana-mana clipart atas gambar untuk memilih atau melaras saiz semula.
              </span>
            </>
          )}
        </div>

        {selectedClipartId && onRemoveClipart && (
          <button
            onClick={() => onRemoveClipart(selectedClipartId)}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-red-100 hover:bg-red-200 text-red-700 font-semibold text-[11px] transition-colors cursor-pointer shrink-0 ml-2 shadow-2xs"
            title="Padam clipart yang dipilih (atau tekan papan kekunci Delete)"
          >
            <Trash2 className="w-3 h-3" />
            <span>Padam Clipart</span>
          </button>
        )}
      </div>

      {/* Garment Color Selector Toolbar (When viewing procedural T-Shirt) */}
      {isApparel && (
        <div className="px-4 py-2 bg-stone-50/90 border-b border-stone-100 flex items-center justify-between text-xs">
          <span className="font-medium text-stone-700">Warna Baju (Garment Color):</span>
          <div className="flex items-center gap-1.5">
            {[
              { id: 'white', label: 'Putih Bersih', bg: '#faf7f2', border: '#e2ded5' },
              { id: 'cream', label: 'Krim Organik', bg: '#f4ede1', border: '#ddd1be' },
              { id: 'heather_grey', label: 'Kelabu Melange', bg: '#cbd5e1', border: '#94a3b8' },
              { id: 'black', label: 'Hitam Arang', bg: '#262626', border: '#171717' },
            ].map((col) => (
              <button
                key={col.id}
                onClick={() => setGarmentColor(col.id as any)}
                className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium border transition-all cursor-pointer ${
                  garmentColor === col.id
                    ? 'border-orange-500 bg-white shadow-2xs font-semibold text-stone-900 ring-1 ring-orange-500/20'
                    : 'border-stone-200 bg-stone-50 text-stone-600 hover:bg-white'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border shadow-2xs"
                  style={{ backgroundColor: col.bg, borderColor: col.border }}
                />
                <span>{col.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Canvas Viewport */}
      <div className="relative p-3 sm:p-6 bg-stone-100/70 flex items-center justify-center min-h-[380px] sm:min-h-[500px] overflow-hidden select-none">
        <div className="relative max-w-full max-h-full flex items-center justify-center shadow-lg rounded-lg overflow-hidden bg-white">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="max-w-full max-h-[68vh] object-contain block touch-none"
            style={{
              aspectRatio: `${activePreset.width} / ${activePreset.height}`,
              cursor: canvasCursor,
            }}
          />

          {/* Quick watermark / resolution label */}
          <div className="absolute bottom-2 right-2 px-2 py-1 bg-black/60 backdrop-blur-xs text-white text-[10px] font-mono rounded pointer-events-none opacity-75">
            {activePreset.width} &times; {activePreset.height} px ({activePreset.ratio})
            {activeBatchItemId && ` • Mockup #${activeBatchIndex + 1}`}
          </div>
        </div>
      </div>

      {/* SECTION: KOLEKSI MOCKUP SIAP (TERSUSUN DI BAWAH IMEJ UTAMA) */}
      <div className="border-t border-stone-200 bg-white p-3 sm:p-4 space-y-3">
        {/* Header bar: Clean responsive hierarchy */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Left: Title, Counter & Subtitle */}
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/60 flex items-center justify-center shrink-0 mt-0.5">
              <PackageCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-xs sm:text-sm font-bold text-stone-900">
                  Koleksi Mockup Siap
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-stone-100 text-stone-700 border border-stone-200">
                  {savedBatchMockups.length} item
                </span>
                {savedBatchMockups.length > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Sedia Untuk ZIP
                  </span>
                )}
              </div>
              <p className="text-[11px] text-stone-500 mt-0.5">
                Klik mana-mana thumbnail di bawah untuk lihat saiz besar di kanvas &amp; ubah suai.
              </p>
            </div>
          </div>

          {/* Right: Primary Batch Actions */}
          <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
            {/* If no item is selected, button to save current canvas */}
            {!activeBatchItemId && (
              <button
                type="button"
                onClick={() => handleSaveToBatch('save_new')}
                disabled={(!artwork && (!placedCliparts || placedCliparts.length === 0)) || isSavingBatch}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-stone-200 disabled:text-stone-400 text-white rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer"
                title="Simpan rekaan mockup semasa ke dalam koleksi siap ini"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>{isSavingBatch ? 'Menyimpan...' : '💾 Simpan Mockup Ini'}</span>
              </button>
            )}

            {/* Muat Turun Semua (.ZIP) */}
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={savedBatchMockups.length === 0 || isZipping}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-stone-900 hover:bg-stone-800 disabled:bg-stone-200 disabled:text-stone-400 text-white rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer"
              title="Muat turun semua mockup yang telah disimpan dalam fail arkib .ZIP"
            >
              <Archive className={`w-3.5 h-3.5 ${isZipping ? 'animate-spin' : ''}`} />
              <span>{isZipping ? 'Memampatkan...' : `Muat Turun ZIP (${savedBatchMockups.length})`}</span>
            </button>

            {/* Shortcut to Create Video Page */}
            {onOpenVideoCreator && (
              <button
                type="button"
                onClick={onOpenVideoCreator}
                disabled={savedBatchMockups.length === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-600 hover:bg-orange-700 disabled:bg-stone-200 disabled:text-stone-400 text-white rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer"
                title="Terus bina video slideshow MP4 Etsy daripada semua mockup dalam koleksi ini"
              >
                <Film className="w-3.5 h-3.5" />
                <span>Buat Video</span>
              </button>
            )}

            {/* Clear All */}
            {savedBatchMockups.length > 0 && onClearBatchMockups && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Kosongkan semua mockup dari senarai siap ini?')) {
                    onClearBatchMockups();
                  }
                }}
                className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                title="Kosongkan senarai koleksi"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Dedicated Contextual Editing Bar when a thumbnail is selected */}
        {activeBatchItemId && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 bg-gradient-to-r from-orange-50 via-amber-50/70 to-orange-50 border border-orange-200 rounded-xl text-xs animate-in fade-in duration-200">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-pulse shrink-0" />
              <span className="text-orange-950 font-medium truncate">
                <strong className="text-orange-900">Mockup #{activeBatchIndex + 1} ({activeBatchItem?.mockupTitle || 'Koleksi'})</strong> dipaparkan di kanvas
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleSaveToBatch('update_active')}
                disabled={isSavingBatch}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-lg text-xs shadow-2xs transition-colors cursor-pointer"
                title="Kemas kini rekaan mockup ini dengan perubahan terbaru"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSavingBatch ? 'animate-spin' : ''}`} />
                <span>{isSavingBatch ? 'Mengemas kini...' : `Kemas Kini #${activeBatchIndex + 1}`}</span>
              </button>

              <button
                type="button"
                onClick={() => handleSaveToBatch('save_new')}
                disabled={isSavingBatch}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-stone-50 text-stone-700 border border-stone-300 font-bold rounded-lg text-xs shadow-2xs transition-colors cursor-pointer"
                title="Simpan sebagai mockup baharu tanpa mengubah mockup ini"
              >
                <BookmarkPlus className="w-3.5 h-3.5 text-stone-500" />
                <span>Simpan Baharu</span>
              </button>

              {onClearActiveBatchSelection && (
                <button
                  type="button"
                  onClick={onClearActiveBatchSelection}
                  className="px-2 py-1 text-stone-500 hover:text-stone-900 text-[11px] font-semibold hover:bg-orange-100/60 rounded-md cursor-pointer transition-colors"
                  title="Tutup pilihan dan kembali ke mod biasa"
                >
                  ✕ Batal
                </button>
              )}
            </div>
          </div>
        )}

        {/* Save Toast Notification */}
        {saveToast && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded-lg text-xs font-semibold text-emerald-950 flex items-center justify-between animate-in fade-in duration-200">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{saveToast}</span>
            </span>
            <button
              type="button"
              onClick={() => setSaveToast(null)}
              className="text-emerald-700 hover:text-emerald-950 text-xs px-1 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* Horizontal Thumbnails Row */}
        {savedBatchMockups.length === 0 ? (
          <div className="p-4 bg-stone-50 rounded-xl border border-dashed border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-stone-500">
            <div className="flex items-center gap-2.5 text-xs text-stone-600">
              <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
              <span>
                <strong>Aliran Kerja Lebih Pantas:</strong> Susun rekaan mockup anda, klik butang <strong>&ldquo;💾 Simpan Mockup Ini&rdquo;</strong>. Ulangi untuk cawan, tote bag, t-shirt dll. Akhir sekali tekan <strong>&ldquo;Muat Turun Semua (.ZIP)&rdquo;</strong>!
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleSaveToBatch('save_new')}
              disabled={(!artwork && (!placedCliparts || placedCliparts.length === 0)) || isSavingBatch}
              className="px-3 py-1.5 bg-white hover:bg-stone-100 border border-stone-300 text-stone-700 text-xs font-semibold rounded-lg shrink-0 cursor-pointer disabled:opacity-40"
            >
              Simpan Mockup Semasa Sekarang
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3 overflow-x-auto py-1 scrollbar-thin">
            {savedBatchMockups.map((item, index) => {
              const isActive = item.id === activeBatchItemId;
              return (
                <div
                  key={item.id}
                  onClick={() => onSelectBatchMockup && onSelectBatchMockup(item)}
                  className={`group relative shrink-0 w-28 sm:w-36 bg-stone-50 rounded-xl border transition-all cursor-pointer select-none ${
                    isActive
                      ? 'border-orange-500 ring-2 ring-orange-500 shadow-md bg-orange-50/20'
                      : 'border-stone-200 hover:border-orange-300 hover:shadow-md'
                  }`}
                  title="Klik untuk papar dan ubah suai mockup ini di kanvas utama"
                >
                  {/* Index badge */}
                  <div
                    className={`absolute top-1.5 left-1.5 z-10 px-1.5 py-0.2 backdrop-blur-xs text-[9px] font-mono font-bold rounded ${
                      isActive ? 'bg-orange-600 text-white' : 'bg-stone-900/80 text-white'
                    }`}
                  >
                    #{index + 1}
                  </div>

                  {/* Active indicator badge */}
                  {isActive && (
                    <div className="absolute top-1.5 right-1.5 z-10 px-1.5 py-0.2 bg-orange-600 text-white text-[8px] font-bold uppercase rounded shadow-xs tracking-wider animate-pulse">
                      Aktif
                    </div>
                  )}

                  {/* Delete button (only show on hover when not active or next to badge) */}
                  {onDeleteBatchMockup && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteBatchMockup(item.id);
                      }}
                      className="absolute top-1.5 right-1.5 z-20 p-1 bg-white/95 hover:bg-rose-600 hover:text-white text-stone-600 rounded-md shadow-2xs opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      title="Buang dari senarai siap"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}

                  {/* Thumbnail Image */}
                  <div className="aspect-4/3 w-full bg-stone-200 overflow-hidden relative">
                    <img
                      src={item.dataUrl}
                      alt={item.mockupTitle}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {isActive && (
                      <div className="absolute inset-0 bg-orange-500/10 pointer-events-none" />
                    )}
                  </div>

                  {/* Meta details */}
                  <div
                    className={`p-2 border-t transition-colors ${
                      isActive ? 'bg-orange-50/40 border-orange-200' : 'bg-white border-stone-100'
                    }`}
                  >
                    <div
                      className={`text-[11px] truncate ${
                        isActive ? 'text-orange-950 font-bold' : 'text-stone-900 font-semibold'
                      }`}
                      title={item.mockupTitle}
                    >
                      {item.mockupTitle}
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-stone-400 mt-1">
                      <span>{item.ratio} &bull; {item.width}px</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownloadSavedSingle(item);
                        }}
                        className="text-orange-600 hover:text-orange-700 font-bold p-0.5 hover:bg-orange-50 rounded cursor-pointer"
                        title="Muat turun imej tunggal ini (.JPG)"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
