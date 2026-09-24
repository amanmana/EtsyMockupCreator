import React, { useState, useEffect } from 'react';
import { X, UploadCloud, Shirt, Coffee, Frame, Home, BookOpen, Check, Tag } from 'lucide-react';
import { MockupCategory, CategoryDefinition } from '../types/mockup';

interface UploadMockupModalProps {
  isOpen: boolean;
  file: File | null;
  initialCategory: MockupCategory;
  categories?: CategoryDefinition[];
  onClose: () => void;
  onSave: (file: File, title: string, category: MockupCategory) => void;
}

const DEFAULT_CATEGORY_OPTIONS: { id: MockupCategory; label: string }[] = [
  { id: 'drinkware', label: 'Cawan & Dapur' },
  { id: 'apparel', label: 'Pakaian & Beg' },
  { id: 'wall_art', label: 'Seni Dinding' },
  { id: 'home_decor', label: 'Hiasan Rumah' },
  { id: 'stationery', label: 'Alat Tulis' },
];

const getCategoryIcon = (id: string) => {
  switch (id) {
    case 'drinkware':
      return Coffee;
    case 'apparel':
      return Shirt;
    case 'wall_art':
      return Frame;
    case 'home_decor':
      return Home;
    case 'stationery':
      return BookOpen;
    default:
      return Tag;
  }
};

export const UploadMockupModal: React.FC<UploadMockupModalProps> = ({
  isOpen,
  file,
  initialCategory,
  categories,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MockupCategory>(initialCategory);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const categoryOptions = categories && categories.length > 0 ? categories : DEFAULT_CATEGORY_OPTIONS;

  useEffect(() => {
    if (file) {
      const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      setTitle(cleanTitle);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      setCategory(initialCategory);

      return () => {
        URL.revokeObjectURL(url);
      };
    } else {
      setPreviewUrl(null);
    }
  }, [file, initialCategory]);

  if (!isOpen || !file) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave(file, title.trim(), category);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50/60">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center">
              <UploadCloud className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-stone-900">Tetapkan Mockup Baru</h3>
              <p className="text-[11px] text-stone-500">Pilih kategori yang sesuai untuk foto mockup anda</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-stone-200/60 text-stone-400 hover:text-stone-700 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="p-5 space-y-4">
          {/* Photo Preview */}
          {previewUrl && (
            <div className="relative w-full h-40 rounded-xl overflow-hidden bg-stone-100 border border-stone-200 flex items-center justify-center">
              <img src={previewUrl} alt="Preview" className="w-full h-full object-contain" />
              <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-mono">
                {file.name}
              </span>
            </div>
          )}

          {/* Title Input */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Tajuk / Nama Mockup:
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Cth: Cawan Kopi Seramik Putih"
              required
              className="w-full px-3 py-2 text-xs border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 bg-white"
            />
          </div>

          {/* Category Selector */}
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1.5">
              Tetapkan Kategori (Set to Category):
            </label>
            <div className="grid grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
              {categoryOptions.map((cat) => {
                const Icon = getCategoryIcon(cat.id);
                const isSelected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-orange-500 bg-orange-50/70 text-orange-950 font-semibold ring-1 ring-orange-500/30 shadow-xs'
                        : 'border-stone-200 bg-stone-50/50 hover:bg-stone-100 text-stone-700'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                        isSelected ? 'bg-orange-600 text-white' : 'bg-stone-200 text-stone-600'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs truncate">{cat.label}</p>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-orange-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-stone-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-stone-600 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              Simpan &amp; Masukkan ke Katalog
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
