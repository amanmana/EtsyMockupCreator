import React from 'react';
import { X, CheckCircle2, ShieldCheck, AlertCircle, BookOpen, ExternalLink } from 'lucide-react';
import { ETSY_GUIDELINES, ETSY_PRESETS } from '../utils/etsyGuidelines';
import { EtsyPreset } from '../types/mockup';

interface EtsyGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  activePreset: EtsyPreset;
  onSelectPreset: (preset: EtsyPreset) => void;
}

export const EtsyGuideModal: React.FC<EtsyGuideModalProps> = ({
  isOpen,
  onClose,
  activePreset,
  onSelectPreset,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-stone-200 overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="p-5 border-b border-stone-100 flex items-center justify-between bg-stone-50/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900">
                Panduan Rasmi Saiz Listing Etsy
              </h3>
              <p className="text-xs text-stone-500">
                Berdasarkan Etsy Seller Handbook &middot; Keperluan Imej &amp; Cadangan Resolusi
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

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-5 text-sm">
          {/* Highlight Card */}
          <div className="bg-orange-50/70 border border-orange-200/80 rounded-xl p-4 text-xs">
            <div className="flex items-center gap-2 font-bold text-orange-950 text-sm mb-1">
              <ShieldCheck className="w-4 h-4 text-orange-600" />
              <span>Piawaian Utama Listing Etsy (2026)</span>
            </div>
            <p className="text-orange-900 leading-relaxed">
              Etsy mengesyorkan imej dengan sisi terpendek sekurang-kurangnya <strong>2000px</strong> dan nisbah <strong>4:3 (2700 &times; 2025 piksel)</strong> untuk imej pertama (hero image). Aplikasi ini secara automatik mengeksport fail JPG beresolusi tinggi yang melepasi piawaian ini tanpa merosakkan karya seni anda.
            </p>
          </div>

          {/* Preset Selector inside Modal */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
              Pilihan Dimensi Eksport Etsy Tersedia:
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ETSY_PRESETS.map((preset) => {
                const isSelected = activePreset.id === preset.id;
                return (
                  <div
                    key={preset.id}
                    onClick={() => onSelectPreset(preset)}
                    className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                      isSelected
                        ? 'border-orange-500 bg-orange-50/40 ring-1 ring-orange-500/20'
                        : 'border-stone-200 hover:border-stone-300 bg-stone-50/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-xs text-stone-900">{preset.name}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-stone-200 text-stone-700 font-semibold">
                        {preset.ratio}
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-600 font-mono mb-1">
                      {preset.width} &times; {preset.height} px
                    </div>
                    <p className="text-[11px] text-stone-500 line-clamp-2">
                      {preset.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Key Guidelines Checklist */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2.5">
              5 Prinsip Penting Gambar Etsy yang Berjaya:
            </h4>
            <div className="space-y-3">
              {ETSY_GUIDELINES.map((guide, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3 rounded-lg bg-stone-50 border border-stone-200/60">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="flex items-center gap-2">
                      <h5 className="font-semibold text-xs text-stone-900">{guide.title}</h5>
                      <span className="text-[10px] text-stone-500 bg-stone-200/60 px-1.5 py-0.5 rounded">
                        {guide.badge}
                      </span>
                    </div>
                    <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                      {guide.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-stone-100 bg-stone-50 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Faham &amp; Teruskan Mencipta
          </button>
        </div>
      </div>
    </div>
  );
};
