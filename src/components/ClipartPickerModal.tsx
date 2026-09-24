import React, { useRef } from 'react';
import { X, Plus, Layers, Upload, Check } from 'lucide-react';
import { UserArtwork } from '../types/mockup';
import { analyzeLocalArtwork } from '../utils/imageAnalyzer';

interface ClipartPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  artworks: UserArtwork[];
  onSelectAndAdd: (artwork: UserArtwork) => void;
  onAddNewArtworks: (newArtworks: UserArtwork[]) => void;
}

export const ClipartPickerModal: React.FC<ClipartPickerModalProps> = ({
  isOpen,
  onClose,
  artworks,
  onSelectAndAdd,
  onAddNewArtworks,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const files = e.target.files;
    const newArts: UserArtwork[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith('image/')) continue;
      try {
        const analyzed = await analyzeLocalArtwork(file, file.name);
        newArts.push(analyzed);
      } catch (err) {
        console.error('Ralat muat naik clipart:', err);
      }
    }

    if (newArts.length > 0) {
      onAddNewArtworks(newArts);
      // Automatically add the first one as clipart to mockup
      onSelectAndAdd(newArts[0]);
      onClose();
    }
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-stone-200 overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-stone-100 flex items-center justify-between bg-stone-50/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center text-orange-600">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900">Tambah Clipart Ke Mockup</h3>
              <p className="text-xs text-stone-500">
                Pilih daripada galeri anda atau muat naik fail gambar baru
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4 scrollbar-thin">
          {/* Upload Button Box */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-stone-300 hover:border-orange-500 hover:bg-orange-50/40 rounded-xl p-4 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-1.5"
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              onChange={handleFileInput}
              className="hidden"
            />
            <div className="w-9 h-9 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center">
              <Upload className="w-4 h-4" />
            </div>
            <span className="text-xs font-bold text-stone-800">
              Muat Naik Fail Clipart Baru (PNG / SVG disyorkan)
            </span>
            <span className="text-[11px] text-stone-500">
              Imej berlatar lutsinar (transparent) amat sesuai untuk digabungkan
            </span>
          </div>

          {/* Existing Gallery Grid */}
          <div>
            <h4 className="text-xs font-bold text-stone-700 uppercase tracking-wider mb-2.5">
              Pilih Dari Galeri Tersimpan ({artworks.length})
            </h4>

            {artworks.length === 0 ? (
              <p className="text-xs text-stone-400 italic py-4 text-center">
                Tiada gambar tersimpan dalam galeri. Sila muat naik clipart baru di atas.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {artworks.map((art) => (
                  <div
                    key={art.id}
                    onClick={() => {
                      onSelectAndAdd(art);
                      onClose();
                    }}
                    className="p-2.5 rounded-xl border border-stone-200 hover:border-orange-500 hover:shadow-md bg-stone-50/50 hover:bg-white transition-all cursor-pointer group flex flex-col text-left"
                  >
                    <div className="w-full aspect-square rounded-lg bg-stone-100 overflow-hidden flex items-center justify-center mb-2 relative">
                      <img
                        src={art.dataUrl}
                        alt={art.name}
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-orange-600/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <div className="bg-orange-600 text-white rounded-full p-1 shadow-xs">
                          <Plus className="w-4 h-4" />
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-stone-800 truncate" title={art.name}>
                      {art.name}
                    </span>
                    <span className="text-[10px] text-stone-400">
                      {art.width}&times;{art.height}
                    </span>
                    <button
                      className="mt-2 w-full py-1 text-center text-[10px] font-bold text-orange-600 bg-orange-50 group-hover:bg-orange-600 group-hover:text-white rounded transition-colors"
                    >
                      + Letak Pada Mockup
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-stone-100 bg-stone-50 flex items-center justify-between text-xs text-stone-500">
          <span>Setiap clipart boleh diselaraskan saiz & putaran secara bebas.</span>
          <button
            onClick={onClose}
            className="px-3 py-1.5 bg-stone-200 hover:bg-stone-300 text-stone-700 font-medium rounded-lg transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
