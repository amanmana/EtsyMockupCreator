import React, { useMemo, useState, useRef } from 'react';
import {
  Sparkles,
  LayoutGrid,
  Frame,
  Shirt,
  Coffee,
  BookOpen,
  Home,
  Check,
  Search,
  Camera,
  UploadCloud,
  Trash2,
  Tag,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  AlertTriangle,
  X,
  Plus,
  FolderPlus,
  Pencil,
  FolderSync,
} from 'lucide-react';
import { MockupCategory, MockupTemplate, UserArtwork, CategoryDefinition } from '../types/mockup';
import { MOCKUP_TEMPLATES } from '../data/mockupTemplates';
import { calculateMockupScore } from '../utils/imageAnalyzer';
import { UploadMockupModal } from './UploadMockupModal';
import { ManageCategoriesModal } from './ManageCategoriesModal';

export const AVAILABLE_CATEGORIES: CategoryDefinition[] = [
  { id: 'drinkware', label: 'Cawan & Dapur' },
  { id: 'apparel', label: 'Pakaian & Beg' },
  { id: 'wall_art', label: 'Seni Dinding' },
  { id: 'home_decor', label: 'Hiasan Rumah' },
  { id: 'stationery', label: 'Alat Tulis' },
];

export const CATEGORY_LABEL_MAP: Record<string, string> = {
  drinkware: 'Cawan & Dapur',
  apparel: 'Pakaian & Beg',
  wall_art: 'Seni Dinding',
  home_decor: 'Hiasan Rumah',
  stationery: 'Alat Tulis',
};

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
    case 'recommended':
      return Sparkles;
    case 'all':
      return LayoutGrid;
    default:
      return Tag;
  }
};

interface MockupSelectorProps {
  selectedMockupId: string;
  onSelectMockup: (mockup: MockupTemplate) => void;
  activeArtwork: UserArtwork | null;
  templates?: MockupTemplate[];
  categories?: CategoryDefinition[];
  onAddCategory?: (label: string) => { success: boolean; error?: string };
  onDeleteCategory?: (categoryId: string) => { success: boolean; error?: string };
  getMockupCountForCategory?: (categoryId: string) => number;
  onUploadCustomMockup?: (file: File, category?: MockupCategory, title?: string) => void;
  onDeleteMockup?: (id: string) => void;
  onChangeMockupCategory?: (id: string, newCategory: MockupCategory) => void;
  onRenameMockup?: (id: string, newTitle: string) => void;
  deletedCount?: number;
  onRestoreDeletedMockups?: () => void;
  onOpenBackupModal?: () => void;
}

export const MockupSelector: React.FC<MockupSelectorProps> = ({
  selectedMockupId,
  onSelectMockup,
  activeArtwork,
  templates,
  categories: categoriesProp,
  onAddCategory,
  onDeleteCategory,
  getMockupCountForCategory,
  onUploadCustomMockup,
  onDeleteMockup,
  onChangeMockupCategory,
  onRenameMockup,
  deletedCount = 0,
  onRestoreDeletedMockups,
  onOpenBackupModal,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<MockupCategory | 'all' | 'recommended'>('drinkware');
  const [searchQuery, setSearchQuery] = useState('');
  const [openCategoryDropdownId, setOpenCategoryDropdownId] = useState<string | null>(null);
  const [pendingUploadFile, setPendingUploadFile] = useState<File | null>(null);
  const [mockupToDelete, setMockupToDelete] = useState<MockupTemplate | null>(null);
  const [lastDeletedTitle, setLastDeletedTitle] = useState<string | null>(null);
  const [isManageCategoriesOpen, setIsManageCategoriesOpen] = useState(false);
  const [editingMockupId, setEditingMockupId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const startRenaming = (mockup: MockupTemplate, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingMockupId(mockup.id);
    setEditingTitle(mockup.title);
  };

  const handleSaveRename = (mockupId: string, e?: React.FormEvent | React.MouseEvent) => {
    e?.stopPropagation();
    e?.preventDefault();
    const trimmed = editingTitle.trim();
    if (trimmed && onRenameMockup) {
      onRenameMockup(mockupId, trimmed);
    }
    setEditingMockupId(null);
  };

  const handleCancelRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingMockupId(null);
  };

  const handleScrollLeft = () => {
    scrollContainerRef.current?.scrollBy({ left: -360, behavior: 'smooth' });
  };

  const handleScrollRight = () => {
    scrollContainerRef.current?.scrollBy({ left: 360, behavior: 'smooth' });
  };

  const baseTemplates = templates || MOCKUP_TEMPLATES;

  const availableCategoriesList = useMemo(() => {
    return categoriesProp && categoriesProp.length > 0 ? categoriesProp : AVAILABLE_CATEGORIES;
  }, [categoriesProp]);

  const categoryLabelMap = useMemo(() => {
    const map: Record<string, string> = { ...CATEGORY_LABEL_MAP };
    availableCategoriesList.forEach((c) => {
      map[c.id] = c.label;
    });
    return map;
  }, [availableCategoriesList]);

  const getMockupCount = (catId: string) => {
    if (getMockupCountForCategory) {
      return getMockupCountForCategory(catId);
    }
    return baseTemplates.filter((t) => t.category === catId).length;
  };

  // Calculate recommendation scores for all templates based on active artwork
  const scoredTemplates = useMemo(() => {
    return baseTemplates.map((tmpl) => {
      const score = activeArtwork ? calculateMockupScore(tmpl, activeArtwork) : 50;
      return {
        ...tmpl,
        score,
      };
    });
  }, [baseTemplates, activeArtwork]);

  // Filter templates
  const filteredTemplates = useMemo(() => {
    let list = [...scoredTemplates];

    // Filter by category
    if (selectedCategory === 'recommended') {
      list.sort((a, b) => b.score - a.score);
    } else if (selectedCategory !== 'all') {
      list = list.filter((t) => t.category === selectedCategory);
      list.sort((a, b) => b.score - a.score);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.bestFor.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    }

    return list;
  }, [scoredTemplates, selectedCategory, searchQuery]);

  const categoriesTabs = useMemo(() => {
    const list = availableCategoriesList.map((cat) => ({
      id: cat.id,
      label: cat.label,
      icon: getCategoryIcon(cat.id),
    }));

    return [
      ...list,
      { id: 'recommended', label: 'Cadangan Pintar', icon: Sparkles },
      { id: 'all', label: 'Semua', icon: LayoutGrid },
    ];
  }, [availableCategoriesList]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPendingUploadFile(file);
      e.target.value = '';
    }
  };

  const handleConfirmUpload = (file: File, title: string, category: MockupCategory) => {
    if (onUploadCustomMockup) {
      onUploadCustomMockup(file, category, title);
    }
    setPendingUploadFile(null);
  };

  // Resolve default category for modal upload based on active tab
  const uploadInitialCategory: MockupCategory =
    selectedCategory !== 'all' && selectedCategory !== 'recommended'
      ? selectedCategory
      : (availableCategoriesList[0]?.id || 'drinkware');

  return (
    <div className="bg-white rounded-xl border border-stone-200 p-4 shadow-xs" onClick={() => setOpenCategoryDropdownId(null)}>
      {/* Upload Mockup Modal with Category Setup */}
      <UploadMockupModal
        isOpen={!!pendingUploadFile}
        file={pendingUploadFile}
        initialCategory={uploadInitialCategory}
        categories={availableCategoriesList}
        onClose={() => setPendingUploadFile(null)}
        onSave={handleConfirmUpload}
      />

      {/* Manage / Add Categories Modal */}
      <ManageCategoriesModal
        isOpen={isManageCategoriesOpen}
        onClose={() => setIsManageCategoriesOpen(false)}
        categories={availableCategoriesList}
        onAddCategory={onAddCategory || (() => ({ success: false, error: 'Fungsi tambah kategori tidak tersedia' }))}
        onDeleteCategory={onDeleteCategory || (() => ({ success: false, error: 'Fungsi padam kategori tidak tersedia' }))}
        getMockupCountForCategory={getMockupCount}
      />

      {/* Hidden file input for uploading custom photo mockups */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/jpg"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-2 py-0.5 rounded-md bg-stone-900 text-white text-[10px] font-bold tracking-wide uppercase">
            Langkah 2
          </span>
          <div className="flex items-center gap-1.5">
            <Camera className="w-4 h-4 text-orange-600" />
            <h3 className="text-sm font-semibold text-stone-900">Katalog Mockup (Pilih Mockup)</h3>
          </div>
          {activeArtwork && (
            <span className="text-xs text-stone-500 hidden md:inline">
              &middot; Padanan {activeArtwork.name}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Restore Deleted Mockups Button (if any) */}
          {deletedCount > 0 && onRestoreDeletedMockups && (
            <button
              onClick={onRestoreDeletedMockups}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors cursor-pointer"
              title="Pulihkan semua mockup yang telah dipadam"
            >
              <RotateCcw className="w-3.5 h-3.5 text-stone-500" />
              <span>Pulihkan ({deletedCount})</span>
            </button>
          )}

          {/* Manage Categories Button */}
          <button
            type="button"
            onClick={() => setIsManageCategoriesOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 transition-colors cursor-pointer shadow-2xs"
            title="Urus kategori: Tambah atau padam kategori kosong"
          >
            <FolderPlus className="w-3.5 h-3.5 text-stone-500" />
            <span>Urus Kategori</span>
          </button>

          {/* Backup / Device Transfer Button */}
          {onOpenBackupModal && (
            <button
              type="button"
              onClick={onOpenBackupModal}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg bg-orange-50 hover:bg-orange-100 border border-orange-200/80 text-orange-800 transition-colors cursor-pointer shadow-2xs"
              title="Pindah atau sandarkan mockup ke peranti lain (contoh: dari iMac ke MacBook)"
            >
              <FolderSync className="w-3.5 h-3.5 text-orange-600" />
              <span>Pindah / Sandaran</span>
            </button>
          )}

          {/* Custom Photo Mockup Upload Button */}
          {onUploadCustomMockup && (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg bg-orange-50 border border-orange-200 text-orange-700 hover:bg-orange-100 transition-colors cursor-pointer shadow-2xs"
              title="Muat naik fail foto mockup anda sendiri dan tetapkan kategori"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>+ Muat Naik Foto Sendiri</span>
            </button>
          )}

          {/* Search Input */}
          <div className="relative w-full sm:w-44">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              placeholder="Cari mockup..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1 text-xs border border-stone-200 rounded-md focus:outline-none focus:border-stone-400 bg-stone-50"
            />
          </div>
        </div>
      </div>

      {/* Category Tabs & Horizontal Navigation Controls */}
      <div className="flex items-center justify-between gap-2 pb-2 mb-3">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-thin flex-1 pr-2">
          {categoriesTabs.map((cat) => {
            const Icon = cat.icon;
            const isActive = selectedCategory === cat.id;
            const isSpecialTab = cat.id === 'all' || cat.id === 'recommended';
            const count = !isSpecialTab ? getMockupCount(cat.id) : null;
            const isEmpty = count === 0;

            return (
              <div key={cat.id} className="relative group shrink-0 flex items-center">
                <button
                  type="button"
                  onClick={() => setSelectedCategory(cat.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-stone-900 text-white shadow-xs'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200/70 hover:text-stone-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{cat.label}</span>
                  {count !== null && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ml-0.5 ${
                        isActive
                          ? 'bg-stone-700 text-stone-200'
                          : isEmpty
                          ? 'bg-stone-200 text-stone-500'
                          : 'bg-orange-100 text-orange-700'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>

                {/* If category is empty (0 mockup), allow direct deletion from tab */}
                {!isSpecialTab && isEmpty && onDeleteCategory && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (
                        window.confirm(
                          `Adakah anda pasti mahu memadamkan kategori "${cat.label}"? (Kategori ini kosong / 0 mockup)`
                        )
                      ) {
                        const res = onDeleteCategory(cat.id);
                        if (!res.success) {
                          alert(res.error);
                        } else if (selectedCategory === cat.id) {
                          setSelectedCategory('all');
                        }
                      }
                    }}
                    className="ml-0.5 p-1 rounded-md text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                    title={`Kategori '${cat.label}' kosong (0 mockup). Klik untuk padam.`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}

          {/* Button + Kategori */}
          <button
            type="button"
            onClick={() => setIsManageCategoriesOpen(true)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border border-dashed border-stone-300 hover:border-orange-500 bg-stone-50 hover:bg-orange-50 text-stone-600 hover:text-orange-700 transition-colors cursor-pointer shrink-0 shadow-2xs"
            title="Tambah atau urus kategori mockup"
          >
            <Plus className="w-3.5 h-3.5 text-orange-600" />
            <span>+ Kategori</span>
          </button>
        </div>

        {/* Left & Right Scroll Arrows */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleScrollLeft}
            className="p-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-600 transition-colors shadow-2xs cursor-pointer"
            title="Skrol ke kiri"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleScrollRight}
            className="p-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-600 transition-colors shadow-2xs cursor-pointer"
            title="Skrol ke kanan"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Horizontal Mockups Track */}
      <div
        ref={scrollContainerRef}
        className="flex gap-3 overflow-x-auto pb-3 pt-1 scrollbar-thin items-stretch scroll-smooth"
      >
        {/* Upload Custom Mockup Card */}
        {onUploadCustomMockup && (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="shrink-0 w-48 sm:w-52 rounded-xl border-2 border-dashed border-orange-200 hover:border-orange-400 bg-orange-50/30 hover:bg-orange-50/70 p-3.5 text-center flex flex-col items-center justify-center cursor-pointer transition-all group min-h-[190px]"
          >
            <div className="w-9 h-9 rounded-full bg-white shadow-2xs border border-orange-200 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform text-orange-600">
              <UploadCloud className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold text-stone-900 group-hover:text-orange-950">
              Muat Naik Foto Mockup Sendiri
            </h4>
            <p className="text-[11px] text-stone-500 mt-1 max-w-[200px] leading-relaxed">
              Gunakan imej foto anda (seperti tote1.png, bunny5.jpeg, cawan)
            </p>
          </div>
        )}

        {filteredTemplates.map((mockup) => {
          const isSelected = selectedMockupId === mockup.id;
          const isHighMatch = mockup.score >= 75;

          return (
            <div
              key={mockup.id}
              onClick={() => onSelectMockup(mockup)}
              className={`shrink-0 w-48 sm:w-52 relative rounded-xl border p-2.5 text-left transition-all cursor-pointer flex flex-col justify-between group ${
                isSelected
                  ? 'border-orange-500 bg-orange-50/40 ring-2 ring-orange-500/20 shadow-xs'
                  : 'border-stone-200 hover:border-stone-300 bg-white hover:shadow-xs'
              }`}
            >
              <div>
                {/* Photo Preview Thumbnail */}
                {mockup.photoUrl ? (
                  <div className="relative w-full h-24 rounded-lg overflow-hidden mb-2 bg-stone-100 border border-stone-200/50">
                    <img
                      src={mockup.photoUrl}
                      alt={mockup.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />

                    {/* Top Right Actions: Badges & Delete Button */}
                    <div className="absolute top-1.5 right-1.5 flex items-center gap-1 z-10" onClick={(e) => e.stopPropagation()}>
                      {mockup.isCustomUpload && (
                        <span className="px-1.5 py-0.5 rounded bg-orange-600 text-[9px] font-bold text-white shadow-2xs">
                          Tersimpan
                        </span>
                      )}
                      {onDeleteMockup && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMockupToDelete(mockup);
                          }}
                          className="p-1.5 rounded-lg bg-red-600/90 hover:bg-red-600 text-white shadow-2xs transition-all hover:scale-110 cursor-pointer"
                          title={`Padam mockup "${mockup.title}"`}
                        >
                          <Trash2 className="w-3 h-3 text-white" />
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  // Top right delete button for procedural/non-photo templates
                  onDeleteMockup && (
                    <div className="flex justify-end mb-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMockupToDelete(mockup);
                        }}
                        className="p-1 rounded hover:bg-red-50 text-stone-400 hover:text-red-600 transition-colors cursor-pointer"
                        title={`Padam mockup "${mockup.title}"`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )
                )}

                {editingMockupId === mockup.id ? (
                  <form
                    onSubmit={(e) => handleSaveRename(mockup.id, e)}
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-1 mb-1.5"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setEditingMockupId(null);
                      }}
                      className="flex-1 px-1.5 py-0.5 text-xs font-semibold border border-orange-400 rounded focus:outline-none focus:ring-1 focus:ring-orange-500 bg-white"
                      placeholder="Nama mockup..."
                    />
                    <button
                      type="submit"
                      className="p-1 rounded bg-orange-600 text-white hover:bg-orange-700 transition-colors cursor-pointer shrink-0"
                      title="Simpan nama baru"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelRename}
                      className="p-1 rounded bg-stone-100 text-stone-600 hover:bg-stone-200 transition-colors cursor-pointer shrink-0"
                      title="Batal"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-start justify-between gap-1 mb-1 group/title">
                    <div className="flex items-center gap-1.5 flex-1 min-w-0">
                      <h4
                        className="text-xs font-semibold text-stone-900 group-hover:text-orange-950 truncate"
                        title={mockup.title}
                      >
                        {mockup.title}
                      </h4>
                      {onRenameMockup && (
                        <button
                          type="button"
                          onClick={(e) => startRenaming(mockup, e)}
                          className="p-0.5 rounded text-stone-400 hover:text-orange-600 hover:bg-orange-50 transition-colors opacity-60 group-hover/title:opacity-100 cursor-pointer shrink-0"
                          title="Tukar nama mockup ini"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    {isSelected && (
                      <span className="w-4 h-4 rounded-full bg-orange-600 text-white flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                )}

                <p className="text-[11px] text-stone-500 line-clamp-2 mb-2 leading-relaxed">
                  {mockup.description}
                </p>
              </div>

              {/* Card Footer: Interactive Category Selector & Match Score */}
              <div className="pt-2 border-t border-stone-100 flex items-center justify-between text-[10px] text-stone-500">
                {/* SET MOCKUP TO CATEGORY DROPDOWN */}
                <div className="relative" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() =>
                      setOpenCategoryDropdownId(openCategoryDropdownId === mockup.id ? null : mockup.id)
                    }
                    className="flex items-center gap-1 text-[10px] font-semibold text-stone-700 hover:text-orange-700 bg-stone-100 hover:bg-orange-50 px-2 py-0.5 rounded border border-stone-200 hover:border-orange-300 transition-all cursor-pointer shadow-2xs"
                    title="Klik untuk tetapkan atau tukar kategori mockup ini"
                  >
                    <Tag className="w-2.5 h-2.5 text-stone-400" />
                    <span>{mockup.categoryLabel || categoryLabelMap[mockup.category] || mockup.category}</span>
                    <ChevronDown className="w-2.5 h-2.5 text-stone-400" />
                  </button>

                  {/* Category Selection Dropdown Menu */}
                  {openCategoryDropdownId === mockup.id && (
                    <div className="absolute bottom-full left-0 mb-1 z-40 w-44 bg-white rounded-lg shadow-xl border border-stone-200 py-1 text-xs animate-in fade-in">
                      <div className="px-2.5 py-1 text-[9px] font-bold text-stone-400 uppercase tracking-wider border-b border-stone-100">
                        Tetapkan Kategori:
                      </div>
                      <div className="max-h-44 overflow-y-auto">
                        {availableCategoriesList.map((cat) => {
                          const isCurrent = mockup.category === cat.id;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => {
                                onChangeMockupCategory?.(mockup.id, cat.id);
                                setOpenCategoryDropdownId(null);
                              }}
                              className={`w-full text-left px-2.5 py-1.5 flex items-center justify-between text-xs hover:bg-orange-50 hover:text-orange-950 transition-colors cursor-pointer ${
                                isCurrent ? 'font-bold text-orange-600 bg-orange-50/50' : 'text-stone-700'
                              }`}
                            >
                              <span>{cat.label}</span>
                              {isCurrent && <Check className="w-3 h-3 text-orange-600" />}
                            </button>
                          );
                        })}
                      </div>

                      {/* Quick link to manage or add categories */}
                      <button
                        type="button"
                        onClick={() => {
                          setOpenCategoryDropdownId(null);
                          setIsManageCategoriesOpen(true);
                        }}
                        className="w-full text-left px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-orange-600 hover:bg-orange-50 border-t border-stone-100 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>+ Urus / Tambah Kategori...</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {activeArtwork && (
                    <span
                      className={`font-semibold ${
                        isHighMatch ? 'text-emerald-700' : 'text-stone-600'
                      }`}
                    >
                      {mockup.score}% Padan
                    </span>
                  )}
                  <span className="text-stone-300">&middot;</span>
                  <span>{mockup.aspectRatioType === 'portrait' ? '3:4' : mockup.aspectRatioType === 'landscape' ? '16:9' : '1:1'}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* IN-APP CONFIRMATION MODAL FOR DELETING MOCKUP (RELIABLE IN ALL BROWSERS/IFRAMES) */}
      {mockupToDelete && (
        <div
          className="fixed inset-0 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150"
          onClick={(e) => {
            e.stopPropagation();
            setMockupToDelete(null);
          }}
        >
          <div
            className="bg-white rounded-2xl p-5 max-w-sm w-full shadow-2xl border border-stone-200 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">Padam Mockup Ini?</h3>
                  <p className="text-[11px] text-stone-500">Katalog anda akan dikemaskini serta-merta.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMockupToDelete(null)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {mockupToDelete.photoUrl && (
              <div className="w-full h-28 rounded-xl overflow-hidden my-3 border border-stone-200 bg-stone-100 relative">
                <img
                  src={mockupToDelete.photoUrl}
                  alt={mockupToDelete.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[10px] font-medium text-white">
                  {mockupToDelete.categoryLabel || CATEGORY_LABEL_MAP[mockupToDelete.category] || mockupToDelete.category}
                </div>
              </div>
            )}

            <div className="bg-stone-50 p-3 rounded-xl border border-stone-200/80 mb-4">
              <p className="text-xs font-bold text-stone-900">{mockupToDelete.title}</p>
              <p className="text-[11px] text-stone-500 mt-1 line-clamp-2 leading-relaxed">{mockupToDelete.description}</p>
            </div>

            <p className="text-[11px] text-stone-500 mb-4 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>Anda sentiasa boleh memulihkan mockup ini kemudian melalui butang "Pulihkan".</span>
            </p>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setMockupToDelete(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-100 border border-stone-200 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteMockup) {
                    const title = mockupToDelete.title;
                    onDeleteMockup(mockupToDelete.id);
                    setLastDeletedTitle(title);
                    setTimeout(() => setLastDeletedTitle(null), 7000);
                  }
                  setMockupToDelete(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-700 shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Ya, Padam Mockup</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING RESTORE / UNDO NOTIFICATION TOAST */}
      {lastDeletedTitle && onRestoreDeletedMockups && (
        <div className="fixed bottom-5 right-5 z-50 bg-stone-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-stone-700 flex items-center gap-3 animate-in slide-in-from-bottom-5">
          <div className="text-xs">
            <span className="font-semibold text-stone-100">"{lastDeletedTitle}"</span> telah dipadam.
          </div>
          <button
            type="button"
            onClick={() => {
              onRestoreDeletedMockups();
              setLastDeletedTitle(null);
            }}
            className="px-2.5 py-1 rounded-lg text-xs font-bold text-orange-400 hover:text-white bg-stone-800 hover:bg-stone-700 border border-stone-600 transition-colors cursor-pointer flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Pulihkan</span>
          </button>
          <button
            type="button"
            onClick={() => setLastDeletedTitle(null)}
            className="text-stone-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
