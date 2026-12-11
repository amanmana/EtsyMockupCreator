import React, { useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCw,
  RotateCcw,
  Maximize2,
  Minimize2,
  RefreshCw,
  Sliders,
  Move,
  ShieldCheck,
  Compass,
  Sun,
  SunMedium,
  Moon,
  Contrast,
  Droplet,
  Layers,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Copy,
  Check,
  Sparkles,
  ChevronDown,
  ChevronUp,
  FlipHorizontal,
  Palette,
} from 'lucide-react';
import { ArtworkTransform, PlacedClipart, UserArtwork } from '../types/mockup';
import { isSvgArtwork } from '../utils/imageAnalyzer';

const SVG_COLOR_PRESETS = [
  { name: 'Hitam', hex: '#111827' },
  { name: 'Putih', hex: '#FFFFFF' },
  { name: 'Biru Navy', hex: '#1E3A8A' },
  { name: 'Burgundy', hex: '#991B1B' },
  { name: 'Merah', hex: '#DC2626' },
  { name: 'Hijau Hutan', hex: '#14532D' },
  { name: 'Hijau Sage', hex: '#6B8E78' },
  { name: 'Emas', hex: '#B45309' },
  { name: 'Terracotta', hex: '#C2410C' },
  { name: 'Merah Jambu', hex: '#DB2777' },
  { name: 'Ungu Plum', hex: '#6B21A8' },
  { name: 'Coklat', hex: '#451A03' },
];

interface TransformControlsProps {
  transform: ArtworkTransform;
  onChange: (updated: ArtworkTransform) => void;
  disabled?: boolean;
  activeArtwork?: UserArtwork | null;
  placedCliparts?: PlacedClipart[];
  selectedClipartId?: string | null;
  onSelectClipart?: (id: string | null) => void;
  onDuplicateClipart?: (id: string) => void;
  onRemoveClipart?: (id: string) => void;
  onReorderCliparts?: (fromIndex: number, toIndex: number) => void;
  onToggleClipartVisibility?: (id: string) => void;
  onOpenClipartPicker?: () => void;
  onToggleClipartFlip?: (id: string) => void;
}

export const TransformControls: React.FC<TransformControlsProps> = ({
  transform,
  onChange,
  disabled = false,
  activeArtwork = null,
  placedCliparts = [],
  selectedClipartId = null,
  onSelectClipart,
  onDuplicateClipart,
  onRemoveClipart,
  onReorderCliparts,
  onToggleClipartVisibility,
  onOpenClipartPicker,
  onToggleClipartFlip,
}) => {
  // Settings is MINIMIZED by default for a clean, simple UI
  const [isSettingsExpanded, setIsSettingsExpanded] = useState<boolean>(false);

  const selectedClipart = placedCliparts.find((c) => c.id === selectedClipartId) || null;
  const targetLayerForSvg = selectedClipart || placedCliparts[0] || null;
  const isCurrentSvg = isSvgArtwork(
    targetLayerForSvg?.dataUrl || activeArtwork?.dataUrl,
    targetLayerForSvg?.name || activeArtwork?.name
  );
  const [hexInput, setHexInput] = useState<string>(transform.svgColor || '');

  React.useEffect(() => {
    setHexInput(transform.svgColor || '');
  }, [transform.svgColor]);

  const handleSvgColorChange = (newColor: string | undefined) => {
    onChange({
      ...transform,
      svgColor: newColor,
    });
  };

  const handleHexInputChange = (val: string) => {
    setHexInput(val);
    const cleaned = val.trim();
    if (/^#[0-9A-Fa-f]{6}$/.test(cleaned)) {
      handleSvgColorChange(cleaned.toUpperCase());
    } else if (/^[0-9A-Fa-f]{6}$/.test(cleaned)) {
      handleSvgColorChange(`#${cleaned.toUpperCase()}`);
    }
  };

  const handleScaleChange = (newScale: number) => {
    onChange({
      ...transform,
      scale: Math.max(0.05, Math.min(3.5, parseFloat(newScale.toFixed(2)))),
      fitMode: 'custom',
    });
  };

  const handleRotateChange = (newAngle: number) => {
    let angle = Math.round(newAngle);
    if (angle > 180) angle -= 360;
    if (angle < -180) angle += 360;
    onChange({
      ...transform,
      rotation: angle,
    });
  };

  const handleStepRotate = (delta: number) => {
    let newAngle = transform.rotation + delta;
    if (newAngle > 180) newAngle -= 360;
    if (newAngle < -180) newAngle += 360;
    onChange({
      ...transform,
      rotation: newAngle,
    });
  };

  const handleSetFitMode = (mode: 'fit' | 'fill' | 'original') => {
    onChange({
      ...transform,
      fitMode: mode,
      scale: 1.0,
      offsetX: 0,
      offsetY: 0,
    });
  };

  const handleReset = () => {
    onChange({
      scale: 1.0,
      rotation: 0,
      offsetX: 0,
      offsetY: 0,
      fitMode: 'fit',
      flipHorizontal: false,
      brightness: 100,
      contrast: 100,
      opacity: 100,
      blendMode: 'source-over',
      svgColor: undefined,
    });
  };

  // Direct 1-click action: Set clipart strictly to 100% original solid image (zero translucency)
  const handleSetToOriginal = () => {
    onChange({
      ...transform,
      blendMode: 'source-over',
      opacity: 100,
      brightness: 100,
      contrast: 100,
    });
  };

  // Switch to realistic fabric/wood absorption blend (multiply)
  const handleSetToRealistic = () => {
    onChange({
      ...transform,
      blendMode: 'multiply',
      opacity: 95,
    });
  };

  const isOriginalMode =
    transform.blendMode === 'source-over' && (transform.opacity ?? 95) >= 98;

  const handleCenter = () => {
    onChange({
      ...transform,
      offsetX: 0,
      offsetY: 0,
    });
  };

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs space-y-4">
      {/* Box Header with Langkah 3 */}
      <div className="flex items-center justify-between pb-2.5 border-b border-stone-200">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-2 py-0.5 rounded-md bg-stone-900 text-white text-[10px] font-bold tracking-wide uppercase">
            Langkah 3
          </span>
          <div className="flex items-center gap-1.5">
            <Sliders className="w-4 h-4 text-orange-600" />
            <h3 className="text-sm font-semibold text-stone-900">
              Laras &amp; Tetapan Clipart
            </h3>
          </div>
        </div>
        {placedCliparts.length > 0 && onOpenClipartPicker && (
          <button
            onClick={onOpenClipartPicker}
            className="flex items-center gap-1 text-[11px] font-semibold text-orange-600 hover:text-orange-700 bg-orange-50 hover:bg-orange-100 px-2 py-1 rounded-md transition-colors cursor-pointer"
            title="Tambah clipart lain ke atas mockup ini"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Clipart</span>
          </button>
        )}
      </div>

      {/* MULTI-CLIPART LAYERS MANAGEMENT SECTION */}
      {placedCliparts.length > 0 && (
        <div className="pb-3 border-b border-stone-100">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-stone-700" />
              <h4 className="text-xs font-bold text-stone-800 uppercase tracking-wider">
                Lapisan Clipart ({placedCliparts.length})
              </h4>
            </div>
          </div>

          <p className="text-[11px] text-stone-500 mb-2.5">
            Klik mana-mana clipart di bawah (atau atas canvas) untuk melaras saiz, putaran & kedudukan bagi clipart tersebut:
          </p>

          {/* List of layers */}
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1 scrollbar-thin">
            {placedCliparts.map((clipart, idx) => {
              const isSelected = clipart.id === selectedClipartId;
              const isVisible = clipart.visible !== false;

              return (
                <div
                  key={clipart.id}
                  onClick={() => onSelectClipart && onSelectClipart(clipart.id)}
                  className={`flex items-center justify-between p-2 rounded-lg border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-orange-50/70 border-orange-400 ring-2 ring-orange-500/20 shadow-xs'
                      : 'bg-stone-50/70 hover:bg-stone-100/70 border-stone-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {/* Thumbnail */}
                    <div className="relative w-9 h-9 rounded bg-white border border-stone-200 p-0.5 shrink-0 flex items-center justify-center overflow-hidden">
                      <img
                        src={clipart.dataUrl}
                        alt={clipart.name}
                        className="w-full h-full object-contain"
                      />
                      {isSelected && (
                        <div className="absolute top-0 right-0 bg-orange-600 text-white rounded-bl p-0.5">
                          <Check className="w-2.5 h-2.5" />
                        </div>
                      )}
                    </div>

                    {/* Name & status */}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold text-stone-800 truncate">
                          #{idx + 1} {clipart.name}
                        </span>
                        {isSelected && (
                          <span className="text-[9px] font-bold text-orange-700 bg-orange-100 px-1.5 py-0.5 rounded shrink-0">
                            Aktif
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-stone-500 truncate flex items-center gap-1.5">
                        <span>
                          Skala {Math.round(clipart.transform.scale * 100)}% &bull; {clipart.transform.rotation}°
                        </span>
                        {isSvgArtwork(clipart.dataUrl, clipart.name) && (
                          <span className="inline-flex items-center gap-1 px-1 py-0.2 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9px] font-bold">
                            SVG
                            {clipart.transform.svgColor && (
                              <span
                                className="w-2 h-2 rounded-full border border-stone-300 inline-block"
                                style={{ backgroundColor: clipart.transform.svgColor }}
                              />
                            )}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Actions for this layer */}
                  <div
                    className="flex items-center gap-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Visibility */}
                    {onToggleClipartVisibility && (
                      <button
                        onClick={() => onToggleClipartVisibility(clipart.id)}
                        className={`p-1 rounded transition-colors cursor-pointer ${
                          isVisible
                            ? 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/60'
                            : 'text-stone-400 hover:text-stone-600 bg-stone-200/80'
                        }`}
                        title={isVisible ? 'Sembunyi clipart' : 'Papar clipart'}
                      >
                        {isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                    )}

                    {/* Reorder Up */}
                    {onReorderCliparts && (
                      <button
                        onClick={() => onReorderCliparts(idx, idx - 1)}
                        disabled={idx === 0}
                        className="p-1 rounded text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 transition-colors cursor-pointer disabled:opacity-20"
                        title="Bawa ke belakang"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Reorder Down */}
                    {onReorderCliparts && (
                      <button
                        onClick={() => onReorderCliparts(idx, idx + 1)}
                        disabled={idx === placedCliparts.length - 1}
                        className="p-1 rounded text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 transition-colors cursor-pointer disabled:opacity-20"
                        title="Bawa ke hadapan"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Flip Horizontal */}
                    <button
                      onClick={() => {
                        if (onToggleClipartFlip) {
                          onToggleClipartFlip(clipart.id);
                        } else {
                          onChange({
                            ...clipart.transform,
                            flipHorizontal: !clipart.transform.flipHorizontal,
                          });
                        }
                      }}
                      className={`p-1 rounded transition-colors cursor-pointer ${
                        clipart.transform.flipHorizontal
                          ? 'bg-orange-100 text-orange-700 ring-1 ring-orange-300'
                          : 'text-stone-500 hover:text-stone-900 hover:bg-stone-200/60'
                      }`}
                      title={
                        clipart.transform.flipHorizontal
                          ? 'Flip Mendatar Aktif (Terbalik ⇄) - Klik untuk kembali ke asal'
                          : 'Flip Mendatar (Pantul Kiri ↔ Kanan)'
                      }
                    >
                      <FlipHorizontal className="w-3.5 h-3.5" />
                    </button>

                    {/* Duplicate */}
                    {onDuplicateClipart && (
                      <button
                        onClick={() => onDuplicateClipart(clipart.id)}
                        className="p-1 rounded text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 transition-colors cursor-pointer"
                        title="Salin clipart ini"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {/* Remove layer */}
                    {onRemoveClipart && (
                      <button
                        onClick={() => onRemoveClipart(clipart.id)}
                        className="p-1 rounded text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        title="Padam clipart ini (atau tekan kekunci Delete pada papan kekunci)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SVG COLOR CHANGER PANEL (Auto-shown when active artwork/clipart is an SVG) */}
      {isCurrentSvg && (
        <div className="p-3.5 bg-gradient-to-br from-indigo-50/70 via-white to-orange-50/50 rounded-xl border border-indigo-200/80 shadow-2xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                <Palette className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h4 className="text-xs font-bold text-stone-900">Tukar Warna SVG</h4>
                  <span className="px-1.5 py-0.2 rounded bg-indigo-600 text-white text-[9px] font-bold uppercase">
                    SVG
                  </span>
                </div>
                <p className="text-[10px] text-stone-500 truncate">
                  {transform.svgColor ? `Warna aktif: ${transform.svgColor}` : 'Menggunakan warna asal fail SVG'}
                </p>
              </div>
            </div>

            {transform.svgColor && (
              <button
                type="button"
                onClick={() => handleSvgColorChange(undefined)}
                disabled={disabled}
                className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-white hover:bg-stone-100 text-stone-700 border border-stone-200 transition-colors cursor-pointer shrink-0"
                title="Kembalikan kepada warna asal fail SVG"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Warna Asal</span>
              </button>
            )}
          </div>

          {/* Preset Color Swatches */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Original Color Swatch */}
            <button
              type="button"
              onClick={() => handleSvgColorChange(undefined)}
              disabled={disabled}
              className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-transform hover:scale-110 cursor-pointer relative overflow-hidden ${
                !transform.svgColor
                  ? 'border-orange-600 ring-2 ring-orange-500/30 scale-105'
                  : 'border-stone-300'
              }`}
              style={{
                background:
                  'conic-gradient(#ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ef4444)',
              }}
              title="Warna Asal SVG"
            >
              {!transform.svgColor && (
                <span className="w-4 h-4 rounded-full bg-white/90 flex items-center justify-center">
                  <Check className="w-3 h-3 text-stone-900" />
                </span>
              )}
            </button>

            {SVG_COLOR_PRESETS.map((preset) => {
              const isSelected = transform.svgColor?.toUpperCase() === preset.hex.toUpperCase();
              const isLight = preset.hex === '#FFFFFF';
              return (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => handleSvgColorChange(preset.hex)}
                  disabled={disabled}
                  className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-transform hover:scale-110 cursor-pointer ${
                    isSelected
                      ? 'border-orange-600 ring-2 ring-orange-500/30 scale-105'
                      : isLight
                      ? 'border-stone-300'
                      : 'border-white shadow-xs'
                  }`}
                  style={{ backgroundColor: preset.hex }}
                  title={`${preset.name} (${preset.hex})`}
                >
                  {isSelected && (
                    <Check
                      className={`w-3.5 h-3.5 ${isLight ? 'text-stone-900' : 'text-white'}`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Custom Color Picker + Hex Code Input */}
          <div className="flex items-center gap-2 pt-1">
            <label
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-indigo-400 cursor-pointer transition-colors shadow-2xs"
              title="Pilih sebarang warna tersuai"
            >
              <input
                type="color"
                value={transform.svgColor || '#1E3A8A'}
                onChange={(e) => handleSvgColorChange(e.target.value.toUpperCase())}
                disabled={disabled}
                className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
              />
              <span className="text-[11px] font-semibold text-stone-700">Pilih Warna Bebas</span>
            </label>

            <div className="flex items-center flex-1 bg-white border border-stone-200 rounded-lg px-2 py-1 focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500/30">
              <span className="text-[10px] font-semibold text-stone-400 mr-1.5">HEX</span>
              <input
                type="text"
                value={hexInput}
                onChange={(e) => handleHexInputChange(e.target.value)}
                placeholder="#1E3A8A"
                maxLength={7}
                disabled={disabled}
                className="w-full text-xs font-mono text-stone-800 bg-transparent outline-none uppercase"
              />
            </div>
          </div>
        </div>
      )}

      {/* SECTION: TETAPAN MANUAL & PELARASAN TERPERINCI (DEFAULT: MINIMIZE) */}
      <div className="bg-stone-50/80 rounded-xl border border-stone-200 overflow-hidden shadow-2xs transition-all">
        {/* Header Bar with Maximize / Minimize Button */}
        <div
          onClick={() => setIsSettingsExpanded(!isSettingsExpanded)}
          className="p-3.5 flex items-center justify-between cursor-pointer hover:bg-stone-100/80 transition-colors select-none"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center shrink-0">
              <Sliders className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold text-stone-900 truncate">
                  {selectedClipart
                    ? `Tetapan Gambar: ${selectedClipart.name}`
                    : 'Tetapan Pelarasan Manual'}
                </h3>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-stone-200/90 text-stone-600">
                  {isSettingsExpanded ? 'Terbuka' : 'Default: Minimized'}
                </span>
                {transform.flipHorizontal && (
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-orange-100 text-orange-800 border border-orange-200">
                    Flipped ⇄
                  </span>
                )}
              </div>
              <p className="text-[11px] text-stone-500 truncate">
                Skala {Math.round(transform.scale * 100)}% &bull; Putaran {transform.rotation}&deg; {transform.flipHorizontal ? '• Flipped ⇄ ' : ''}&bull; Kecerahan {transform.brightness ?? 100}%
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isSettingsExpanded && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleReset();
                }}
                disabled={disabled}
                className="flex items-center gap-1 text-[11px] px-2 py-1 rounded text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 transition-colors cursor-pointer mr-0.5"
                title="Set semula skala, putaran, dan flip kepada nilai asal"
              >
                <RefreshCw className="w-3 h-3" />
                <span className="hidden sm:inline">Set Semula</span>
              </button>
            )}

            <button
              type="button"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-2xs cursor-pointer ${
                isSettingsExpanded
                  ? 'bg-white border border-stone-300 text-stone-700 hover:bg-stone-50'
                  : 'bg-orange-600 hover:bg-orange-700 text-white'
              }`}
            >
              {isSettingsExpanded ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Minimize</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Maximize</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Minimized Teaser & Quick Status */}
        {!isSettingsExpanded && (
          <div className="px-3.5 pb-3.5 pt-0">
            <div className="p-2.5 bg-white rounded-lg border border-stone-200/80 text-[11px] text-stone-500 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="leading-snug">
                  💡 <em>Tetapan manual diminimumkan. Anda boleh seret &amp; ubah saiz terus di kanvas.</em>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...transform,
                      flipHorizontal: !transform.flipHorizontal,
                    })
                  }
                  disabled={disabled}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold border transition-all cursor-pointer ${
                    transform.flipHorizontal
                      ? 'bg-orange-600 text-white border-orange-600 shadow-2xs'
                      : 'bg-stone-50 hover:bg-stone-100 text-stone-700 border-stone-300'
                  }`}
                  title="Flip imej secara mendatar (pantul kiri/kanan)"
                >
                  <FlipHorizontal className="w-3 h-3" />
                  <span>{transform.flipHorizontal ? 'Flipped ⇄ (Kiri/Kanan)' : 'Flip Kiri ↔ Kanan'}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setIsSettingsExpanded(true)}
                className="text-orange-600 hover:text-orange-700 font-bold shrink-0 text-left sm:text-right cursor-pointer"
              >
                Buka Tetapan &rarr;
              </button>
            </div>
          </div>
        )}

        {/* Collapsed Detailed Settings (Visible only when Maximized) */}
        {isSettingsExpanded && (
          <div className="p-3 sm:p-4 border-t border-stone-200 bg-white space-y-4 animate-in fade-in duration-150">
            {/* QUICK SETTING: ORIGINAL SOLID CLIPART VS REALISTIC BLEND */}
            <div className="p-3 bg-gradient-to-r from-amber-50/90 to-orange-50/80 rounded-xl border border-amber-200/90 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <span className="text-xs font-bold text-stone-900">
                    Pilihan Ketelusan &amp; Imej Asal:
                  </span>
                </div>
                {isOriginalMode ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    <Check className="w-3 h-3 text-emerald-600" />
                    100% Asal Padu
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-stone-100 text-stone-600 border border-stone-200">
                    Serapan Realistik
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {/* Button: Clipart Asal (Padu & 100% Opaque) */}
                <button
                  onClick={handleSetToOriginal}
                  disabled={disabled}
                  className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    isOriginalMode
                      ? 'bg-white border-amber-500 shadow-xs ring-2 ring-amber-500/20'
                      : 'bg-white/80 border-stone-200 hover:bg-white text-stone-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <Sparkles className={`w-3.5 h-3.5 ${isOriginalMode ? 'text-amber-600' : 'text-stone-500'}`} />
                    <span className={`text-xs font-bold ${isOriginalMode ? 'text-amber-950' : 'text-stone-800'}`}>
                      ✨ Clipart Asal (Padu)
                    </span>
                  </div>
                  <p className="text-[10px] text-stone-500 leading-snug">
                    100% legap &amp; terang tanpa lutsinar. Tiada bayang atau ira latar tembus.
                  </p>
                </button>

                {/* Button: Penyatuan Realistik (Multiply / Serap) */}
                <button
                  onClick={handleSetToRealistic}
                  disabled={disabled}
                  className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    !isOriginalMode
                      ? 'bg-white border-orange-500 shadow-xs ring-2 ring-orange-500/20'
                      : 'bg-white/80 border-stone-200 hover:bg-white text-stone-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <Droplet className={`w-3.5 h-3.5 ${!isOriginalMode ? 'text-orange-600' : 'text-stone-500'}`} />
                    <span className={`text-xs font-bold ${!isOriginalMode ? 'text-orange-950' : 'text-stone-800'}`}>
                      🎨 Serapan Realistik
                    </span>
                  </div>
                  <p className="text-[10px] text-stone-500 leading-snug">
                    Menyerap ke dalam serat ira kayu atau fabrik (Multiply 95%).
                  </p>
                </button>
              </div>
            </div>

            {/* RESCALE CONTROL */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-stone-700 flex items-center gap-1.5">
                  <ZoomIn className="w-3.5 h-3.5 text-stone-500" />
                  Skala Gambar (Rescale)
                </span>
                <span className="font-mono text-stone-900 font-semibold">
                  {Math.round(transform.scale * 100)}%
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleScaleChange(transform.scale - 0.05)}
                  disabled={disabled || transform.scale <= 0.08}
                  className="p-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors cursor-pointer disabled:opacity-40"
                  title="Kecilkan"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                </button>

                <input
                  type="range"
                  min="0.05"
                  max="3.5"
                  step="0.01"
                  value={transform.scale}
                  onChange={(e) => handleScaleChange(parseFloat(e.target.value))}
                  disabled={disabled}
                  className="w-full accent-orange-600 h-1.5 bg-stone-200 rounded-lg cursor-pointer"
                />

                <button
                  onClick={() => handleScaleChange(transform.scale + 0.05)}
                  disabled={disabled || transform.scale >= 3.4}
                  className="p-1 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors cursor-pointer disabled:opacity-40"
                  title="Besarkan"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Quick Fit Presets */}
              <div className="flex items-center gap-1.5 mt-2">
                <button
                  onClick={() => handleSetFitMode('fit')}
                  disabled={disabled}
                  className={`flex-1 py-1 px-2 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                    transform.fitMode === 'fit' && transform.scale === 1
                      ? 'bg-orange-50 text-orange-900 border-orange-300 font-semibold'
                      : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  Padan (Fit)
                </button>
                <button
                  onClick={() => handleSetFitMode('fill')}
                  disabled={disabled}
                  className={`flex-1 py-1 px-2 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                    transform.fitMode === 'fill' && transform.scale === 1
                      ? 'bg-orange-50 text-orange-900 border-orange-300 font-semibold'
                      : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  Penuh (Fill)
                </button>
                <button
                  onClick={() => handleSetFitMode('original')}
                  disabled={disabled}
                  className={`flex-1 py-1 px-2 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                    transform.fitMode === 'original'
                      ? 'bg-orange-50 text-orange-900 border-orange-300 font-semibold'
                      : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  100% Asal
                </button>
              </div>
            </div>

            {/* ROTATE CONTROL */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-stone-700 flex items-center gap-1.5">
                  <RotateCw className="w-3.5 h-3.5 text-stone-500" />
                  Putaran Gambar (Rotate)
                </span>
                <span className="font-mono text-stone-900 font-semibold">
                  {transform.rotation}&deg;
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleStepRotate(-90)}
                  disabled={disabled}
                  className="p-1.5 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors cursor-pointer"
                  title="Putar 90 darjah ke kiri"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <input
                  type="range"
                  min="-180"
                  max="180"
                  step="1"
                  value={transform.rotation}
                  onChange={(e) => handleRotateChange(parseFloat(e.target.value))}
                  disabled={disabled}
                  className="w-full accent-orange-600 h-1.5 bg-stone-200 rounded-lg cursor-pointer"
                />

                <button
                  onClick={() => handleStepRotate(90)}
                  disabled={disabled}
                  className="p-1.5 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors cursor-pointer"
                  title="Putar 90 darjah ke kanan"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center justify-between mt-2">
                <button
                  onClick={() => handleRotateChange(0)}
                  disabled={disabled}
                  className={`text-[11px] font-medium px-2 py-0.5 rounded transition-colors cursor-pointer ${
                    transform.rotation === 0
                      ? 'bg-stone-200 text-stone-800 font-semibold'
                      : 'text-stone-500 hover:text-stone-800'
                  }`}
                >
                  Tegak 0&deg;
                </button>
                <button
                  onClick={() => handleRotateChange(90)}
                  disabled={disabled}
                  className="text-[11px] font-medium text-stone-500 hover:text-stone-800 px-2 py-0.5 rounded cursor-pointer"
                >
                  +90&deg;
                </button>
                <button
                  onClick={() => handleRotateChange(180)}
                  disabled={disabled}
                  className="text-[11px] font-medium text-stone-500 hover:text-stone-800 px-2 py-0.5 rounded cursor-pointer"
                >
                  180&deg;
                </button>
                <button
                  onClick={() => handleRotateChange(-90)}
                  disabled={disabled}
                  className="text-[11px] font-medium text-stone-500 hover:text-stone-800 px-2 py-0.5 rounded cursor-pointer"
                >
                  -90&deg;
                </button>
              </div>
            </div>

            {/* FLIP GAMBAR (MENDATAR SAHAJA: KIRI / KANAN) */}
            <div className="p-3 bg-stone-50/90 rounded-xl border border-stone-200 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-stone-800 flex items-center gap-1.5">
                  <FlipHorizontal className="w-3.5 h-3.5 text-orange-600" />
                  Flip Gambar (Mendatar: Kiri ↔ Kanan)
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    transform.flipHorizontal
                      ? 'bg-orange-100 text-orange-800 border border-orange-200'
                      : 'bg-stone-200 text-stone-600'
                  }`}
                >
                  {transform.flipHorizontal ? 'Terbalik (Flipped ⇄)' : 'Asal (Normal)'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onChange({ ...transform, flipHorizontal: false })}
                  disabled={disabled}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    !transform.flipHorizontal
                      ? 'bg-white border-orange-500 text-orange-950 shadow-xs ring-1 ring-orange-500/20 font-bold'
                      : 'bg-white/70 border-stone-200 text-stone-600 hover:bg-white hover:text-stone-900'
                  }`}
                >
                  <span>➔ Asal (Kiri ➔ Kanan)</span>
                </button>

                <button
                  type="button"
                  onClick={() => onChange({ ...transform, flipHorizontal: true })}
                  disabled={disabled}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    transform.flipHorizontal
                      ? 'bg-orange-600 border-orange-600 text-white shadow-xs font-bold'
                      : 'bg-white/70 border-stone-200 text-stone-600 hover:bg-white hover:text-stone-900'
                  }`}
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  <span>Flip ⇄ (Kanan ➔ Kiri)</span>
                </button>
              </div>

              <p className="text-[10px] text-stone-500 leading-snug">
                Pantulkan arah imej secara horizontal sahaja (left / right) tanpa menjejaskan nisbah aspek atau kedudukan clipart.
              </p>
            </div>

            {/* POSITION & OFFSET - FULL FREEDOM */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-stone-700 flex items-center gap-1.5">
                  <Move className="w-3.5 h-3.5 text-stone-500" />
                  Kedudukan Imej Bebas (Position)
                </span>
                <button
                  onClick={handleCenter}
                  disabled={disabled || (transform.offsetX === 0 && transform.offsetY === 0)}
                  className="text-[11px] text-orange-600 hover:text-orange-700 font-medium cursor-pointer disabled:text-stone-400"
                >
                  Pusatkan
                </button>
              </div>

              {/* Sliders with direct numeric display */}
              <div className="space-y-2 text-xs">
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-0.5">
                    <span className="text-stone-500">Paksi X (Kiri/Kanan)</span>
                    <span className="font-mono text-stone-700 font-semibold">{transform.offsetX > 0 ? `+${transform.offsetX}` : transform.offsetX} px</span>
                  </div>
                  <input
                    type="range"
                    min="-1600"
                    max="1600"
                    step="5"
                    value={transform.offsetX}
                    onChange={(e) =>
                      onChange({
                        ...transform,
                        offsetX: parseInt(e.target.value, 10),
                      })
                    }
                    disabled={disabled}
                    className="w-full accent-orange-600 h-1.5 bg-stone-200 rounded cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-0.5">
                    <span className="text-stone-500">Paksi Y (Atas/Bawah)</span>
                    <span className="font-mono text-stone-700 font-semibold">{transform.offsetY > 0 ? `+${transform.offsetY}` : transform.offsetY} px</span>
                  </div>
                  <input
                    type="range"
                    min="-1400"
                    max="1400"
                    step="5"
                    value={transform.offsetY}
                    onChange={(e) =>
                      onChange({
                        ...transform,
                        offsetY: parseInt(e.target.value, 10),
                      })
                    }
                    disabled={disabled}
                    className="w-full accent-orange-600 h-1.5 bg-stone-200 rounded cursor-pointer"
                  />
                </div>
              </div>

              {/* Quick Position Alignment Grid & Nudge Pad */}
              <div className="mt-3 p-2.5 bg-stone-50 rounded-lg border border-stone-200/80">
                <span className="text-[10px] font-semibold text-stone-600 block mb-1.5">
                  Penjajaran Pantas (Quick Alignment):
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { label: '↖ Kiri Atas', x: -600, y: -500 },
                    { label: '⬆ Atas', x: 0, y: -500 },
                    { label: '↗ Kanan Atas', x: 600, y: -500 },
                    { label: '⬅ Kiri', x: -600, y: 0 },
                    { label: '⏺ Tengah', x: 0, y: 0 },
                    { label: '➡ Kanan', x: 600, y: 0 },
                    { label: '↙ Kiri Bwh', x: -600, y: 500 },
                    { label: '⬇ Bawah', x: 0, y: 500 },
                    { label: '↘ Kanan Bwh', x: 600, y: 500 },
                  ].map((pos) => {
                    const isActive = transform.offsetX === pos.x && transform.offsetY === pos.y;
                    return (
                      <button
                        key={pos.label}
                        onClick={() =>
                          onChange({
                            ...transform,
                            offsetX: pos.x,
                            offsetY: pos.y,
                          })
                        }
                        disabled={disabled}
                        className={`py-1 px-1.5 text-[10px] font-medium rounded border transition-colors cursor-pointer text-center ${
                          isActive
                            ? 'bg-orange-600 text-white border-orange-600 font-semibold shadow-2xs'
                            : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-100'
                        }`}
                      >
                        {pos.label}
                      </button>
                    );
                  })}
                </div>

                {/* Fine Nudge (+/- 25px) */}
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-stone-200/70 text-[10px] text-stone-500">
                  <span>Gerak Halus (Nudge 25px):</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => onChange({ ...transform, offsetX: transform.offsetX - 25 })}
                      disabled={disabled}
                      className="px-1.5 py-0.5 rounded bg-white border border-stone-200 hover:bg-stone-100 text-stone-700 font-bold"
                      title="Gerak kiri 25px"
                    >
                      &larr;
                    </button>
                    <button
                      onClick={() => onChange({ ...transform, offsetY: transform.offsetY - 25 })}
                      disabled={disabled}
                      className="px-1.5 py-0.5 rounded bg-white border border-stone-200 hover:bg-stone-100 text-stone-700 font-bold"
                      title="Gerak atas 25px"
                    >
                      &uarr;
                    </button>
                    <button
                      onClick={() => onChange({ ...transform, offsetY: transform.offsetY + 25 })}
                      disabled={disabled}
                      className="px-1.5 py-0.5 rounded bg-white border border-stone-200 hover:bg-stone-100 text-stone-700 font-bold"
                      title="Gerak bawah 25px"
                    >
                      &darr;
                    </button>
                    <button
                      onClick={() => onChange({ ...transform, offsetX: transform.offsetX + 25 })}
                      disabled={disabled}
                      className="px-1.5 py-0.5 rounded bg-white border border-stone-200 hover:bg-stone-100 text-stone-700 font-bold"
                      title="Gerak kanan 25px"
                    >
                      &rarr;
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* KAWALAN PENCARAHAN & PENCAHAYAAN (BRIGHTNESS & LIGHTING HARMONY) */}
            <div className="pt-3 border-t border-stone-150">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-stone-900 flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                  Kecerahan &amp; Penyatuan Cahaya (Lighting)
                </span>
                <button
                  onClick={() =>
                    onChange({
                      ...transform,
                      brightness: 100,
                      contrast: 100,
                      opacity: 95,
                    })
                  }
                  disabled={disabled}
                  className="text-[11px] text-stone-400 hover:text-stone-700 cursor-pointer"
                  title="Set semula kecerahan dan kontras ke 100%"
                >
                  Asal
                </button>
              </div>

              <div className="space-y-3 bg-stone-50/80 p-3 rounded-xl border border-stone-200/70">
                {/* Brightness Slider */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-stone-700 font-medium flex items-center gap-1">
                      <SunMedium className="w-3 h-3 text-amber-600" />
                      Kecerahan (Brightness):
                    </span>
                    <span className="font-mono text-stone-900 font-bold">
                      {transform.brightness ?? 100}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        onChange({
                          ...transform,
                          brightness: Math.max(40, (transform.brightness ?? 100) - 5),
                        })
                      }
                      disabled={disabled}
                      className="p-1 rounded bg-white hover:bg-stone-100 text-stone-600 border border-stone-200 cursor-pointer"
                      title="Kurangkan kecerahan (-5%)"
                    >
                      <Moon className="w-3 h-3" />
                    </button>
                    <input
                      type="range"
                      min="40"
                      max="160"
                      step="1"
                      value={transform.brightness ?? 100}
                      onChange={(e) =>
                        onChange({
                          ...transform,
                          brightness: parseInt(e.target.value, 10),
                        })
                      }
                      disabled={disabled}
                      className="w-full accent-amber-600 h-1.5 bg-stone-200 rounded cursor-pointer"
                    />
                    <button
                      onClick={() =>
                        onChange({
                          ...transform,
                          brightness: Math.min(160, (transform.brightness ?? 100) + 5),
                        })
                      }
                      disabled={disabled}
                      className="p-1 rounded bg-white hover:bg-stone-100 text-stone-600 border border-stone-200 cursor-pointer"
                      title="Tingkatkan kecerahan (+5%)"
                    >
                      <Sun className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Quick Brightness Presets */}
                  <div className="grid grid-cols-5 gap-1 mt-1.5">
                    {[
                      { label: 'Gelap 85%', val: 85 },
                      { label: 'Redup 93%', val: 93 },
                      { label: 'Normal 100%', val: 100 },
                      { label: 'Cerah 110%', val: 110 },
                      { label: 'Terang 120%', val: 120 },
                    ].map((p) => {
                      const isCurrent = (transform.brightness ?? 100) === p.val;
                      return (
                        <button
                          key={p.val}
                          onClick={() => onChange({ ...transform, brightness: p.val })}
                          disabled={disabled}
                          className={`py-1 text-[9px] rounded text-center transition-all cursor-pointer truncate ${
                            isCurrent
                              ? 'bg-amber-600 text-white font-bold shadow-2xs'
                              : 'bg-white hover:bg-stone-100 text-stone-600 border border-stone-200'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Contrast Slider */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-stone-700 font-medium flex items-center gap-1">
                      <Contrast className="w-3 h-3 text-stone-600" />
                      Kontras (Contrast):
                    </span>
                    <span className="font-mono text-stone-900 font-bold">
                      {transform.contrast ?? 100}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="60"
                    max="140"
                    step="1"
                    value={transform.contrast ?? 100}
                    onChange={(e) =>
                      onChange({
                        ...transform,
                        contrast: parseInt(e.target.value, 10),
                      })
                    }
                    disabled={disabled}
                    className="w-full accent-stone-700 h-1.5 bg-stone-200 rounded cursor-pointer"
                  />
                </div>

                {/* Mod Campuran Lapisan (Blend Mode Selector) */}
                <div className="pt-2.5 border-t border-stone-200/70">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-stone-700 font-medium flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-600" />
                      Mod Campuran Lapisan (Blend Mode):
                    </span>
                    <span className="font-mono text-[10px] text-stone-500 font-bold uppercase">
                      {transform.blendMode || 'multiply'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      {
                        id: 'source-over',
                        label: '✨ Asal / Padu (Normal)',
                        desc: '100% legap tanpa lutsinar',
                      },
                      {
                        id: 'multiply',
                        label: '🎨 Serap (Multiply)',
                        desc: 'Serap ira kayu / kain',
                      },
                      {
                        id: 'darken',
                        label: '🌑 Gelap Lembut (Darken)',
                        desc: 'Kesan cetakan redup',
                      },
                      {
                        id: 'overlay',
                        label: '🌟 Sinar Cerah (Overlay)',
                        desc: 'Kontras cahaya tinggi',
                      },
                    ].map((b) => {
                      const isCurrent =
                        transform.blendMode === b.id ||
                        (!transform.blendMode && b.id === 'multiply');
                      return (
                        <button
                          key={b.id}
                          onClick={() =>
                            onChange({
                              ...transform,
                              blendMode: b.id as any,
                              ...(b.id === 'source-over' && (transform.opacity ?? 95) < 100
                                ? { opacity: 100 }
                                : {}),
                            })
                          }
                          disabled={disabled}
                          className={`p-1.5 text-left rounded-md border text-[11px] transition-all cursor-pointer ${
                            isCurrent
                              ? 'bg-amber-500 text-white border-amber-600 font-bold shadow-2xs'
                              : 'bg-white hover:bg-stone-100 text-stone-700 border-stone-200'
                          }`}
                        >
                          <div className="truncate font-semibold">{b.label}</div>
                          <div className={`text-[9px] truncate ${isCurrent ? 'text-amber-100' : 'text-stone-400'}`}>
                            {b.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Opacity / Inking Slider */}
                <div className="pt-2 border-t border-stone-200/70">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-stone-700 font-medium flex items-center gap-1">
                      <Droplet className="w-3 h-3 text-stone-600" />
                      Kepekatan Cetakan / Opacity:
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-stone-900 font-bold">
                        {transform.opacity ?? 95}% {(transform.opacity ?? 95) === 100 ? '(100% Padu)' : ''}
                      </span>
                      <button
                        onClick={() =>
                          onChange({
                            ...transform,
                            opacity: 100,
                            blendMode: 'source-over',
                          })
                        }
                        disabled={disabled}
                        className="px-1.5 py-0.5 rounded text-[10px] bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold transition-colors cursor-pointer"
                        title="Set kepekatan 100% padu dan buang sebarang kesan telus"
                      >
                        Set 100% Padu
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="100"
                    step="1"
                    value={transform.opacity ?? 95}
                    onChange={(e) =>
                      onChange({
                        ...transform,
                        opacity: parseInt(e.target.value, 10),
                      })
                    }
                    disabled={disabled}
                    className="w-full accent-orange-600 h-1.5 bg-stone-200 rounded cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Strict Requirement Notice Box */}
            <div className="p-2.5 bg-emerald-50/70 rounded-lg border border-emerald-200/80 text-[11px] text-emerald-800 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <p>
                <strong className="text-emerald-950">Ruang Bebas Penuh:</strong> Anda bebas meletakkan dan menyeret imej ke mana-mana bahagian kanvas. Imej asli tidak dipotong dan kualiti piksel asal dikekalkan 100%.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
