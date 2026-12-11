import React from 'react';
import { Sparkles, BookOpen, Download, FolderSync, Film, LayoutGrid } from 'lucide-react';
import { EtsyPreset } from '../types/mockup';

interface HeaderProps {
  activePreset: EtsyPreset;
  activeView: 'studio' | 'video';
  onChangeView: (view: 'studio' | 'video') => void;
  savedMockupsCount?: number;
  onOpenGuidelines: () => void;
  onOpenAIAdvisor: () => void;
  onOpenExportModal: () => void;
  onOpenBackupModal?: () => void;
  hasArtwork: boolean;
  isAiLoading: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activePreset,
  activeView,
  onChangeView,
  savedMockupsCount = 0,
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
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Primary View Switcher: Studio Mockup vs Buat Video */}
          <div className="flex items-center bg-stone-100 p-1 rounded-xl border border-stone-200">
            <button
              type="button"
              onClick={() => onChangeView('studio')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeView === 'studio'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
              title="Halaman Studio Mockup"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-orange-600" />
              <span className="hidden md:inline">Studio Mockup</span>
            </button>

            <button
              type="button"
              onClick={() => onChangeView('video')}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeView === 'video'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'text-stone-700 hover:text-stone-900'
              }`}
              title="Halaman khas untuk hasilkan video slideshow MP4 bagi listing Etsy"
            >
              <Film className={`w-3.5 h-3.5 ${activeView === 'video' ? 'text-white' : 'text-orange-600'}`} />
              <span>Buat Video</span>
              {savedMockupsCount > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                    activeView === 'video'
                      ? 'bg-orange-800/70 text-white'
                      : 'bg-orange-100 text-orange-800'
                  }`}
                >
                  {savedMockupsCount}
                </span>
              )}
            </button>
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
