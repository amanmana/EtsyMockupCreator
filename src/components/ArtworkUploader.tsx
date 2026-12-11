import React, { useRef, useState, useEffect } from 'react';
import { Upload, Plus, Trash2, CheckCircle2, Layers, AlertCircle, FileCheck, Database, HardDrive } from 'lucide-react';
import { UserArtwork } from '../types/mockup';
import { SampleArtworkDef } from '../data/sampleArtworks';
import { analyzeLocalArtwork, isSvgArtwork } from '../utils/imageAnalyzer';

interface ArtworkUploaderProps {
  artworks: UserArtwork[];
  activeArtwork: UserArtwork | null;
  onSelectArtwork: (artwork: UserArtwork) => void;
  onAddArtworks: (newArtworks: UserArtwork[]) => void;
  onRemoveArtwork: (id: string) => void;
  onClearAllArtworks?: () => void;
  onLoadSample?: (sample: SampleArtworkDef) => void;
  onAddClipartToMockup?: (artwork: UserArtwork) => void;
}

export const ArtworkUploader: React.FC<ArtworkUploaderProps> = ({
  artworks,
  activeArtwork,
  onSelectArtwork,
  onAddArtworks,
  onRemoveArtwork,
  onClearAllArtworks,
  onAddClipartToMockup,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Clipboard paste support
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      const files: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) files.push(file);
        }
      }

      if (files.length > 0) {
        processFiles(files);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  const processFiles = async (files: FileList | File[]) => {
    setIsProcessing(true);
    const newArtworks: UserArtwork[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith('image/')) continue;
      try {
        const analyzed = await analyzeLocalArtwork(file, file.name);
        newArtworks.push(analyzed);
      } catch (err) {
        console.error('Ralat membaca fail gambar:', err);
      }
    }

    if (newArtworks.length > 0) {
      onAddArtworks(newArtworks);
    }
    setIsProcessing(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
      // Reset input value so same file can be selected again
      e.target.value = '';
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative bg-white rounded-xl border transition-all p-3.5 sm:p-4 shadow-xs overflow-hidden ${
        isDragging ? 'border-orange-500 ring-2 ring-orange-400 bg-orange-50/40' : 'border-stone-200'
      }`}
    >
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Drag Over Full Overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-30 bg-orange-600/90 text-white flex flex-col items-center justify-center pointer-events-none transition-all backdrop-blur-2xs">
          <Upload className="w-8 h-8 mb-1.5 animate-bounce" />
          <p className="text-sm font-bold">Lepaskan imej di sini untuk muat naik serta-merta!</p>
          <p className="text-xs text-orange-100 mt-0.5">Semua gambar akan disimpan automatik</p>
        </div>
      )}

      {/* Top Header */}
      <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-2 py-0.5 rounded-md bg-orange-600 text-white text-[10px] font-bold tracking-wide uppercase">
            Langkah 1
          </span>
          <div className="flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-stone-700" />
            <h2 className="text-sm font-semibold text-stone-900">Muat Naik &amp; Galeri Clipart</h2>
            <span className="text-xs text-stone-500">
              ({artworks.length} tersimpan)
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Clear All Artworks Button */}
          {artworks.length > 0 && onClearAllArtworks && (
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    `Padam semua ${artworks.length} clipart daripada galeri & storan pelayar?`
                  )
                ) {
                  onClearAllArtworks();
                }
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 transition-colors cursor-pointer shadow-2xs"
              title="Padam semua imej clipart daripada galeri"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Padam Semua</span>
            </button>
          )}

          {/* Quick Upload Button */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200 text-orange-700 transition-colors cursor-pointer shadow-2xs"
            title="Klik untuk memilih fail imej dari peranti anda"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>+ Muat Naik Fail</span>
          </button>

          <div className="hidden sm:flex text-[11px] text-emerald-800 bg-emerald-50 px-2.5 py-1.5 rounded-lg border border-emerald-200/80 items-center gap-1.5 font-medium shadow-2xs">
            <Database className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Auto Simpan Pelayar</span>
          </div>
        </div>
      </div>

      {/* Unified Gallery Row (Upload Tile + Clipart Cards) */}
      {artworks.length === 0 ? (
        /* Empty State: Compact Banner */
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-orange-300 hover:border-orange-500 bg-orange-50/30 hover:bg-orange-50/60 rounded-xl p-5 text-center cursor-pointer transition-all flex flex-col sm:flex-row items-center justify-center gap-3.5 group"
        >
          <div className="w-10 h-10 rounded-full bg-white shadow-2xs border border-orange-200 flex items-center justify-center text-orange-600 group-hover:scale-105 transition-transform shrink-0">
            <Upload className="w-5 h-5" />
          </div>
          <div className="text-left">
            <p className="text-xs font-bold text-stone-900 group-hover:text-orange-950">
              {isProcessing ? 'Sedang memproses imej...' : 'Tarik & Lepas gambar clipart di sini, atau klik untuk muat naik'}
            </p>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Sokong SVG (boleh tukar warna), PNG (lutsinar disyorkan), JPG, WebP &middot; Boleh tekan Ctrl+V
            </p>
          </div>
        </div>
      ) : (
        /* Populated State: Unified Row with Upload Card at Start */
        <div className="flex gap-2.5 overflow-x-auto pb-1.5 scrollbar-thin items-stretch">
          {/* Unified Upload Tile (Integrated inside Gallery) */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="shrink-0 w-28 rounded-lg border-2 border-dashed border-orange-300 hover:border-orange-500 bg-orange-50/40 hover:bg-orange-50/80 p-2 text-center cursor-pointer transition-all flex flex-col items-center justify-center group"
            title="Klik atau heret fail imej baharu ke sini"
          >
            <div className="w-8 h-8 rounded-full bg-white shadow-2xs border border-orange-200 flex items-center justify-center text-orange-600 group-hover:scale-110 transition-transform mb-1.5">
              <Plus className="w-4 h-4" />
            </div>
            <p className="text-[11px] font-bold text-stone-900 group-hover:text-orange-900 leading-tight">
              + Muat Naik
            </p>
            <p className="text-[9px] text-stone-500 mt-0.5 leading-snug">
              Tarik fail atau klik
            </p>
          </div>

          {/* User Clipart Cards */}
          {artworks.map((art) => {
            const isSelected = activeArtwork?.id === art.id;
            return (
              <div
                key={art.id}
                onClick={() => onSelectArtwork(art)}
                className={`relative group shrink-0 w-28 p-1.5 rounded-lg border text-left cursor-pointer transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'border-orange-500 bg-orange-50/40 ring-1 ring-orange-500/20 shadow-xs'
                    : 'border-stone-200 hover:border-stone-300 bg-white'
                }`}
              >
                <div>
                  <div className="relative w-full aspect-square rounded bg-stone-100 overflow-hidden mb-1.5 flex items-center justify-center">
                    <img
                      src={art.dataUrl}
                      alt={art.name}
                      className="w-full h-full object-contain"
                    />
                    {isSelected && (
                      <div className="absolute top-1 right-1 bg-orange-600 text-white rounded-full p-0.5 shadow-xs">
                        <CheckCircle2 className="w-3 h-3" />
                      </div>
                    )}
                    {/* Storage indicator */}
                    <div
                      className="absolute bottom-1 left-1 bg-stone-900/70 backdrop-blur-xs text-white rounded px-1 py-0.5 text-[8px] font-mono leading-none pointer-events-none opacity-80"
                      title="Tersimpan dalam storan pelayar"
                    >
                      💾
                    </div>
                    {isSvgArtwork(art.dataUrl, art.name) && (
                      <div
                        className="absolute bottom-1 right-1 bg-indigo-600/90 text-white rounded px-1 py-0.5 text-[8px] font-bold leading-none pointer-events-none"
                        title="Fail SVG — boleh tukar warna"
                      >
                        SVG
                      </div>
                    )}
                  </div>

                  <p className="text-xs font-semibold text-stone-800 truncate" title={art.name}>
                    {art.name}
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-stone-500 mt-0.5">
                    <span>{art.width}&times;{art.height}</span>
                    <span>{art.orientation === 'portrait' ? '3:4' : art.orientation === 'square' ? '1:1' : '16:9'}</span>
                  </div>
                </div>

                {/* Add as extra clipart layer to current mockup */}
                {onAddClipartToMockup && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddClipartToMockup(art);
                    }}
                    className="mt-1.5 w-full flex items-center justify-center gap-1 py-1 px-1 bg-stone-100 hover:bg-orange-600 hover:text-white text-stone-700 rounded text-[10px] font-semibold transition-colors cursor-pointer"
                    title="Tambah imej ini sebagai clipart tambahan ke atas mockup ini"
                  >
                    <Plus className="w-3 h-3" />
                    <span>+ Tambah</span>
                  </button>
                )}

                {/* Remove button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveArtwork(art.id);
                  }}
                  className="absolute -top-1.5 -left-1.5 bg-stone-800 hover:bg-red-600 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-xs cursor-pointer"
                  title="Padam imej ini dari storan"
                >
                  <Trash2 className="w-2.5 h-2.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
