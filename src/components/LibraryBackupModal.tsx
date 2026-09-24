import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Download,
  Upload,
  HardDrive,
  Laptop,
  CheckCircle2,
  AlertCircle,
  FolderSync,
  Layers,
  Sparkles,
  ArrowRight,
  FileJson,
  RefreshCw,
  Info,
  Search,
  CheckSquare,
  Square,
  Trash2,
  Image as ImageIcon,
  Tag,
  Filter,
} from 'lucide-react';
import {
  createLibraryBackupPackage,
  downloadLibraryBackupFile,
  restoreLibraryBackupPackage,
  LibraryBackupPackage,
} from '../utils/artworkStorage';
import { MockupTemplate } from '../types/mockup';

interface LibraryBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLibraryRestored: () => void;
  customMockupsCount: number;
  artworksCount: number;
  categoriesCount: number;
  deletedMockupsCount?: number;
  mockups?: MockupTemplate[];
  onDeleteMockup?: (id: string) => void;
}

export const LibraryBackupModal: React.FC<LibraryBackupModalProps> = ({
  isOpen,
  onClose,
  onLibraryRestored,
  customMockupsCount,
  artworksCount,
  categoriesCount,
  deletedMockupsCount = 0,
  mockups = [],
  onDeleteMockup,
}) => {
  const [activeTab, setActiveTab] = useState<'export' | 'import'>('export');
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');

  // Clipart inclusion toggle - default FALSE as requested by user
  const [includeArtworks, setIncludeArtworks] = useState(false);
  const [downloadStats, setDownloadStats] = useState<{ fileSizeMB: number; mockupsCount: number } | null>(null);

  // Search and filter for mockup selection list
  const [searchFilter, setSearchFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Selected mockups for selective export (IDs)
  // By default, select all custom uploads!
  const [selectedMockupIds, setSelectedMockupIds] = useState<Set<string>>(new Set());

  // File parsing states for import
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedPackage, setParsedPackage] = useState<LibraryBackupPackage | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [restoreSuccessMessage, setRestoreSuccessMessage] = useState<string | null>(null);

  // Separate custom mockups vs built-in templates
  const { customOnly, builtinOnly } = useMemo(() => {
    const custom = mockups.filter((m) => m.isCustomUpload);
    const builtin = mockups.filter((m) => !m.isCustomUpload);
    return { customOnly: custom, builtinOnly: builtin };
  }, [mockups]);

  // Initialize selected mockups: by default, select custom mockups!
  useEffect(() => {
    if (isOpen) {
      setParseError(null);
      setRestoreSuccessMessage(null);
      setSelectedFile(null);
      setParsedPackage(null);
      setDownloadStats(null);

      // Select all custom uploaded mockups by default
      const customIds = new Set(
        mockups.filter((m) => m.isCustomUpload).map((m) => m.id)
      );
      // If there are no custom mockups, select all active mockups
      if (customIds.size > 0) {
        setSelectedMockupIds(customIds);
      } else {
        setSelectedMockupIds(new Set(mockups.map((m) => m.id)));
      }
    }
  }, [isOpen, mockups]);

  // Filtered mockups for interactive checklist
  const filteredMockups = useMemo(() => {
    return mockups.filter((m) => {
      const matchCat = categoryFilter === 'all' || m.category === categoryFilter;
      const q = searchFilter.toLowerCase().trim();
      const matchQuery =
        !q ||
        m.title.toLowerCase().includes(q) ||
        (m.categoryLabel && m.categoryLabel.toLowerCase().includes(q));
      return matchCat && matchQuery;
    });
  }, [mockups, categoryFilter, searchFilter]);

  if (!isOpen) return null;

  const toggleSelectMockup = (id: string) => {
    setSelectedMockupIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    setSelectedMockupIds(new Set(mockups.map((m) => m.id)));
  };

  const handleDeselectAll = () => {
    setSelectedMockupIds(new Set());
  };

  const handleSelectCustomOnly = () => {
    setSelectedMockupIds(new Set(customOnly.map((m) => m.id)));
  };

  const handleDeleteFromList = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Adakah anda pasti mahu memadam mockup ini dari simpanan?')) {
      if (onDeleteMockup) {
        onDeleteMockup(id);
      }
      setSelectedMockupIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  const handleExport = async () => {
    if (selectedMockupIds.size === 0) {
      alert('Sila pilih sekurang-kurangnya 1 mockup untuk dimuat turun.');
      return;
    }

    setIsExporting(true);
    setDownloadStats(null);
    try {
      const stats = await downloadLibraryBackupFile({
        includeArtworks,
        onlyActiveMockups: true,
        selectedMockupIds: Array.from(selectedMockupIds),
        compressImages: true,
      });
      setDownloadStats(stats);
    } catch (err: any) {
      console.error(err);
      alert('Ralat mengeksport fail sandaran: ' + (err?.message || 'Sila cuba lagi'));
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setParseError(null);
    setRestoreSuccessMessage(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const data = JSON.parse(text) as LibraryBackupPackage;

        if (
          !data ||
          typeof data !== 'object' ||
          (!Array.isArray(data.customMockups) && !Array.isArray(data.artworks))
        ) {
          throw new Error('Fail ini bukan fail sandaran sah EtsyMockup Studio (.json).');
        }

        setParsedPackage(data);
      } catch (err: any) {
        console.error(err);
        setParseError(err.message || 'Gagal membaca fail JSON. Sila pastikan fail tidak rosak.');
        setParsedPackage(null);
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmRestore = async () => {
    if (!parsedPackage) return;
    setIsImporting(true);
    setParseError(null);

    try {
      const res = await restoreLibraryBackupPackage(parsedPackage, importMode);
      setRestoreSuccessMessage(res.message);
      onLibraryRestored();
    } catch (err: any) {
      console.error(err);
      setParseError(err.message || 'Gagal memulihkan fail sandaran.');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-stone-200 bg-stone-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-orange-100 flex items-center justify-center text-orange-600">
              <FolderSync className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-stone-900">
                Pindah Pustaka Mockup (iMac &rarr; MacBook)
              </h2>
              <p className="text-[11px] text-stone-500">
                Pilih mockup yang anda guna untuk dipindahkan ke MacBook
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-200/50 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-stone-200 bg-stone-100/50 px-5 pt-2.5 gap-2">
          <button
            onClick={() => setActiveTab('export')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'export'
                ? 'border-orange-600 text-orange-950 font-bold'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>1. Eksport dari iMac ({selectedMockupIds.size} dipilih)</span>
          </button>

          <button
            onClick={() => setActiveTab('import')}
            className={`pb-2.5 px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'import'
                ? 'border-orange-600 text-orange-950 font-bold'
                : 'border-transparent text-stone-500 hover:text-stone-800'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>2. Import di MacBook</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1 text-xs sm:text-sm text-stone-700">
          {activeTab === 'export' ? (
            /* TAB 1: EXPORT (FROM IMAC) */
            <div className="space-y-4">
              {/* Explanation Banner */}
              <div className="p-3 bg-gradient-to-r from-orange-50 to-amber-50 rounded-xl border border-orange-200/80 flex items-start gap-2.5">
                <Laptop className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                <div className="text-xs text-orange-950">
                  <span className="font-bold">Penjelasan Jumlah Mockup:</span>
                  <p className="text-orange-900/80 mt-0.5 leading-relaxed">
                    Jumlah 42 di katalog anda terdiri daripada <strong>{customOnly.length} Mockup Foto Muat Naik Sendiri</strong> dan <strong>{builtinOnly.length} Mockup Asal Sistem</strong>.
                    Pilih mockup yang anda mahu pindahkan di bawah.
                  </p>
                </div>
              </div>

              {/* Statistics Overview */}
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 bg-orange-50/60 rounded-xl border border-orange-200">
                  <div className="text-base font-extrabold text-orange-900">{customOnly.length}</div>
                  <div className="text-[11px] text-orange-700 font-medium">Foto Muat Naik Sendiri</div>
                </div>
                <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-200">
                  <div className="text-base font-extrabold text-stone-700">{builtinOnly.length}</div>
                  <div className="text-[11px] text-stone-500 font-medium">Mockup Asal Sistem</div>
                </div>
                <div className="p-2.5 bg-stone-50 rounded-xl border border-stone-200">
                  <div className="text-base font-extrabold text-emerald-700">{selectedMockupIds.size}</div>
                  <div className="text-[11px] text-emerald-800 font-bold">Dipilih Untuk Muat Turun</div>
                </div>
              </div>

              {/* Mockup Checklist & Selection Tool */}
              <div className="border border-stone-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                {/* Header toolbar */}
                <div className="p-2.5 bg-stone-50 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-stone-800">Senarai Mockup Aktif:</span>
                    <button
                      type="button"
                      onClick={handleSelectCustomOnly}
                      className="px-2 py-0.5 text-[11px] font-bold rounded bg-orange-100 hover:bg-orange-200 text-orange-800 transition-colors cursor-pointer"
                      title="Pilih hanya mockup foto yang anda muat naik sendiri"
                    >
                      Pilih Foto Sendiri Sahaja ({customOnly.length})
                    </button>
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="px-2 py-0.5 text-[11px] font-medium rounded bg-stone-200 hover:bg-stone-300 text-stone-700 transition-colors cursor-pointer"
                    >
                      Pilih Semua
                    </button>
                    <button
                      type="button"
                      onClick={handleDeselectAll}
                      className="px-2 py-0.5 text-[11px] font-medium rounded bg-stone-200 hover:bg-stone-300 text-stone-700 transition-colors cursor-pointer"
                    >
                      Nyahpilih
                    </button>
                  </div>

                  {/* Search input */}
                  <div className="relative w-full sm:w-40">
                    <Search className="w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      placeholder="Cari mockup..."
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                      className="w-full pl-7 pr-2 py-1 text-xs border border-stone-200 rounded-md bg-white focus:outline-none focus:border-stone-400"
                    />
                  </div>
                </div>

                {/* Scrollable list of mockups */}
                <div className="max-h-56 overflow-y-auto divide-y divide-stone-100 p-1">
                  {filteredMockups.length === 0 ? (
                    <div className="p-6 text-center text-xs text-stone-400">
                      Tiada mockup ditemui untuk carian ini.
                    </div>
                  ) : (
                    filteredMockups.map((m) => {
                      const isSelected = selectedMockupIds.has(m.id);
                      return (
                        <div
                          key={m.id}
                          onClick={() => toggleSelectMockup(m.id)}
                          className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                            isSelected ? 'bg-orange-50/60 hover:bg-orange-50' : 'hover:bg-stone-50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {/* Checkbox */}
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectMockup(m.id)}
                              onClick={(e) => e.stopPropagation()}
                              className="w-4 h-4 rounded text-orange-600 border-stone-300 focus:ring-orange-500 cursor-pointer"
                            />

                            {/* Thumbnail */}
                            <div className="w-9 h-9 rounded-md overflow-hidden bg-stone-100 border border-stone-200 shrink-0 flex items-center justify-center">
                              {m.photoUrl ? (
                                <img
                                  src={m.photoUrl}
                                  alt={m.title}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <ImageIcon className="w-4 h-4 text-stone-400" />
                              )}
                            </div>

                            {/* Title & Category Badge */}
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-stone-900 truncate">
                                {m.title}
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[10px] text-stone-500 bg-stone-100 px-1.5 py-0.2 rounded">
                                  {m.categoryLabel || m.category}
                                </span>
                                {m.isCustomUpload ? (
                                  <span className="text-[10px] font-bold text-orange-700 bg-orange-100/80 px-1.5 py-0.2 rounded">
                                    Foto Sendiri
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-stone-400 bg-stone-50 px-1.5 py-0.2 rounded">
                                    Asal Sistem
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Action: Delete mockup if not wanted */}
                          {onDeleteMockup && (
                            <button
                              type="button"
                              onClick={(e) => handleDeleteFromList(m.id, e)}
                              className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors cursor-pointer ml-2"
                              title="Padam terus mockup ini dari simpanan"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Clipart toggle (Default: unchecked / false) */}
              <label className="flex items-center gap-3 p-2.5 bg-stone-50 rounded-lg border border-stone-200 cursor-pointer hover:bg-stone-100/60 transition-colors text-xs">
                <input
                  type="checkbox"
                  checked={includeArtworks}
                  onChange={(e) => setIncludeArtworks(e.target.checked)}
                  className="w-4 h-4 rounded text-orange-600 border-stone-300 focus:ring-orange-500"
                />
                <div>
                  <span className="font-semibold text-stone-800">
                    Sertakan juga {artworksCount} Clipart / Imej ke dalam fail sandaran
                  </span>
                  <p className="text-[11px] text-stone-500">
                    {includeArtworks
                      ? 'Clipart disertakan (saiz fail bertambah).'
                      : '✅ Tanpa Clipart (Disyorkan) — hanya mockup terpilih dimuat turun.'}
                  </p>
                </div>
              </label>

              {/* Download Success Notice */}
              {downloadStats && (
                <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl flex items-center gap-2.5 text-xs text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Berjaya dijana! <strong>{downloadStats.mockupsCount} mockup</strong> dimasukkan.
                    Saiz fail kini hanya <strong>{downloadStats.fileSizeMB} MB</strong> (sangat ringan dan pantas!).
                  </span>
                </div>
              )}

              {/* Main Export Action Button */}
              <div className="pt-1">
                <button
                  onClick={handleExport}
                  disabled={isExporting || selectedMockupIds.size === 0}
                  className={`w-full py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-sm transition-all text-xs sm:text-sm ${
                    selectedMockupIds.size > 0
                      ? 'bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white cursor-pointer'
                      : 'bg-stone-200 text-stone-400 cursor-not-allowed'
                  }`}
                >
                  <Download className={`w-4 h-4 ${isExporting ? 'animate-bounce' : ''}`} />
                  <span>
                    {isExporting
                      ? 'Sedang Memampat & Menjana Fail...'
                      : `⚡ Muat Turun ${selectedMockupIds.size} Mockup Terpilih (.json)`}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            /* TAB 2: IMPORT (ON MACBOOK) */
            <div className="space-y-4">
              {/* Success Alert */}
              {restoreSuccessMessage && (
                <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="text-xs font-bold text-emerald-950">Berjaya Dipulihkan!</h4>
                    <p className="text-xs text-emerald-800 mt-0.5">{restoreSuccessMessage}</p>
                    <button
                      onClick={() => window.location.reload()}
                      className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 transition-colors cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Muat Semula Halaman (Refresh)</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Error Alert */}
              {parseError && (
                <div className="p-4 bg-rose-50 border border-rose-300 rounded-xl flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-rose-950">Ralat Membaca Fail</h4>
                    <p className="text-xs text-rose-800 mt-0.5">{parseError}</p>
                  </div>
                </div>
              )}

              {/* Upload Dropzone */}
              <div>
                <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-2">
                  Pilih Fail Sandaran (.json):
                </label>
                <label className="border-2 border-dashed border-stone-300 hover:border-orange-500 bg-stone-50/50 hover:bg-orange-50/20 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all">
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 mb-2">
                    <FileJson className="w-5 h-5" />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-stone-800">
                    {selectedFile ? selectedFile.name : 'Klik untuk pilih fail sandaran .json'}
                  </span>
                  <span className="text-[11px] text-stone-500 mt-1">
                    {selectedFile
                      ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB`
                      : 'Pilih fail etsymockup-studio-active-mockups-*.json yang anda muat turun dari iMac'}
                  </span>
                </label>
              </div>

              {/* Parsed Package Preview */}
              {parsedPackage && (
                <div className="p-4 bg-stone-50 rounded-xl border border-stone-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-900 uppercase">
                      Kandungan Yang Dikesan Dalam Fail:
                    </span>
                    <span className="text-[11px] font-mono text-stone-500">
                      Tarikh: {new Date(parsedPackage.exportDate).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 bg-white rounded-lg border border-stone-200">
                      <div className="text-base font-bold text-stone-900">
                        {parsedPackage.customMockups?.length || 0}
                      </div>
                      <div className="text-[11px] text-stone-500">Mockup Tersuai</div>
                    </div>
                    <div className="p-2.5 bg-white rounded-lg border border-stone-200">
                      <div className="text-base font-bold text-stone-900">
                        {parsedPackage.artworks?.length || 0}
                      </div>
                      <div className="text-[11px] text-stone-500">Clipart / Seni</div>
                    </div>
                    <div className="p-2.5 bg-white rounded-lg border border-stone-200">
                      <div className="text-base font-bold text-stone-900">
                        {parsedPackage.categories?.length || 0}
                      </div>
                      <div className="text-[11px] text-stone-500">Kategori</div>
                    </div>
                  </div>

                  {/* Mode Selection */}
                  <div className="pt-2">
                    <label className="block text-xs font-bold text-stone-700 mb-2">
                      Pilihan Kaedah Pemulihan:
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setImportMode('merge')}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                          importMode === 'merge'
                            ? 'bg-orange-50 border-orange-500 ring-2 ring-orange-500/20 text-orange-950 font-bold'
                            : 'bg-white border-stone-200 text-stone-700'
                        }`}
                      >
                        <div className="text-xs font-bold">✨ Gabungkan (Disyorkan)</div>
                        <div className="text-[11px] text-stone-500 font-normal mt-0.5 leading-snug">
                          Kekalkan data sedia ada di MacBook dan tambah mockup baru dari fail iMac ini.
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setImportMode('replace')}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                          importMode === 'replace'
                            ? 'bg-rose-50 border-rose-500 ring-2 ring-rose-500/20 text-rose-950 font-bold'
                            : 'bg-white border-stone-200 text-stone-700'
                        }`}
                      >
                        <div className="text-xs font-bold">🔄 Ganti Sepenuhnya</div>
                        <div className="text-[11px] text-stone-500 font-normal mt-0.5 leading-snug">
                          Gantikan pustaka MacBook dengan kandungan fail ini.
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Confirm Restore Button */}
                  <button
                    onClick={handleConfirmRestore}
                    disabled={isImporting}
                    className="w-full mt-2 py-3 px-4 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer text-xs sm:text-sm"
                  >
                    <FolderSync className={`w-4 h-4 ${isImporting ? 'animate-spin' : ''}`} />
                    <span>
                      {isImporting
                        ? 'Sedang Memasukkan Data ke MacBook...'
                        : '🚀 Pulihkan & Muat Masuk Pustaka Sekarang'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-stone-50 border-t border-stone-200 flex items-center justify-between text-xs text-stone-500">
          <div className="flex items-center gap-1.5">
            <HardDrive className="w-3.5 h-3.5 text-stone-400" />
            <span>Penyimpanan selamat peribadi terus di pelayar anda</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg border border-stone-300 hover:bg-stone-200/60 font-semibold text-stone-700 transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
