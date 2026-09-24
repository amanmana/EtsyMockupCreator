import React, { useState } from 'react';
import { X, Download, Archive, CheckCircle, Sliders, ShieldCheck, Layers } from 'lucide-react';
import JSZip from 'jszip';
import {
  MockupTemplate,
  UserArtwork,
  ArtworkTransform,
  EtsyPreset,
  PlacedClipart,
} from '../types/mockup';
import { ETSY_PRESETS } from '../utils/etsyGuidelines';
import { exportCanvasToJpgBlob, downloadJpgFile } from '../utils/canvasRenderer';
import { MOCKUP_TEMPLATES } from '../data/mockupTemplates';
import { SavedBatchMockupRecord, downloadBatchMockupsAsZip } from '../utils/artworkStorage';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  mockup: MockupTemplate;
  artwork: UserArtwork | null;
  transform: ArtworkTransform;
  activePreset: EtsyPreset;
  onSelectPreset: (preset: EtsyPreset) => void;
  placedCliparts?: PlacedClipart[];
  savedBatchMockups?: SavedBatchMockupRecord[];
  onDownloadBatchZip?: () => Promise<void>;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  mockup,
  artwork,
  transform,
  activePreset,
  onSelectPreset,
  placedCliparts = [],
  savedBatchMockups = [],
  onDownloadBatchZip,
}) => {
  const [jpgQuality, setJpgQuality] = useState<number>(0.95);
  const [isExportingSingle, setIsExportingSingle] = useState(false);
  const [isExportingBatch, setIsExportingBatch] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number } | null>(null);

  if (!isOpen) return null;

  const handleDownloadSingle = async () => {
    if (!artwork && (!placedCliparts || placedCliparts.length === 0)) return;
    setIsExportingSingle(true);

    try {
      let img: HTMLImageElement | null = null;
      if (artwork?.dataUrl) {
        img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = artwork.dataUrl;
        await new Promise((res) => {
          img!.onload = res;
        });
      }

      const blob = await exportCanvasToJpgBlob(
        {
          mockup,
          userImage: img,
          transform,
          placedCliparts,
          preset: activePreset,
        },
        jpgQuality
      );

      const baseName = artwork ? artwork.name.replace(/\.[^/.]+$/, '') : 'mockup_art';
      const fileName = `etsy_${baseName}_${mockup.id}_${activePreset.width}x${activePreset.height}.jpg`;

      downloadJpgFile(blob, fileName);
      onClose();
    } catch (err) {
      console.error('Ralat mengeksport fail tunggal:', err);
    } finally {
      setIsExportingSingle(false);
    }
  };

  const handleDownloadBatchZip = async () => {
    // If user has saved mockups in their batch collection, download those directly!
    if (savedBatchMockups && savedBatchMockups.length > 0) {
      setIsExportingBatch(true);
      try {
        await downloadBatchMockupsAsZip(savedBatchMockups);
        onClose();
      } catch (err) {
        console.error('Ralat eksport batch ZIP:', err);
        alert('Ralat mengeksport fail ZIP: ' + ((err as any)?.message || 'Sila cuba lagi'));
      } finally {
        setIsExportingBatch(false);
      }
      return;
    }

    if (!artwork && (!placedCliparts || placedCliparts.length === 0)) return;
    setIsExportingBatch(true);

    try {
      let img: HTMLImageElement | null = null;
      if (artwork?.dataUrl) {
        img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = artwork.dataUrl;
        await new Promise((res) => {
          img!.onload = res;
        });
      }

      const zip = new JSZip();
      // Select top 6 most relevant mockups
      const templatesToExport = MOCKUP_TEMPLATES.slice(0, 6);
      setBatchProgress({ current: 0, total: templatesToExport.length });

      for (let i = 0; i < templatesToExport.length; i++) {
        const tmpl = templatesToExport[i];
        const blob = await exportCanvasToJpgBlob(
          {
            mockup: tmpl,
            userImage: img,
            transform,
            placedCliparts,
            preset: activePreset,
          },
          jpgQuality
        );

        const cleanName = `${i + 1}_etsy_${tmpl.id}_${activePreset.width}x${activePreset.height}.jpg`;
        zip.file(cleanName, blob);
        setBatchProgress({ current: i + 1, total: templatesToExport.length });
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const baseName = artwork ? artwork.name.replace(/\.[^/.]+$/, '') : 'mockups';
      downloadJpgFile(zipBlob, `etsy_mockups_${baseName}_${activePreset.ratio}.zip`);
      onClose();
    } catch (err) {
      console.error('Ralat eksport batch ZIP:', err);
    } finally {
      setIsExportingBatch(false);
      setBatchProgress(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl border border-stone-200 overflow-hidden my-auto">
        {/* Header */}
        <div className="p-5 border-b border-stone-100 flex items-center justify-between bg-stone-50/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-stone-900 text-white flex items-center justify-center">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900">
                Pusat Muat Turun JPG Etsy
              </h3>
              <p className="text-xs text-stone-500">
                Format Rasmi JPG &middot; Saiz {activePreset.width} &times; {activePreset.height} piksel
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-sm">
          {/* Dimension Selector */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-stone-500 block mb-2">
              Pilih Saiz Eksport Listing Etsy:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {ETSY_PRESETS.map((preset) => {
                const isSelected = activePreset.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => onSelectPreset(preset)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-orange-500 bg-orange-50/40 ring-1 ring-orange-500/20'
                        : 'border-stone-200 hover:border-stone-300 bg-stone-50/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-stone-900">{preset.ratio}</span>
                      {preset.isDefault && (
                        <span className="text-[10px] text-orange-700 font-semibold bg-orange-100 px-1.5 py-0.5 rounded">
                          Utama
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-stone-600 font-mono mt-0.5">
                      {preset.width} &times; {preset.height} px
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* JPG Quality Slider */}
          <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-stone-700 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-stone-500" />
                Kualiti Format JPG
              </span>
              <span className="font-mono text-stone-900 font-semibold">
                {Math.round(jpgQuality * 100)}% ({jpgQuality >= 0.95 ? 'Optimum Etsy' : 'Padat'})
              </span>
            </div>
            <input
              type="range"
              min="0.85"
              max="1.0"
              step="0.01"
              value={jpgQuality}
              onChange={(e) => setJpgQuality(parseFloat(e.target.value))}
              className="w-full accent-orange-600 h-1.5 bg-stone-200 rounded cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-stone-400 mt-1">
              <span>85% (Kecil)</span>
              <span className="font-semibold text-orange-700">95% (Disyorkan Etsy)</span>
              <span>100% (Maksimum)</span>
            </div>
          </div>

          {/* Verification Badge */}
          <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Pematuhan Piawaian Etsy 100%</p>
              <p className="text-[11px] text-emerald-800 mt-0.5 leading-relaxed">
                Fail JPG dijana secara tempatan pada resolusi penuh {activePreset.width}&times;{activePreset.height}px, sedia untuk zoom pembeli Etsy dan sRGB color profile.
              </p>
            </div>
          </div>

          {/* Saved batch indicator */}
          {savedBatchMockups.length > 0 && (
            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-950 flex items-center justify-between">
              <span className="font-semibold flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                {savedBatchMockups.length} mockup siap tersimpan dalam senarai untuk dimuat turun sekali gus
              </span>
            </div>
          )}

          {/* Progress bar if batch downloading */}
          {batchProgress && (
            <div className="p-3 bg-orange-50 rounded-xl border border-orange-200 text-xs">
              <div className="flex justify-between font-semibold text-orange-950 mb-1">
                <span>Sedang menghasilkan mockup batch...</span>
                <span>{batchProgress.current} / {batchProgress.total}</span>
              </div>
              <div className="w-full h-2 bg-orange-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-orange-600 transition-all duration-200"
                  style={{ width: `${(batchProgress.current / batchProgress.total) * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-stone-100 bg-stone-50 flex flex-col sm:flex-row gap-2">
          {/* Download Single JPG */}
          <button
            onClick={handleDownloadSingle}
            disabled={isExportingSingle || isExportingBatch || (!artwork && (!placedCliparts || placedCliparts.length === 0))}
            className="flex-1 py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>
              {isExportingSingle ? 'Menjana JPG...' : `Muat Turun Mockup Ini (.JPG)`}
            </span>
          </button>

          {/* Download All Batch ZIP */}
          <button
            onClick={handleDownloadBatchZip}
            disabled={isExportingSingle || isExportingBatch || (savedBatchMockups.length === 0 && !artwork && (!placedCliparts || placedCliparts.length === 0))}
            className="py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            title="Muat turun semua mockup yang telah disimpan dalam fail .ZIP"
          >
            <Archive className="w-4 h-4" />
            <span>
              {isExportingBatch
                ? 'Mampatkan...'
                : savedBatchMockups.length > 0
                ? `Muat Turun Semua (${savedBatchMockups.length} .ZIP)`
                : 'Muat Turun Semua (.ZIP)'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
