import React from 'react';
import { Sparkles, BookOpen, Download, ShieldCheck, FolderSync } from 'lucide-react';
import { EtsyPreset } from '../types/mockup';

interface HeaderProps {
  activePreset: EtsyPreset;
  onOpenGuidelines: () => void;
  onOpenAIAdvisor: () => void;
  onOpenExportModal: () => void;
  onOpenBackupModal?: () => void;
  hasArtwork: boolean;
  isAiLoading: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activePreset,
  onOpenGuidelines,
  onOpenAIAdvisor,
  onOpenExportModal,
  onOpenBackupModal,
  hasArtwork,
  isAiLoading,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand & Identity */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-orange-600 flex items-center justify-center text-white font-bold text-lg shadow-sm">
            E
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-stone-900 text-lg tracking-tight">EtsyMockup</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-orange-100 text-orange-800 tracking-wide">
                STUDIO
              </span>
            </div>
            <p className="text-xs text-stone-500 hidden sm:block">
              Penjana Mockup Listing Etsy Rasmi &middot; Saiz {activePreset.width} &times; {activePreset.height}px ({activePreset.ratio})
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Integrity Badge */}
          <div className="hidden lg:flex items-center gap-1.5 text-xs text-emerald-800 bg-emerald-50 px-2.5 py-1.5 rounded-md border border-emerald-200/60 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Integriti Imej Asal Terpelihara</span>
          </div>

          {/* Device Sync & Backup Button */}
          {onOpenBackupModal && (
            <button
              onClick={onOpenBackupModal}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-stone-700 hover:text-stone-900 bg-orange-50/80 hover:bg-orange-100/90 border border-orange-200/70 rounded-lg transition-colors cursor-pointer"
              title="Pindah atau sandarkan pustaka mockup antara iMac dan MacBook"
            >
              <FolderSync className="w-4 h-4 text-orange-600" />
              <span className="hidden sm:inline">Pindah / Sandaran</span>
            </button>
          )}

          {/* Etsy Guide Button */}
          <button
            onClick={onOpenGuidelines}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-stone-700 hover:text-stone-900 bg-stone-100 hover:bg-stone-200/70 rounded-lg transition-colors cursor-pointer"
            title="Lihat Garis Panduan Saiz Listing Etsy"
          >
            <BookOpen className="w-4 h-4 text-orange-600" />
            <span className="hidden sm:inline">Panduan Etsy</span>
          </button>

          {/* AI Advisor Button */}
          <button
            onClick={onOpenAIAdvisor}
            disabled={!hasArtwork || isAiLoading}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              hasArtwork
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm hover:from-amber-600 hover:to-orange-600'
                : 'bg-stone-100 text-stone-400 cursor-not-allowed'
            }`}
            title="Dapatkan Cadangan Pintar AI Berdasarkan Gaya Imej"
          >
            <Sparkles className={`w-4 h-4 ${isAiLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Cadangan AI</span>
          </button>

          {/* Main Download Button */}
          <button
            onClick={onOpenExportModal}
            disabled={!hasArtwork}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg shadow-sm transition-all cursor-pointer ${
              hasArtwork
                ? 'bg-stone-900 hover:bg-stone-800 text-white'
                : 'bg-stone-200 text-stone-400 cursor-not-allowed'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>Muat Turun JPG</span>
          </button>
        </div>
      </div>
    </header>
  );
};
