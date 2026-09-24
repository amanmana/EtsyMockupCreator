import React, { useState } from 'react';
import { X, Plus, Trash2, Tag, AlertCircle, Check, FolderPlus, Layers } from 'lucide-react';
import { CategoryDefinition } from '../types/mockup';

interface ManageCategoriesModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: CategoryDefinition[];
  onAddCategory: (label: string) => { success: boolean; error?: string };
  onDeleteCategory: (categoryId: string) => { success: boolean; error?: string };
  getMockupCountForCategory: (categoryId: string) => number;
}

export const ManageCategoriesModal: React.FC<ManageCategoriesModalProps> = ({
  isOpen,
  onClose,
  categories,
  onAddCategory,
  onDeleteCategory,
  getMockupCountForCategory,
}) => {
  const [newCategoryLabel, setNewCategoryLabel] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmed = newCategoryLabel.trim();
    if (!trimmed) {
      setErrorMessage('Sila masukkan nama kategori.');
      return;
    }

    const res = onAddCategory(trimmed);
    if (!res.success) {
      setErrorMessage(res.error || 'Gagal menambah kategori.');
    } else {
      setNewCategoryLabel('');
      setSuccessMessage(`Kategori "${trimmed}" berjaya ditambah!`);
      setTimeout(() => setSuccessMessage(null), 3000);
    }
  };

  const handleDelete = (categoryId: string, label: string) => {
    setErrorMessage(null);
    setSuccessMessage(null);

    const count = getMockupCountForCategory(categoryId);
    if (count > 0) {
      setErrorMessage(`Kategori "${label}" tidak boleh dipadam kerana mengandungi ${count} mockup. Padam atau alihkan mockup terlebih dahulu.`);
      setConfirmDeleteId(null);
      return;
    }

    const res = onDeleteCategory(categoryId);
    if (!res.success) {
      setErrorMessage(res.error || 'Gagal memadam kategori.');
    } else {
      setSuccessMessage(`Kategori "${label}" berjaya dipadam.`);
      setConfirmDeleteId(null);
      setTimeout(() => setSuccessMessage(null), 3000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 max-w-lg w-full overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center">
              <FolderPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-stone-900">Urus Kategori Mockup</h3>
              <p className="text-[11px] text-stone-500">
                Tambah kategori baru atau padam kategori yang tiada mockup (kosong).
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-200/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status / Alert Messages */}
        {errorMessage && (
          <div className="mx-5 mt-4 p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-800 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div className="flex-1">{errorMessage}</div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-red-500 hover:text-red-700 text-xs font-bold"
            >
              &times;
            </button>
          </div>
        )}

        {successMessage && (
          <div className="mx-5 mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2.5 text-xs text-emerald-800 animate-in fade-in">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <div className="flex-1 font-medium">{successMessage}</div>
          </div>
        )}

        {/* Add Category Form */}
        <div className="p-5 border-b border-stone-100 bg-stone-50/30">
          <label className="block text-xs font-bold text-stone-800 mb-1.5">
            Tambah Kategori Baru:
          </label>
          <form onSubmit={handleAddSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={newCategoryLabel}
                onChange={(e) => setNewCategoryLabel(e.target.value)}
                placeholder="Cth: Aksesori, Botol Air, Selimut..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 bg-white"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah</span>
            </button>
          </form>
        </div>

        {/* Categories List */}
        <div className="p-5 overflow-y-auto flex-1 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-stone-400 uppercase tracking-wider mb-1">
            <span>Senarai Kategori Sedia Ada ({categories.length})</span>
            <span>Status / Bilangan Mockup</span>
          </div>

          {categories.map((cat) => {
            const count = getMockupCountForCategory(cat.id);
            const isEmpty = count === 0;
            const isConfirming = confirmDeleteId === cat.id;

            return (
              <div
                key={cat.id}
                className="flex items-center justify-between p-3 rounded-xl border border-stone-200 hover:border-stone-300 bg-white transition-all shadow-2xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-stone-100 flex items-center justify-center text-stone-600 shrink-0">
                    <Layers className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-stone-800 truncate">{cat.label}</p>
                    <span className="text-[10px] text-stone-400">ID: {cat.id}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  {/* Mockup Count Badge */}
                  {isEmpty ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-stone-100 text-stone-500">
                      0 mockup (Kosong)
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-orange-50 text-orange-700 border border-orange-200/50">
                      {count} mockup
                    </span>
                  )}

                  {/* Delete Action Button */}
                  {isConfirming ? (
                    <div className="flex items-center gap-1.5 animate-in fade-in">
                      <button
                        onClick={() => handleDelete(cat.id, cat.label)}
                        className="px-2 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold hover:bg-red-700 transition-colors cursor-pointer"
                      >
                        Ya, Padam
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2 py-1 rounded-lg bg-stone-100 text-stone-600 text-[11px] hover:bg-stone-200 transition-colors cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!isEmpty}
                      onClick={() => {
                        if (isEmpty) {
                          setConfirmDeleteId(cat.id);
                        } else {
                          setErrorMessage(
                            `Kategori "${cat.label}" tidak boleh dipadam kerana mengandungi ${count} mockup. Anda hanya boleh memadam kategori yang kosong.`
                          );
                        }
                      }}
                      className={`p-1.5 rounded-lg text-xs transition-colors flex items-center gap-1 cursor-pointer ${
                        isEmpty
                          ? 'text-stone-400 hover:text-red-600 hover:bg-red-50'
                          : 'text-stone-300 opacity-40 cursor-not-allowed hover:bg-transparent'
                      }`}
                      title={
                        isEmpty
                          ? `Padam kategori '${cat.label}' (Kategori kosong)`
                          : `Tidak boleh dipadam kerana mengandungi ${count} mockup. Kosongkan mockup dahulu.`
                      }
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-stone-100 bg-stone-50 flex items-center justify-between text-xs text-stone-500">
          <p className="text-[11px] text-stone-500">
            * Syarat: Kategori hanya boleh dipadam jika <strong>tiada sebarang mockup</strong> di dalamnya.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 bg-stone-200 hover:bg-stone-300 text-stone-800 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
