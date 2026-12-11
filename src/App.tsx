import React, { useState, useEffect, useMemo } from 'react';
import { Header } from './components/Header';
import { ArtworkUploader } from './components/ArtworkUploader';
import { TransformControls } from './components/TransformControls';
import { MockupSelector } from './components/MockupSelector';
import { MockupCanvasView } from './components/MockupCanvasView';
import { EtsyGuideModal } from './components/EtsyGuideModal';
import { AIAdvisorModal } from './components/AIAdvisorModal';
import { ExportModal } from './components/ExportModal';
import { LibraryBackupModal } from './components/LibraryBackupModal';
import { VideoCreatorPage } from './components/VideoCreatorPage';
import {
  UserArtwork,
  MockupTemplate,
  MockupCategory,
  ArtworkTransform,
  EtsyPreset,
  AIAnalysisResult,
  PlacedClipart,
  CategoryDefinition,
} from './types/mockup';
import { ClipartPickerModal } from './components/ClipartPickerModal';
import { MOCKUP_TEMPLATES } from './data/mockupTemplates';
import { ETSY_PRESETS } from './utils/etsyGuidelines';
import { SAMPLE_ARTWORKS, SampleArtworkDef } from './data/sampleArtworks';
import { analyzeLocalArtwork, calculateMockupScore } from './utils/imageAnalyzer';
import {
  saveArtworkToStorage,
  loadSavedArtworks,
  deleteSavedArtwork,
  saveCustomMockupToStorage,
  loadSavedCustomMockups,
  deleteSavedCustomMockup,
  updateSavedCustomMockupCategory,
  updateSavedCustomMockupTitle,
  getDeletedMockupIds,
  saveDeletedMockupId,
  restoreAllDeletedMockups,
  getMockupCategoryOverrides,
  saveMockupCategoryOverride,
  getMockupTitleOverrides,
  saveMockupTitleOverride,
  getActiveMockupId,
  saveActiveMockupId,
  SavedBatchMockupRecord,
  loadSavedBatchMockups,
  saveBatchMockupToStorage,
  deleteSavedBatchMockup,
  clearAllSavedBatchMockups,
  downloadBatchMockupsAsZip,
} from './utils/artworkStorage';
import { CATEGORY_LABEL_MAP } from './components/MockupSelector';
import { matchArtworkFromRenderedImage } from './utils/artworkMatcher';

const createPlacedClipart = (art: UserArtwork, count: number): PlacedClipart => ({
  id: `clipart_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
  artworkId: art.id,
  name: art.name,
  dataUrl: art.dataUrl,
  width: art.width,
  height: art.height,
  hasTransparency: art.hasTransparency,
  transform: {
    scale: count === 0 ? 1.0 : 0.65,
    rotation: 0,
    offsetX: count === 0 ? 0 : ((count % 3) * 35 - 35),
    offsetY: count === 0 ? 0 : ((count % 3) * 35 - 35),
    fitMode: count === 0 ? 'fit' : 'custom',
    flipHorizontal: false,
    brightness: 100,
    contrast: 100,
    opacity: 100,
    blendMode: 'source-over',
  },
  visible: true,
});

// Persistent mockup categories storage
const DEFAULT_CATEGORIES: CategoryDefinition[] = [
  { id: 'drinkware', label: 'Cawan & Dapur', isDefault: true },
  { id: 'apparel', label: 'Pakaian & Beg', isDefault: true },
  { id: 'wall_art', label: 'Seni Dinding', isDefault: true },
  { id: 'home_decor', label: 'Hiasan Rumah', isDefault: true },
  { id: 'stationery', label: 'Alat Tulis', isDefault: true },
];

const getStoredCategories = (): CategoryDefinition[] => {
  try {
    const raw = localStorage.getItem('custom_mockup_categories_v2');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to load stored categories', e);
  }
  return DEFAULT_CATEGORIES;
};

const saveStoredCategories = (cats: CategoryDefinition[]) => {
  try {
    localStorage.setItem('custom_mockup_categories_v2', JSON.stringify(cats));
  } catch (e) {
    console.error('Failed to save categories', e);
  }
};

export default function App() {
  // Artworks state
  const [artworks, setArtworks] = useState<UserArtwork[]>([]);
  const [activeArtwork, setActiveArtwork] = useState<UserArtwork | null>(null);

  // User mockup categories state (persisted)
  const [categories, setCategories] = useState<CategoryDefinition[]>(() => getStoredCategories());

  // Active mockup template state (persisted across sessions)
  const [selectedMockup, setSelectedMockup] = useState<MockupTemplate>(() => {
    const savedActiveId = getActiveMockupId();
    if (savedActiveId) {
      const found = MOCKUP_TEMPLATES.find((m) => m.id === savedActiveId);
      if (found) return found;
    }
    return MOCKUP_TEMPLATES[0];
  });
  const [customMockups, setCustomMockups] = useState<MockupTemplate[]>([]);

  const handleSelectMockup = (mockup: MockupTemplate) => {
    setSelectedMockup(mockup);
    saveActiveMockupId(mockup.id);
    setActiveBatchItemId(null);
  };

  // Persistent deleted mockups & category/title overrides
  const [deletedMockupIds, setDeletedMockupIds] = useState<string[]>(() => getDeletedMockupIds());
  const [mockupCategoryOverrides, setMockupCategoryOverrides] = useState<
    Record<string, { category: MockupCategory; categoryLabel: string }>
  >(() => getMockupCategoryOverrides());
  const [mockupTitleOverrides, setMockupTitleOverrides] = useState<Record<string, string>>(() =>
    getMockupTitleOverrides()
  );

  // Combined active templates with category/title overrides and deleted items filtered out
  const combinedTemplates = useMemo(() => {
    const all = [...customMockups, ...MOCKUP_TEMPLATES];
    return all
      .filter((tmpl) => !deletedMockupIds.includes(tmpl.id))
      .map((tmpl) => {
        let updated = { ...tmpl };
        const catOverride = mockupCategoryOverrides[tmpl.id];
        if (catOverride) {
          updated.category = catOverride.category;
          updated.categoryLabel = catOverride.categoryLabel;
        }
        const titleOverride = mockupTitleOverrides[tmpl.id];
        if (titleOverride) {
          updated.title = titleOverride;
        }
        return updated;
      });
  }, [customMockups, deletedMockupIds, mockupCategoryOverrides, mockupTitleOverrides]);

  // Category management handlers
  const handleAddCategory = (label: string): { success: boolean; error?: string } => {
    const cleanLabel = label.trim();
    if (!cleanLabel) {
      return { success: false, error: 'Sila masukkan nama kategori.' };
    }
    const exists = categories.some((c) => c.label.toLowerCase() === cleanLabel.toLowerCase());
    if (exists) {
      return { success: false, error: `Kategori "${cleanLabel}" sudah wujud.` };
    }

    const slug = cleanLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const baseId = slug || `cat_${Date.now()}`;
    const uniqueId = categories.some((c) => c.id === baseId) ? `${baseId}_${Date.now()}` : baseId;

    const newCat: CategoryDefinition = {
      id: uniqueId,
      label: cleanLabel,
      isDefault: false,
    };
    const nextCategories = [...categories, newCat];
    setCategories(nextCategories);
    saveStoredCategories(nextCategories);
    return { success: true };
  };

  const handleDeleteCategory = (categoryId: string): { success: boolean; error?: string } => {
    // Check if category has any mockups
    const mockupsInCategory = combinedTemplates.filter((t) => t.category === categoryId);
    if (mockupsInCategory.length > 0) {
      return {
        success: false,
        error: `Kategori tidak boleh dipadam kerana mengandungi ${mockupsInCategory.length} mockup. Sila padam atau alihkan semua mockup di dalam kategori ini terlebih dahulu.`,
      };
    }

    const nextCategories = categories.filter((c) => c.id !== categoryId);
    setCategories(nextCategories);
    saveStoredCategories(nextCategories);
    return { success: true };
  };

  const getMockupCountForCategory = (categoryId: string): number => {
    return combinedTemplates.filter((t) => t.category === categoryId).length;
  };

  const handleUploadCustomMockup = (
    file: File,
    category: MockupCategory = 'drinkware',
    customTitle?: string
  ) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      const img = new Image();
      img.onload = async () => {
        const foundCat = categories.find((c) => c.id === category);
        const label = foundCat ? foundCat.label : (CATEGORY_LABEL_MAP as Record<string, string>)[category] || category;
        const newMockup: MockupTemplate = {
          id: `custom_mockup_${Date.now()}`,
          title: customTitle || file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
          category,
          categoryLabel: label,
          description: `Mockup foto sebenar anda (${img.naturalWidth} × ${img.naturalHeight}px) kategori ${label}.`,
          aspectRatioType: 'flexible',
          idealArtworkRatio: 1.0,
          bestFor: 'Grafik clipart, perkataan & cetakan peribadi',
          tags: ['foto sebenar', 'tersuai', label.toLowerCase()],
          sceneStyle: 'Fotografi Sebenar',
          canvasWidth: 2700,
          canvasHeight: 2025,
          isRealPhoto: true,
          isCustomUpload: true,
          photoUrl: dataUrl,
          blendMode: 'multiply',
          artworkOpacity: 0.96,
          placement: {
            x: 750,
            y: 600,
            width: 1200,
            height: 1100,
            shape: 'rect',
          },
          renderSceneBackground: (ctx, w, h) => {
            ctx.fillStyle = '#f5f3ef';
            ctx.fillRect(0, 0, w, h);
          },
        };

        setCustomMockups((prev) => [newMockup, ...prev]);
        handleSelectMockup(newMockup);
        // Persist custom mockup photo to IndexedDB
        await saveCustomMockupToStorage(newMockup);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleDeleteMockup = async (id: string) => {
    // If it is custom mockup, remove from custom list and delete from IndexedDB
    const isCustom = customMockups.some((m) => m.id === id);
    if (isCustom) {
      setCustomMockups((prev) => prev.filter((m) => m.id !== id));
      await deleteSavedCustomMockup(id);
    }

    // Mark as deleted in storage so it persists across sessions
    setDeletedMockupIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    saveDeletedMockupId(id);

    // If currently selected mockup is deleted, pick the next available mockup
    if (selectedMockup.id === id) {
      const remaining = combinedTemplates.filter((m: MockupTemplate) => m.id !== id);
      if (remaining.length > 0) {
        handleSelectMockup(remaining[0]);
      } else {
        handleSelectMockup(MOCKUP_TEMPLATES[0]);
      }
    }
  };

  const handleRestoreDeletedMockups = () => {
    restoreAllDeletedMockups();
    setDeletedMockupIds([]);
  };

  const handleChangeMockupCategory = async (id: string, newCategory: MockupCategory) => {
    const foundCat = categories.find((c) => c.id === newCategory);
    const label = foundCat ? foundCat.label : (CATEGORY_LABEL_MAP as Record<string, string>)[newCategory] || newCategory;

    // If custom mockup, update in IndexedDB
    const isCustom = customMockups.some((m) => m.id === id);
    if (isCustom) {
      setCustomMockups((prev) =>
        prev.map((m) => (m.id === id ? { ...m, category: newCategory, categoryLabel: label } : m))
      );
      await updateSavedCustomMockupCategory(id, newCategory, label);
    }

    // Save persistent category override
    saveMockupCategoryOverride(id, newCategory, label);
    setMockupCategoryOverrides((prev) => ({
      ...prev,
      [id]: { category: newCategory, categoryLabel: label },
    }));

    // If currently selected, update selectedMockup state
    if (selectedMockup.id === id) {
      setSelectedMockup((prev) => ({
        ...prev,
        category: newCategory,
        categoryLabel: label,
      }));
    }
  };

  const handleRenameMockup = async (id: string, newTitle: string) => {
    const trimmed = newTitle.trim();
    if (!trimmed) return;

    // If custom mockup, update in IndexedDB
    const isCustom = customMockups.some((m) => m.id === id);
    if (isCustom) {
      setCustomMockups((prev) =>
        prev.map((m) => (m.id === id ? { ...m, title: trimmed } : m))
      );
      await updateSavedCustomMockupTitle(id, trimmed);
    }

    // Save persistent title override
    saveMockupTitleOverride(id, trimmed);
    setMockupTitleOverrides((prev) => ({
      ...prev,
      [id]: trimmed,
    }));

    // If currently selected, update selectedMockup state
    if (selectedMockup.id === id) {
      setSelectedMockup((prev) => ({
        ...prev,
        title: trimmed,
      }));
    }
  };

  // Transform controls state (rescale, rotate, offset, lighting)
  const [transform, setTransform] = useState<ArtworkTransform>({
    scale: 1.0,
    rotation: 0,
    offsetX: 0,
    offsetY: 0,
    fitMode: 'fit',
    flipHorizontal: false,
    brightness: 100,
    contrast: 100,
    opacity: 100,
    blendMode: 'source-over',
  });

  // Multi-clipart support: array of placed cliparts on the current mockup
  const [placedCliparts, setPlacedCliparts] = useState<PlacedClipart[]>([]);
  const [selectedClipartId, setSelectedClipartId] = useState<string | null>(null);
  const [isClipartPickerOpen, setIsClipartPickerOpen] = useState(false);

  // Active clipart currently selected for individual adjustments
  const activeClipart = useMemo(() => {
    return placedCliparts.find((c) => c.id === selectedClipartId) || placedCliparts[0] || null;
  }, [placedCliparts, selectedClipartId]);

  // Current active transform strictly bound to the active clipart
  const activeTransform = activeClipart ? activeClipart.transform : transform;

  // Etsy dimensions preset (default to Etsy recommended 4:3 2700x2025)
  const [activePreset, setActivePreset] = useState<EtsyPreset>(ETSY_PRESETS[0]);

  // Saved Batch Mockups (Koleksi Mockup Siap untuk Muat Turun ZIP)
  const [savedBatchMockups, setSavedBatchMockups] = useState<SavedBatchMockupRecord[]>([]);
  const [activeBatchItemId, setActiveBatchItemId] = useState<string | null>(null);

  const activeBatchItem = useMemo(
    () => savedBatchMockups.find((m) => m.id === activeBatchItemId) || null,
    [savedBatchMockups, activeBatchItemId]
  );

  // Active view: 'studio' (Mockup Creator) vs 'video' (Etsy Video Creator)
  const [activeView, setActiveView] = useState<'studio' | 'video'>('studio');

  // Modals state
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isAIOpen, setIsAIOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isBackupOpen, setIsBackupOpen] = useState(false);

  // Batch queue handlers
  const handleSaveBatchMockup = async (item: SavedBatchMockupRecord) => {
    setSavedBatchMockups((prev) => {
      const exists = prev.some((x) => x.id === item.id);
      if (exists) {
        return prev.map((x) => (x.id === item.id ? item : x));
      }
      return [item, ...prev];
    });
    setActiveBatchItemId(item.id);
    await saveBatchMockupToStorage(item);
  };

  const handleSelectBatchMockup = (item: SavedBatchMockupRecord) => {
    setActiveBatchItemId(item.id);

    // 1. Switch to mockup template
    const foundMockup =
      combinedTemplates.find((m) => m.id === item.mockupId) ||
      MOCKUP_TEMPLATES.find((m) => m.id === item.mockupId);
    if (foundMockup) {
      setSelectedMockup(foundMockup);
      saveActiveMockupId(foundMockup.id);
    }

    // 2. Preset ratio
    const targetRatio = item.presetRatio || item.ratio;
    if (targetRatio) {
      const foundPreset = ETSY_PRESETS.find((p) => p.ratio === targetRatio);
      if (foundPreset) {
        setActivePreset(foundPreset);
      }
    }

    // 3. Restore placed cliparts and transform
    if (item.placedCliparts && item.placedCliparts.length > 0) {
      setPlacedCliparts(item.placedCliparts);
      setSelectedClipartId(item.placedCliparts[0]?.id || null);
      if (item.transform) {
        setTransform(item.transform);
      } else if (item.placedCliparts[0]?.transform) {
        setTransform(item.placedCliparts[0].transform);
      }
      const firstArt = artworks.find((a) => a.id === item.placedCliparts![0].artworkId);
      if (firstArt) {
        setActiveArtwork(firstArt);
      }
    } else {
      // Legacy item where placedCliparts was not saved in record:
      // 1. Clear placedCliparts temporarily so canvas instantly paints the exact snapshot (item.dataUrl)
      //    without showing the wrong active artwork on top of it.
      setPlacedCliparts([]);
      setSelectedClipartId(null);

      // 2. Intelligently match which artwork from the user's library was in this mockup snapshot
      matchArtworkFromRenderedImage(item.dataUrl, artworks).then((matchedArt) => {
        if (!matchedArt) return;
        // Verify user is still focused on this batch item
        setActiveBatchItemId((currentId) => {
          if (currentId === item.id) {
            const recovered = createPlacedClipart(matchedArt, 0);
            if (item.transform) {
              recovered.transform = { ...item.transform };
              setTransform(item.transform);
            }
            setPlacedCliparts([recovered]);
            setSelectedClipartId(recovered.id);
            setActiveArtwork(matchedArt);

            // Persist the matched clipart record to IndexedDB so it's permanently upgraded
            const updatedItem: SavedBatchMockupRecord = {
              ...item,
              placedCliparts: [recovered],
              transform: recovered.transform,
            };
            saveBatchMockupToStorage(updatedItem);
            setSavedBatchMockups((prev) =>
              prev.map((x) => (x.id === item.id ? updatedItem : x))
            );
          }
          return currentId;
        });
      });
    }
  };

  const handleDeleteBatchMockup = async (id: string) => {
    setSavedBatchMockups((prev) => prev.filter((x) => x.id !== id));
    if (activeBatchItemId === id) {
      setActiveBatchItemId(null);
    }
    await deleteSavedBatchMockup(id);
  };

  const handleClearBatchMockups = async () => {
    setSavedBatchMockups([]);
    setActiveBatchItemId(null);
    await clearAllSavedBatchMockups();
  };

  const handleClearActiveBatchSelection = () => {
    setActiveBatchItemId(null);
  };

  const handleDownloadBatchZip = async () => {
    if (savedBatchMockups.length === 0) return;
    await downloadBatchMockupsAsZip(savedBatchMockups);
  };

  // Callback after restoring library backup from multi-device transfer
  const handleLibraryRestored = async () => {
    try {
      const [savedMockups, savedArtworks, savedBatch] = await Promise.all([
        loadSavedCustomMockups(),
        loadSavedArtworks(),
        loadSavedBatchMockups(),
      ]);

      setCustomMockups(savedMockups);
      setArtworks(savedArtworks);
      setSavedBatchMockups(savedBatch || []);
      setCategories(getStoredCategories());
      setDeletedMockupIds(getDeletedMockupIds());
      setMockupCategoryOverrides(getMockupCategoryOverrides());
      setMockupTitleOverrides(getMockupTitleOverrides());

      if (savedMockups.length > 0) {
        setSelectedMockup(savedMockups[0]);
        saveActiveMockupId(savedMockups[0].id);
      }
      if (savedArtworks.length > 0) {
        setActiveArtwork(savedArtworks[0]);
        const first = createPlacedClipart(savedArtworks[0], 0);
        setPlacedCliparts([first]);
        setSelectedClipartId(first.id);
        setTransform(first.transform);
      }
    } catch (err) {
      console.error('Ralat menyelaraskan semula pustaka:', err);
    }
  };

  // AI state
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisResult | null>(null);

  // Load saved artworks & custom mockups from IndexedDB on initial mount
  useEffect(() => {
    const initApp = async () => {
      try {
        // 1. Load saved custom mockups from previous sessions
        const savedMockups = await loadSavedCustomMockups();
        if (savedMockups.length > 0) {
          setCustomMockups(savedMockups);
          const savedActiveId = getActiveMockupId();
          if (savedActiveId) {
            const foundCustom = savedMockups.find((m) => m.id === savedActiveId);
            if (foundCustom) {
              setSelectedMockup(foundCustom);
            }
          }
        }

        // 2. Load saved artworks from previous sessions
        const savedArtworks = await loadSavedArtworks();
        if (savedArtworks.length > 0) {
          setArtworks(savedArtworks);
          setActiveArtwork(savedArtworks[0]);
          const first = createPlacedClipart(savedArtworks[0], 0);
          setPlacedCliparts([first]);
          setSelectedClipartId(first.id);
          setTransform(first.transform);
        } else {
          // If no saved artworks yet, load default sample
          const defaultSample = SAMPLE_ARTWORKS[0];
          const analyzed = await analyzeLocalArtwork(defaultSample.dataUrl, defaultSample.name);
          setArtworks([analyzed]);
          setActiveArtwork(analyzed);
          const first = createPlacedClipart(analyzed, 0);
          setPlacedCliparts([first]);
          setSelectedClipartId(first.id);
          setTransform(first.transform);
        }

        // 3. Load saved batch mockups from previous sessions
        const savedBatch = await loadSavedBatchMockups();
        if (savedBatch && savedBatch.length > 0) {
          setSavedBatchMockups(savedBatch);
        }
      } catch (err) {
        console.error('Gagal memuatkan data sesi terdahulu:', err);
      }
    };

    initApp();
  }, []);

  // When active artwork changes from gallery, maintain the user's chosen mockup intact on canvas!
  const handleSelectArtwork = (art: UserArtwork) => {
    setActiveArtwork(art);

    // If artwork is already in placed cliparts, select that layer
    const existing = placedCliparts.find((c) => c.artworkId === art.id);
    if (existing) {
      setSelectedClipartId(existing.id);
      setTransform(existing.transform);
    } else if (placedCliparts.length <= 1) {
      const first = createPlacedClipart(art, 0);
      setPlacedCliparts([first]);
      setSelectedClipartId(first.id);
      setTransform(first.transform);
    } else {
      const newClipart = createPlacedClipart(art, placedCliparts.length);
      setPlacedCliparts((prev) => [...prev, newClipart]);
      setSelectedClipartId(newClipart.id);
      setTransform(newClipart.transform);
    }
    // Clear previous AI analysis for new image
    setAiAnalysis(null);
  };

  // Add an artwork as an additional clipart to current mockup
  const handleAddClipartToMockup = (art: UserArtwork) => {
    const newClipart = createPlacedClipart(art, placedCliparts.length);
    setPlacedCliparts((prev) => [...prev, newClipart]);
    setSelectedClipartId(newClipart.id);
    setTransform(newClipart.transform);
    setActiveArtwork(art);
  };

  // Adjust transform for currently selected clipart
  const handleTransformChange = (updated: ArtworkTransform) => {
    setTransform(updated);
    if (selectedClipartId) {
      setPlacedCliparts((prev) =>
        prev.map((c) => (c.id === selectedClipartId ? { ...c, transform: updated } : c))
      );
    }
  };

  // Select a specific clipart layer for individual adjustments (or null to deselect and hide bounding box)
  const handleSelectClipart = (id: string | null) => {
    setSelectedClipartId(id);
    if (!id) return;
    const found = placedCliparts.find((c) => c.id === id);
    if (found) {
      setTransform(found.transform);
      const matchedArtwork = artworks.find((a) => a.id === found.artworkId);
      if (matchedArtwork) {
        setActiveArtwork(matchedArtwork);
      }
    }
  };

  // Keyboard shortcut: Delete/Backspace deletes selected clipart, Escape deselects
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      if (
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.tagName === 'SELECT' ||
          activeEl.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedClipartId) {
          e.preventDefault();
          handleRemoveClipart(selectedClipartId);
        }
      } else if (e.key === 'Escape') {
        setSelectedClipartId(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedClipartId, placedCliparts]);

  // Duplicate a clipart layer
  const handleDuplicateClipart = (id: string) => {
    const target = placedCliparts.find((c) => c.id === id);
    if (!target) return;
    const duplicate: PlacedClipart = {
      ...target,
      id: `clipart_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: `${target.name} (Salinan)`,
      transform: {
        ...target.transform,
        offsetX: target.transform.offsetX + 25,
        offsetY: target.transform.offsetY + 25,
      },
    };
    setPlacedCliparts((prev) => [...prev, duplicate]);
    setSelectedClipartId(duplicate.id);
    setTransform(duplicate.transform);
  };

  // Remove a clipart layer from current mockup
  const handleRemoveClipart = (id: string) => {
    const remaining = placedCliparts.filter((c) => c.id !== id);
    setPlacedCliparts(remaining);
    if (remaining.length === 0) {
      setSelectedClipartId(null);
      setActiveArtwork(null);
    } else if (selectedClipartId === id) {
      const next = remaining[remaining.length - 1];
      setSelectedClipartId(next.id);
      setTransform(next.transform);
      const related = artworks.find((a) => a.id === next.artworkId);
      if (related) setActiveArtwork(related);
    }
  };

  // Reorder clipart layers (z-index)
  const handleReorderCliparts = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= placedCliparts.length) return;
    setPlacedCliparts((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  // Toggle visibility of a specific clipart
  const handleToggleClipartVisibility = (id: string) => {
    setPlacedCliparts((prev) =>
      prev.map((c) => (c.id === id ? { ...c, visible: c.visible === false ? true : false } : c))
    );
  };

  // Toggle horizontal flip for a specific clipart layer
  const handleToggleClipartFlip = (id: string) => {
    setPlacedCliparts((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              transform: {
                ...c.transform,
                flipHorizontal: !c.transform.flipHorizontal,
              },
            }
          : c
      )
    );
    if (selectedClipartId === id || (!selectedClipartId && placedCliparts[0]?.id === id)) {
      setTransform((prev) => ({
        ...prev,
        flipHorizontal: !prev.flipHorizontal,
      }));
    }
  };

  const handleAddArtworks = async (newArts: UserArtwork[]) => {
    setArtworks((prev) => [...newArts, ...prev]);
    if (newArts.length > 0) {
      const newest = newArts[0];
      setActiveArtwork(newest);
      // Place the newly dragged/uploaded artwork directly onto the CURRENT mockup without altering selectedMockup
      if (placedCliparts.length === 0) {
        const first = createPlacedClipart(newest, 0);
        setPlacedCliparts([first]);
        setSelectedClipartId(first.id);
        setTransform(first.transform);
      } else {
        const nextClipart = createPlacedClipart(newest, placedCliparts.length);
        setPlacedCliparts((prev) => [...prev, nextClipart]);
        setSelectedClipartId(nextClipart.id);
        setTransform(nextClipart.transform);
      }
      setAiAnalysis(null);
    }
    // Persist all newly uploaded artworks to IndexedDB
    for (const art of newArts) {
      await saveArtworkToStorage(art);
    }
  };

  const handleRemoveArtwork = async (id: string) => {
    const remaining = artworks.filter((a) => a.id !== id);
    setArtworks(remaining);

    // Also remove from placedCliparts
    setPlacedCliparts((prev) => prev.filter((c) => c.artworkId !== id));

    if (activeArtwork?.id === id) {
      if (remaining.length > 0) {
        handleSelectArtwork(remaining[0]);
      } else {
        setActiveArtwork(null);
        setSelectedClipartId(null);
      }
    }
    // Delete from IndexedDB
    await deleteSavedArtwork(id);
  };

  const handleLoadSample = async (sample: SampleArtworkDef) => {
    try {
      const analyzed = await analyzeLocalArtwork(sample.dataUrl, sample.name);
      // Check if already in artworks
      const exists = artworks.find((a) => a.name === sample.name);
      if (exists) {
        handleSelectArtwork(exists);
      } else {
        setArtworks((prev) => [analyzed, ...prev]);
        handleSelectArtwork(analyzed);
        await saveArtworkToStorage(analyzed);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Run AI Analysis via Gemini endpoint
  const handleRunAIAnalysis = async () => {
    if (!activeArtwork) return;
    setIsAiLoading(true);
    setIsAIOpen(true);

    try {
      const response = await fetch('/api/analyze-artwork', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: activeArtwork.dataUrl,
          filename: activeArtwork.name,
          dimensions: {
            width: activeArtwork.width,
            height: activeArtwork.height,
          },
        }),
      });

      const resData = await response.json();

      if (resData.success && resData.data) {
        setAiAnalysis(resData.data);
      } else {
        // Fallback heuristic analysis if API key is not present or offline
        const isPortrait = activeArtwork.orientation === 'portrait';
        const isTrans = activeArtwork.hasTransparency;

        const fallbackAnalysis: AIAnalysisResult = {
          artworkStyle: isTrans ? 'Vektor Grafik & Ilustrasi Moden' : 'Cetakan Seni Digital & Lukisan Estetik',
          recommendedCategories: isTrans ? ['apparel', 'drinkware'] : ['wall_art', 'stationery'],
          primaryRecommendation: {
            category: isTrans ? 'apparel' : 'wall_art',
            mockupId: isTrans ? 'apparel_tshirt_flatlay' : isPortrait ? 'scandi_oak_living' : 'boho_bedroom_square',
            mockupTitle: isTrans
              ? 'T-Shirt Kapas Premium (Flat Lay)'
              : isPortrait
              ? 'Bingkai Kayu Oak Skandinavia'
              : 'Bingkai Kayu Segi Empat Boho',
            reasoning: isTrans
              ? 'Grafik berlatar belakang lutsinar (PNG) menghasilkan kadar klik paling tinggi apabila dipaparkan pada fabrik baju dan cawan seramik di Etsy.'
              : 'Karya seni berbentuk segi empat/menegak sangat laris dalam kategori Hiasan Rumah Etsy apabila dipaparkan dalam bingkai kayu estetik dengan elemen alam.',
          },
          etsyListingTips: [
            'Gunakan nisbah 4:3 (2700x2025 px) untuk foto listing pertama anda supaya tidak terpotong pada hasil carian Etsy.',
            'Pastikan objek utama berada di zon selamat tengah 80% kerana aplikasi mudah alih Etsy memotong thumbnail carian ke bentuk 1:1.',
            'Sediakan sekurang-kurangnya 5 variasi mockup (sudut dekat, ruang tamu, variasi saiz) untuk meningkatkan keyakinan pembeli.',
          ],
          suggestedTags: [
            'etsy wall art',
            'digital print',
            'aesthetic home decor',
            'minimalist design',
            'printable art',
            'instant download',
          ],
        };
        setAiAnalysis(fallbackAnalysis);
      }
    } catch (err) {
      console.error('Ralat AI:', err);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleApplyRecommendedMockup = (mockupId: string) => {
    const found = combinedTemplates.find((m) => m.id === mockupId) || MOCKUP_TEMPLATES.find((m) => m.id === mockupId);
    if (found) {
      handleSelectMockup(found);
    }
  };

  return (
    <div className="min-h-screen bg-stone-100/60 text-stone-900 flex flex-col font-sans">
      {/* Top Header Navigation */}
      <Header
        activePreset={activePreset}
        activeView={activeView}
        onChangeView={setActiveView}
        savedMockupsCount={savedBatchMockups.length}
        onOpenGuidelines={() => setIsGuideOpen(true)}
        onOpenAIAdvisor={handleRunAIAnalysis}
        onOpenExportModal={() => setIsExportOpen(true)}
        onOpenBackupModal={() => setIsBackupOpen(true)}
        hasArtwork={!!activeArtwork}
        isAiLoading={isAiLoading}
      />

      {/* Main Studio Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {activeView === 'video' ? (
          <VideoCreatorPage
            savedBatchMockups={savedBatchMockups}
            onBackToStudio={() => setActiveView('studio')}
          />
        ) : (
          <>
            {/* Langkah 1: Upload Zone & Clipart Gallery (Horizontal) */}
        <section>
          <ArtworkUploader
            artworks={artworks}
            activeArtwork={activeArtwork}
            onSelectArtwork={handleSelectArtwork}
            onAddArtworks={handleAddArtworks}
            onRemoveArtwork={handleRemoveArtwork}
            onLoadSample={handleLoadSample}
            onAddClipartToMockup={handleAddClipartToMockup}
          />
        </section>

        {/* Langkah 2: Horizontal Mockup Catalog (Directly Below Clipart Gallery) */}
        <section>
          <MockupSelector
            selectedMockupId={selectedMockup.id}
            onSelectMockup={handleSelectMockup}
            activeArtwork={activeArtwork}
            templates={combinedTemplates}
            categories={categories}
            onAddCategory={handleAddCategory}
            onDeleteCategory={handleDeleteCategory}
            getMockupCountForCategory={getMockupCountForCategory}
            onUploadCustomMockup={handleUploadCustomMockup}
            onDeleteMockup={handleDeleteMockup}
            onChangeMockupCategory={handleChangeMockupCategory}
            onRenameMockup={handleRenameMockup}
            deletedCount={deletedMockupIds.length}
            onRestoreDeletedMockups={handleRestoreDeletedMockups}
            onOpenBackupModal={() => setIsBackupOpen(true)}
          />
        </section>

        {/* 2-Column Split: Clipart Transform & Layer Controls (Left) vs Canvas Preview & Download (Right) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Non-destructive Transform & Layer Controls (Langkah 3) */}
          <div className="lg:col-span-5 space-y-6 order-2 lg:order-1">
            <TransformControls
              transform={activeTransform}
              onChange={handleTransformChange}
              disabled={!activeArtwork && placedCliparts.length === 0}
              activeArtwork={activeArtwork}
              placedCliparts={placedCliparts}
              selectedClipartId={selectedClipartId}
              onSelectClipart={handleSelectClipart}
              onDuplicateClipart={handleDuplicateClipart}
              onRemoveClipart={handleRemoveClipart}
              onReorderCliparts={handleReorderCliparts}
              onToggleClipartVisibility={handleToggleClipartVisibility}
              onOpenClipartPicker={() => setIsClipartPickerOpen(true)}
              onToggleClipartFlip={handleToggleClipartFlip}
            />
          </div>

          {/* Right Column: Live Mockup Canvas Stage (Langkah 4: Pratonton & Muat Turun JPG) */}
          <div className="lg:col-span-7 order-1 lg:order-2 sticky top-20">
            <MockupCanvasView
              mockup={selectedMockup}
              artwork={activeArtwork}
              transform={activeTransform}
              onTransformChange={handleTransformChange}
              activePreset={activePreset}
              onSelectPreset={setActivePreset}
              onOpenGuidelines={() => setIsGuideOpen(true)}
              onOpenAIAdvisor={handleRunAIAnalysis}
              placedCliparts={placedCliparts}
              selectedClipartId={selectedClipartId}
              onSelectClipart={handleSelectClipart}
              onRemoveClipart={handleRemoveClipart}
              savedBatchMockups={savedBatchMockups}
              onSaveBatchMockup={handleSaveBatchMockup}
              onDeleteBatchMockup={handleDeleteBatchMockup}
              onClearBatchMockups={handleClearBatchMockups}
              onDownloadBatchZip={handleDownloadBatchZip}
              activeBatchItemId={activeBatchItemId}
              onSelectBatchMockup={handleSelectBatchMockup}
              onClearActiveBatchSelection={handleClearActiveBatchSelection}
              fallbackPreviewUrl={activeBatchItem?.dataUrl || null}
              onOpenVideoCreator={() => setActiveView('video')}
            />
          </div>
        </section>
          </>
        )}
      </main>

      {/* Footer Info */}
      <footer className="border-t border-stone-200 bg-white py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <p>
            &copy; 2026 EtsyMockup Studio &middot; Direka khas untuk penjual Etsy mengikut garis panduan rasmi resolusi 2000px+ &amp; nisbah 4:3.
          </p>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsGuideOpen(true)}
              className="hover:text-stone-900 transition-colors cursor-pointer"
            >
              Panduan Saiz Etsy
            </button>
            <span aria-hidden="true">&middot;</span>
            <button
              onClick={() => setIsExportOpen(true)}
              className="hover:text-stone-900 transition-colors cursor-pointer"
            >
              Format Muat Turun JPG
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <EtsyGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        activePreset={activePreset}
        onSelectPreset={setActivePreset}
      />

      <AIAdvisorModal
        isOpen={isAIOpen}
        onClose={() => setIsAIOpen(false)}
        isLoading={isAiLoading}
        artwork={activeArtwork}
        analysis={aiAnalysis}
        onApplyRecommendedMockup={handleApplyRecommendedMockup}
        onRefreshAI={handleRunAIAnalysis}
      />

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        mockup={selectedMockup}
        artwork={activeArtwork}
        transform={activeTransform}
        activePreset={activePreset}
        onSelectPreset={setActivePreset}
        placedCliparts={placedCliparts}
        savedBatchMockups={savedBatchMockups}
        onDownloadBatchZip={handleDownloadBatchZip}
      />

      <ClipartPickerModal
        isOpen={isClipartPickerOpen}
        onClose={() => setIsClipartPickerOpen(false)}
        artworks={artworks}
        onSelectAndAdd={handleAddClipartToMockup}
        onAddNewArtworks={handleAddArtworks}
      />

      {/* Multi-Device Transfer & Library Backup / Restore Modal */}
      <LibraryBackupModal
        isOpen={isBackupOpen}
        onClose={() => setIsBackupOpen(false)}
        onLibraryRestored={handleLibraryRestored}
        customMockupsCount={customMockups.length}
        artworksCount={artworks.length}
        categoriesCount={categories.length}
        deletedMockupsCount={deletedMockupIds.length}
        mockups={combinedTemplates}
        onDeleteMockup={handleDeleteMockup}
      />
    </div>
  );
}
