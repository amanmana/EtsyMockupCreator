import React from 'react';
import { Sparkles, X, Check, Tag, Lightbulb, ArrowRight, ShieldCheck, Compass } from 'lucide-react';
import { AIAnalysisResult, MockupTemplate, UserArtwork } from '../types/mockup';

interface AIAdvisorModalProps {
  isOpen: boolean;
  onClose: () => void;
  isLoading: boolean;
  artwork: UserArtwork | null;
  analysis: AIAnalysisResult | null;
  onApplyRecommendedMockup: (mockupId: string) => void;
  onRefreshAI: () => void;
}

export const AIAdvisorModal: React.FC<AIAdvisorModalProps> = ({
  isOpen,
  onClose,
  isLoading,
  artwork,
  analysis,
  onApplyRecommendedMockup,
  onRefreshAI,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-stone-200 overflow-hidden my-auto">
        {/* Header */}
        <div className="p-5 border-b border-stone-100 flex items-center justify-between bg-gradient-to-r from-amber-50 to-orange-50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-orange-600 text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900">
                Analisis Pintar AI &amp; Cadangan Etsy
              </h3>
              <p className="text-xs text-stone-500">
                Kecerdasan Buatan Gemini &middot; Penilaian Gaya &amp; Strategi Listing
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

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-sm">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center text-center gap-3">
              <div className="w-10 h-10 border-3 border-orange-600 border-t-transparent rounded-full animate-spin" />
              <div>
                <p className="font-semibold text-stone-800 text-sm">
                  Gemini sedang menganalisis gaya seni anda...
                </p>
                <p className="text-xs text-stone-500 mt-1">
                  Mencari mockup dengan conversion rate tertinggi mengikut nisbah dan tema visual
                </p>
              </div>
            </div>
          ) : analysis ? (
            <>
              {/* Artwork Summary Header */}
              {artwork && (
                <div className="flex items-center gap-3 p-3 bg-stone-50 rounded-xl border border-stone-200/80">
                  <img
                    src={artwork.dataUrl}
                    alt={artwork.name}
                    className="w-12 h-12 rounded object-contain bg-white border border-stone-200 shrink-0"
                  />
                  <div>
                    <h4 className="text-xs font-bold text-stone-900">{artwork.name}</h4>
                    <p className="text-[11px] text-stone-500">
                      Gaya Dikesan: <strong className="text-orange-950">{analysis.artworkStyle}</strong> &middot; {artwork.orientation} ({artwork.width}x{artwork.height}px)
                    </p>
                  </div>
                </div>
              )}

              {/* Primary Recommendation Card */}
              <div className="bg-gradient-to-br from-amber-50/80 to-orange-50/60 border border-orange-200 rounded-xl p-4">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-orange-900 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-orange-600" />
                    Mockup Paling Disyorkan (Top Pick)
                  </span>
                  <span className="text-[10px] font-semibold bg-orange-600 text-white px-2 py-0.5 rounded-full">
                    Padanan Tinggi
                  </span>
                </div>

                <h4 className="text-sm font-bold text-stone-900 mb-1">
                  {analysis.primaryRecommendation.mockupTitle}
                </h4>

                <p className="text-xs text-stone-700 leading-relaxed mb-3">
                  {analysis.primaryRecommendation.reasoning}
                </p>

                <button
                  onClick={() => {
                    onApplyRecommendedMockup(analysis.primaryRecommendation.mockupId);
                    onClose();
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
                >
                  <span>Gunakan Mockup Ini Sekarang</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Etsy Listing Tips */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2 flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                  Tips Listing &amp; Foto Etsy 4:3
                </h4>
                <div className="space-y-2">
                  {analysis.etsyListingTips.map((tip, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-stone-50 border border-stone-200/60 text-xs text-stone-700 flex items-start gap-2"
                    >
                      <span className="w-4 h-4 rounded-full bg-stone-200 text-stone-700 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <p className="leading-relaxed">{tip}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Suggested SEO Tags */}
              {analysis.suggestedTags && analysis.suggestedTags.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-stone-500" />
                    Cadangan Kata Kunci (Etsy SEO Tags)
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {analysis.suggestedTags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-1 bg-stone-100 border border-stone-200 text-stone-700 text-xs rounded-md font-mono"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="py-8 text-center text-xs text-stone-500">
              Tiada data analisis lagi. Klik butang di bawah untuk memulakan analisis.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-stone-100 bg-stone-50 flex items-center justify-between">
          <button
            onClick={onRefreshAI}
            disabled={isLoading || !artwork}
            className="text-xs font-semibold text-orange-700 hover:text-orange-800 transition-colors cursor-pointer disabled:text-stone-400"
          >
            Analisis Semula
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
