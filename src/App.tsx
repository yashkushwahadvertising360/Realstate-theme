import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Magnet,
  Redo2,
  RefreshCw,
  Shuffle,
  SlidersHorizontal,
  Undo2,
  ZoomIn,
} from 'lucide-react';
import { CanvasStage } from './components/CanvasStage';
import { ExportModal } from './components/ExportModal';
import { LeftStudioPanel, LeftTabId } from './components/LeftStudioPanel';
import { RightInspectorPanel } from './components/RightInspectorPanel';
import {
  COLOR_PALETTES,
  FONT_PAIRINGS,
  PLATFORM_PRESETS,
  SAMPLE_LISTINGS,
} from './data/presets';
import {
  CanvasElement,
  ColorTheme,
  FadeMode,
  FontPairing,
  PlatformId,
  PropertyDetails,
  SavedDraft,
  TemplateId,
  TemplateVariantPreset,
  UploadedAsset,
} from './types/studio';
import { getCatalogPresetAt } from './utils/catalogEngine';
import {
  applyStyleToElements,
  buildTemplateElements,
  LayoutVariation,
  pickRandomCatalogPreset,
  pickRandomItem,
  reflowElementsProportionally,
  syncElementsWithProperty,
} from './utils/templates';

const INITIAL_PRESET = getCatalogPresetAt(0);
const STORAGE_DRAFTS_KEY = 'keystone_studio_drafts_v1';
const STORAGE_ASSETS_KEY = 'keystone_studio_assets_v1';

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });

export default function App() {
  const [activeLeftTab, setActiveLeftTab] = useState<LeftTabId>('templates');
  const [platformId, setPlatformId] = useState<PlatformId>('ig-square');
  const [activeCatalogId, setActiveCatalogId] = useState<string>(INITIAL_PRESET.id);
  const [fadeFilter, setFadeFilter] = useState<'all' | FadeMode>('all');
  const [templateId, setTemplateId] = useState<TemplateId>(INITIAL_PRESET.templateId);
  const [theme, setTheme] = useState<ColorTheme>(INITIAL_PRESET.theme);
  const [fontPairing, setFontPairing] = useState<FontPairing>(INITIAL_PRESET.fontPairing);
  const [variation, setVariation] = useState<LayoutVariation>({
    flipHorizontal: INITIAL_PRESET.flipHorizontal,
    cornerRadius: INITIAL_PRESET.cornerRadius,
    fadeMode: INITIAL_PRESET.fadeMode,
    borderScale: INITIAL_PRESET.borderScale,
    scrimBoost: INITIAL_PRESET.scrimBoost,
    textAlignOverride: INITIAL_PRESET.textAlignOverride,
  });
  const [property, setProperty] = useState<PropertyDetails>(SAMPLE_LISTINGS[0]);

  const currentPlatform = useMemo(
    () => PLATFORM_PRESETS.find((p) => p.id === platformId) || PLATFORM_PRESETS[0],
    [platformId]
  );

  const [elements, setElements] = useState<CanvasElement[]>(() =>
    buildTemplateElements(
      INITIAL_PRESET.templateId,
      PLATFORM_PRESETS[0],
      SAMPLE_LISTINGS[0],
      INITIAL_PRESET.theme,
      INITIAL_PRESET.fontPairing,
      {
        flipHorizontal: INITIAL_PRESET.flipHorizontal,
        cornerRadius: INITIAL_PRESET.cornerRadius,
        fadeMode: INITIAL_PRESET.fadeMode,
        borderScale: INITIAL_PRESET.borderScale,
        scrimBoost: INITIAL_PRESET.scrimBoost,
        textAlignOverride: INITIAL_PRESET.textAlignOverride,
      }
    )
  );

  const [historyPast, setHistoryPast] = useState<CanvasElement[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<CanvasElement[][]>([]);
  const [hasManualEdits, setHasManualEdits] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoomMode, setZoomMode] = useState<'fit' | number>('fit');
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);
  const [mobileDrawer, setMobileDrawer] = useState<'left' | 'right' | null>(null);

  const [uploadedAssets, setUploadedAssets] = useState<UploadedAsset[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_ASSETS_KEY);
      return raw ? (JSON.parse(raw) as UploadedAsset[]) : [];
    } catch {
      return [];
    }
  });

  const [savedDrafts, setSavedDrafts] = useState<SavedDraft[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_DRAFTS_KEY);
      return raw ? (JSON.parse(raw) as SavedDraft[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ASSETS_KEY, JSON.stringify(uploadedAssets));
    } catch {
      // Ignore storage quota overflow for large uploaded images
    }
  }, [uploadedAssets]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_DRAFTS_KEY, JSON.stringify(savedDrafts));
    } catch {
      // Ignore storage quota overflow
    }
  }, [savedDrafts]);

  const commitElements = useCallback(
    (nextElements: CanvasElement[], markManual = true) => {
      setElements((prev) => {
        setHistoryPast((past) => [...past.slice(-24), prev]);
        setHistoryFuture([]);
        return nextElements;
      });
      if (markManual) setHasManualEdits(true);
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setElements((curr) => {
        setHistoryFuture((fut) => [curr, ...fut.slice(0, 24)]);
        return previous;
      });
      return past.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setHistoryFuture((fut) => {
      if (fut.length === 0) return fut;
      const next = fut[0];
      setElements((curr) => {
        setHistoryPast((past) => [...past.slice(-24), curr]);
        return next;
      });
      return fut.slice(1);
    });
  }, []);

  // Select any of the 4,00,000 Catalog Templates
  const handleSelectCatalogPreset = (preset: TemplateVariantPreset) => {
    const nextVariation: LayoutVariation = {
      flipHorizontal: preset.flipHorizontal,
      cornerRadius: preset.cornerRadius,
      fadeMode: preset.fadeMode,
      borderScale: preset.borderScale,
      scrimBoost: preset.scrimBoost,
      textAlignOverride: preset.textAlignOverride,
    };
    setActiveCatalogId(preset.id);
    setTemplateId(preset.templateId);
    setTheme(preset.theme);
    setFontPairing(preset.fontPairing);
    setVariation(nextVariation);
    setHasManualEdits(false);
    setSelectedId(null);
    const next = buildTemplateElements(
      preset.templateId,
      currentPlatform,
      property,
      preset.theme,
      preset.fontPairing,
      nextVariation
    );
    commitElements(next, false);
  };

  // Toggle current layout between Fade and Non-Fade instantly
  const handleToggleFadeMode = (mode: FadeMode) => {
    const nextVariation: LayoutVariation = { ...variation, fadeMode: mode };
    setVariation(nextVariation);
    setHasManualEdits(false);
    setSelectedId(null);
    const next = buildTemplateElements(
      templateId,
      currentPlatform,
      property,
      theme,
      fontPairing,
      nextVariation
    );
    commitElements(next, false);
  };

  // Shuffle Complete Random Design from 4,00,000-template library
  const handleShuffleAll = () => {
    const picked = pickRandomCatalogPreset(activeCatalogId, fadeFilter);
    handleSelectCatalogPreset(picked);
  };

  // Shuffle Colors Only
  const handleShuffleColors = () => {
    const nextTheme = pickRandomItem(COLOR_PALETTES, theme);
    setTheme(nextTheme);
    commitElements(applyStyleToElements(elements, nextTheme, undefined), false);
  };

  // Shuffle Fonts Only
  const handleShuffleFonts = () => {
    const nextFonts = pickRandomItem(FONT_PAIRINGS, fontPairing);
    setFontPairing(nextFonts);
    commitElements(applyStyleToElements(elements, undefined, nextFonts), false);
  };

  // Platform Auto-Resize
  const handleSwitchPlatform = (nextId: PlatformId) => {
    if (nextId === platformId) return;
    const nextPlatform =
      PLATFORM_PRESETS.find((p) => p.id === nextId) || PLATFORM_PRESETS[0];

    if (!hasManualEdits) {
      const rebuilt = buildTemplateElements(
        templateId,
        nextPlatform,
        property,
        theme,
        fontPairing,
        variation
      );
      const customExtras = elements.filter(
        (el) => !el.bindingKey && (el.kind === 'logo' || el.id.startsWith('custom-'))
      );
      const scaledExtras = reflowElementsProportionally(
        customExtras,
        currentPlatform,
        nextPlatform
      );
      setPlatformId(nextId);
      setSelectedId(null);
      commitElements([...rebuilt, ...scaledExtras], false);
    } else {
      const scaled = reflowElementsProportionally(
        elements,
        currentPlatform,
        nextPlatform
      );
      setPlatformId(nextId);
      setSelectedId(null);
      commitElements(scaled, true);
    }
  };

  const handleRefitToTemplate = () => {
    setHasManualEdits(false);
    setSelectedId(null);
    const next = buildTemplateElements(
      templateId,
      currentPlatform,
      property,
      theme,
      fontPairing,
      variation
    );
    commitElements(next, false);
  };

  // Instant Property Updates
  const handleUpdateProperty = (patch: Partial<PropertyDetails>) => {
    setProperty((prev) => {
      const next = { ...prev, ...patch };
      setElements((curr) => syncElementsWithProperty(curr, next));
      return next;
    });
  };

  const handleLoadSampleListing = (sample: PropertyDetails) => {
    const nextProp: PropertyDetails = {
      ...sample,
      brokerageLogo: property.brokerageLogo,
    };
    setProperty(nextProp);
    setElements((curr) => syncElementsWithProperty(curr, nextProp));
  };

  // Color & Font Customization
  const handleSelectTheme = (nextTheme: ColorTheme) => {
    setTheme(nextTheme);
    commitElements(applyStyleToElements(elements, nextTheme, undefined), false);
  };

  const handleUpdateCustomColor = (key: keyof ColorTheme, value: string) => {
    const nextTheme: ColorTheme = { ...theme, id: 'custom', name: 'Custom', [key]: value };
    setTheme(nextTheme);
    setElements((curr) => applyStyleToElements(curr, nextTheme, undefined));
  };

  const handleSelectFontPairing = (nextFonts: FontPairing) => {
    setFontPairing(nextFonts);
    commitElements(applyStyleToElements(elements, undefined, nextFonts), false);
  };

  const handleUpdateCustomFont = (
    target: 'displayFont' | 'bodyFont',
    font: string
  ) => {
    const nextFonts: FontPairing = {
      ...fontPairing,
      id: 'custom',
      name: 'Custom Pairing',
      [target]: font,
    };
    setFontPairing(nextFonts);
    commitElements(applyStyleToElements(elements, undefined, nextFonts), false);
  };

  // Layer Drag / Resize / Inline Edits
  const handleUpdateElement = useCallback(
    (id: string, patch: Partial<CanvasElement>, recordHistory = true) => {
      setElements((prev) => {
        if (recordHistory) {
          setHistoryPast((past) => [...past.slice(-24), prev]);
          setHistoryFuture([]);
        }
        return prev.map((el) => (el.id === id ? { ...el, ...patch } : el));
      });
      if (
        patch.x !== undefined ||
        patch.y !== undefined ||
        patch.width !== undefined ||
        patch.height !== undefined
      ) {
        setHasManualEdits(true);
      }
    },
    []
  );

  const handleTextChange = (el: CanvasElement, newText: string) => {
    setElements((prev) =>
      prev.map((item) => (item.id === el.id ? { ...item, text: newText } : item))
    );
    if (
      el.bindingKey &&
      (el.bindingKey === 'price' ||
        el.bindingKey === 'headline' ||
        el.bindingKey === 'address' ||
        el.bindingKey === 'openHouse')
    ) {
      setProperty((prev) => ({ ...prev, [el.bindingKey!]: newText }));
    }
  };

  const handleReorderLayer = (id: string, direction: 'up' | 'down') => {
    const sorted = elements.slice().sort((a, b) => a.zIndex - b.zIndex);
    const idx = sorted.findIndex((e) => e.id === id);
    if (idx === -1) return;
    const swapIdx = direction === 'up' ? idx + 1 : idx - 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const copy = sorted.slice();
    const temp = copy[idx];
    copy[idx] = copy[swapIdx];
    copy[swapIdx] = temp;
    const reindexed = copy.map((el, i) => ({ ...el, zIndex: i + 1 }));
    commitElements(reindexed);
  };

  const handleDuplicateElement = (id: string) => {
    const target = elements.find((e) => e.id === id);
    if (!target) return;
    const maxZ = elements.reduce((m, e) => Math.max(m, e.zIndex), 0);
    const clone: CanvasElement = {
      ...target,
      id: `custom-${Math.random().toString(36).slice(2, 8)}`,
      name: `${target.name} Copy`,
      bindingKey: undefined,
      x: target.x + 28,
      y: target.y + 28,
      zIndex: maxZ + 1,
      locked: false,
    };
    commitElements([...elements, clone]);
    setSelectedId(clone.id);
  };

  const handleDeleteElement = useCallback(
    (id: string) => {
      const target = elements.find((e) => e.id === id);
      if (!target || target.locked) return;
      commitElements(elements.filter((e) => e.id !== id));
      setSelectedId((curr) => (curr === id ? null : curr));
    },
    [commitElements, elements]
  );

  const handleCenterElement = (id: string, axis: 'x' | 'y') => {
    const target = elements.find((e) => e.id === id);
    if (!target) return;
    if (axis === 'x') {
      handleUpdateElement(id, {
        x: Math.round((currentPlatform.width - target.width) / 2),
      });
    } else {
      handleUpdateElement(id, {
        y: Math.round((currentPlatform.height - target.height) / 2),
      });
    }
  };

  // File Uploads & Assets
  const handleUploadFiles = async (
    files: FileList,
    role: UploadedAsset['category']
  ) => {
    const newAssets: UploadedAsset[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      const src = await readFileAsDataUrl(file);
      newAssets.push({
        id: `asset-${Math.random().toString(36).slice(2, 8)}`,
        name: file.name.replace(/\.[^.]+$/, ''),
        src,
        category: role,
        createdAt: Date.now(),
      });
    }
    if (newAssets.length === 0) return;

    setUploadedAssets((prev) => [...newAssets, ...prev]);
    const first = newAssets[0];

    if (role === 'photo') {
      handleUpdateProperty({ primaryImage: first.src });
    } else if (role === 'headshot') {
      handleUpdateProperty({ agentHeadshot: first.src });
    } else if (role === 'logo') {
      handleUpdateProperty({ brokerageLogo: first.src });
      handleAddCanvasAsset(first.src, 'logo', first.name);
    } else {
      handleAddCanvasAsset(first.src, 'image', first.name);
    }
  };

  const handleDropLocalFiles = async (
    files: FileList,
    canvasX?: number,
    canvasY?: number
  ) => {
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      const src = await readFileAsDataUrl(file);
      const asset: UploadedAsset = {
        id: `asset-${Math.random().toString(36).slice(2, 8)}`,
        name: file.name.replace(/\.[^.]+$/, ''),
        src,
        category: 'photo',
        createdAt: Date.now(),
      };
      setUploadedAssets((prev) => [asset, ...prev]);
      handleAddCanvasAsset(
        src,
        'image',
        asset.name,
        canvasX ? canvasX - 180 : undefined,
        canvasY ? canvasY - 140 : undefined
      );
    }
  };

  const handleApplyPhotoToSlot = (
    src: string,
    slot: 'primaryImage' | 'secondaryImage' | 'agentHeadshot' | 'brokerageLogo'
  ) => {
    handleUpdateProperty({ [slot]: src });
  };

  const handleAddCanvasAsset = (
    src: string,
    kind: 'image' | 'logo',
    name: string,
    dropX?: number,
    dropY?: number
  ) => {
    const maxZ = elements.reduce((m, e) => Math.max(m, e.zIndex), 0);
    const w = kind === 'logo' ? 200 : 380;
    const h = kind === 'logo' ? 140 : 280;
    const newEl: CanvasElement = {
      id: `custom-${Math.random().toString(36).slice(2, 8)}`,
      name,
      kind,
      imageSrc: src,
      objectFit: kind === 'logo' ? 'contain' : 'cover',
      x:
        dropX !== undefined
          ? Math.max(0, Math.min(currentPlatform.width - w, dropX))
          : Math.round((currentPlatform.width - w) / 2),
      y:
        dropY !== undefined
          ? Math.max(0, Math.min(currentPlatform.height - h, dropY))
          : Math.round((currentPlatform.height - h) / 2),
      width: w,
      height: h,
      rotation: 0,
      zIndex: maxZ + 1,
      opacity: 1,
      visible: true,
      locked: false,
      borderRadius: kind === 'logo' ? 0 : 8,
    };
    commitElements([...elements, newEl]);
    setSelectedId(newEl.id);
  };

  const handleDropAssetOnCanvas = (
    payload: { src: string; kind: 'image' | 'logo'; name: string },
    canvasX: number,
    canvasY: number,
    targetElementId?: string
  ) => {
    if (targetElementId && payload.kind === 'image') {
      const target = elements.find((e) => e.id === targetElementId);
      if (target?.bindingKey === 'primaryImage') {
        handleUpdateProperty({ primaryImage: payload.src });
      } else if (target?.bindingKey === 'secondaryImage') {
        handleUpdateProperty({ secondaryImage: payload.src });
      } else {
        handleUpdateElement(targetElementId, { imageSrc: payload.src });
      }
      setSelectedId(targetElementId);
      return;
    }

    const w = payload.kind === 'logo' ? 180 : 360;
    const h = payload.kind === 'logo' ? 140 : 260;
    handleAddCanvasAsset(
      payload.src,
      payload.kind,
      payload.name,
      Math.round(canvasX - w / 2),
      Math.round(canvasY - h / 2)
    );
  };

  const handleAddQuickElement = (
    kind: 'text' | 'badge' | 'shape' | 'divider'
  ) => {
    const maxZ = elements.reduce((m, e) => Math.max(m, e.zIndex), 0);
    const id = `custom-${Math.random().toString(36).slice(2, 8)}`;
    const cx = Math.round(currentPlatform.width / 2);
    const cy = Math.round(currentPlatform.height / 2);

    let el: CanvasElement;
    if (kind === 'text') {
      el = {
        id,
        name: 'Custom Text',
        kind: 'text',
        text: 'Private Courtyard & Pool',
        x: cx - 220,
        y: cy - 30,
        width: 440,
        height: 64,
        rotation: 0,
        zIndex: maxZ + 1,
        opacity: 1,
        visible: true,
        locked: false,
        fontFamily: fontPairing.displayFont,
        fontSize: 38,
        fontWeight: 600,
        color: theme.textPrimary,
        textAlign: 'center',
      };
    } else if (kind === 'badge') {
      el = {
        id,
        name: 'Highlight Tag',
        kind: 'badge',
        text: 'Private Viewing',
        x: cx - 115,
        y: cy - 22,
        width: 230,
        height: 44,
        rotation: 0,
        zIndex: maxZ + 1,
        opacity: 1,
        visible: true,
        locked: false,
        backgroundColor: theme.accent,
        color: theme.accentText,
        borderRadius: 6,
        fontFamily: fontPairing.bodyFont,
        fontSize: 18,
        fontWeight: 700,
        letterSpacing: 2,
        textTransform: 'uppercase',
        textAlign: 'center',
      };
    } else if (kind === 'divider') {
      el = {
        id,
        name: 'Divider Rule',
        kind: 'divider',
        x: cx - 160,
        y: cy - 8,
        width: 320,
        height: 16,
        rotation: 0,
        zIndex: maxZ + 1,
        opacity: 0.9,
        visible: true,
        locked: false,
        backgroundColor: theme.accent,
        borderWidth: 3,
      };
    } else {
      el = {
        id,
        name: 'Accent Card',
        kind: 'shape',
        x: cx - 180,
        y: cy - 110,
        width: 360,
        height: 220,
        rotation: 0,
        zIndex: maxZ + 1,
        opacity: 0.95,
        visible: true,
        locked: false,
        backgroundColor: theme.surface,
        borderColor: theme.accent,
        borderWidth: 2,
        borderRadius: 10,
      };
    }

    commitElements([...elements, el]);
    setSelectedId(id);
  };

  // Saved Drafts
  const handleSaveDraft = () => {
    const draft: SavedDraft = {
      id: `draft-${Date.now()}`,
      name: `${property.headline || 'Untitled Listing'} (${currentPlatform.shortName})`,
      updatedAt: Date.now(),
      platformId,
      templateId,
      theme,
      fontPairing,
      property,
      elements,
    };
    setSavedDrafts((prev) => [draft, ...prev.slice(0, 14)]);
  };

  const handleLoadDraft = (draft: SavedDraft) => {
    setPlatformId(draft.platformId);
    setTemplateId(draft.templateId);
    setTheme(draft.theme);
    setFontPairing(draft.fontPairing);
    setProperty(draft.property);
    setSelectedId(null);
    commitElements(draft.elements, false);
  };

  // Keyboard Navigation & Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (isInput) return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if (isInput || !selectedId) return;
      const selected = elements.find((item) => item.id === selectedId);
      if (!selected || selected.locked) return;

      const step = e.shiftKey ? 10 : 2;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleUpdateElement(selectedId, { x: selected.x - step }, false);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleUpdateElement(selectedId, { x: selected.x + step }, false);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleUpdateElement(selectedId, { y: selected.y - step }, false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleUpdateElement(selectedId, { y: selected.y + step }, false);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteElement(selectedId);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    elements,
    handleDeleteElement,
    handleRedo,
    handleUndo,
    handleUpdateElement,
    selectedId,
  ]);

  const selectedElement = useMemo(
    () => elements.find((e) => e.id === selectedId) || null,
    [elements, selectedId]
  );

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#F4F5F7] text-[#0F172A]">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-8 z-30">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveLeftTab('templates');
          }}
          className="text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
          style={{ fontFamily: 'Outfit, Plus Jakarta Sans, sans-serif' }}
        >
          Keystone Studio
        </a>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          {(
            [
              ['templates', 'Templates'],
              ['property', 'Property Details'],
              ['style', 'Colors & Fonts'],
              ['assets', 'Uploads & Assets'],
            ] as const
          ).map(([tab, label]) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveLeftTab(tab)}
              className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeLeftTab === tab
                  ? 'border-[#0F172A] text-[#0F172A] font-semibold'
                  : 'border-transparent hover:text-[#0F172A]'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Export Post
          </button>
        </div>
      </header>

      {/* Workspace Auto-Resize & Canvas Toolbar */}
      <div className="h-12 shrink-0 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-4 overflow-x-auto">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              setMobileDrawer((d) => (d === 'left' ? null : 'left'))
            }
            className="lg:hidden flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Studio</span>
          </button>

          {/* Platform Auto-Resize Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {PLATFORM_PRESETS.map((preset) => {
              const active = preset.id === platformId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSwitchPlatform(preset.id)}
                  title={`${preset.name} — ${preset.ratioLabel}`}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {preset.shortName}
                </button>
              );
            })}
          </div>

          <span className="hidden sm:inline text-xs text-slate-500 font-mono-tabular whitespace-nowrap pl-1">
            {currentPlatform.ratioLabel} px
          </span>
        </div>

        {/* Center / Right Quick Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Instant Fade / Non-Fade Mode Switcher */}
          <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 rounded-md">
            {(
              [
                ['fade', 'Fade'],
                ['non-fade', 'Non-Fade'],
              ] as const
            ).map(([mode, label]) => {
              const active = (variation.fadeMode || 'fade') === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => handleToggleFadeMode(mode)}
                  className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleShuffleAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1D4ED8] hover:bg-blue-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Shuffle</span>
          </button>

          {hasManualEdits && (
            <button
              type="button"
              onClick={handleRefitToTemplate}
              title="Re-snap dragged layers cleanly to template layout"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Re-fit Layout</span>
            </button>
          )}

          <div className="h-4 w-px bg-slate-200 mx-0.5" />

          <button
            type="button"
            onClick={handleUndo}
            disabled={historyPast.length === 0}
            title="Undo (Ctrl/Cmd+Z)"
            className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyFuture.length === 0}
            title="Redo (Ctrl/Cmd+Shift+Z)"
            className="p-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setSnapEnabled((s) => !s)}
            title="Toggle Smart Snap Guides"
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              snapEnabled
                ? 'border-[#1D4ED8]/40 bg-[#1D4ED8]/8 text-[#1D4ED8]'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            <Magnet className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Snap</span>
          </button>

          <div className="flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 bg-white">
            <ZoomIn className="w-3.5 h-3.5 text-slate-500" />
            <select
              value={String(zoomMode)}
              onChange={(e) => {
                const v = e.target.value;
                setZoomMode(v === 'fit' ? 'fit' : Number(v));
              }}
              className="text-xs font-mono-tabular bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="fit">Fit</option>
              <option value="0.4">40%</option>
              <option value="0.6">60%</option>
              <option value="0.8">80%</option>
              <option value="1">100%</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() =>
              setMobileDrawer((d) => (d === 'right' ? null : 'right'))
            }
            className="lg:hidden px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap"
          >
            Layers
          </button>
        </div>
      </div>

      {/* Main 3-Column Studio Body */}
      <main className="flex-1 min-h-0 flex relative">
        {/* Left Studio Drawer (Desktop persistent, Mobile overlay) */}
        <div
          className={`${
            mobileDrawer === 'left'
              ? 'fixed inset-y-14 left-0 z-40 shadow-xl'
              : 'hidden lg:flex'
          } h-full`}
        >
          <LeftStudioPanel
            activeTab={activeLeftTab}
            onChangeTab={setActiveLeftTab}
            activeCatalogId={activeCatalogId}
            fadeFilter={fadeFilter}
            onChangeFadeFilter={setFadeFilter}
            templateId={templateId}
            theme={theme}
            fontPairing={fontPairing}
            property={property}
            uploadedAssets={uploadedAssets}
            onSelectCatalogPreset={handleSelectCatalogPreset}
            onShuffleAll={handleShuffleAll}
            onShuffleColors={handleShuffleColors}
            onShuffleFonts={handleShuffleFonts}
            onSelectTheme={handleSelectTheme}
            onUpdateCustomColor={handleUpdateCustomColor}
            onSelectFontPairing={handleSelectFontPairing}
            onUpdateCustomFont={handleUpdateCustomFont}
            onUpdateProperty={handleUpdateProperty}
            onLoadSampleListing={handleLoadSampleListing}
            onUploadFiles={handleUploadFiles}
            onDeleteUploadedAsset={(id) =>
              setUploadedAssets((prev) => prev.filter((a) => a.id !== id))
            }
            onApplyPhotoToSlot={handleApplyPhotoToSlot}
            onAddCanvasAsset={(src, kind, name) =>
              handleAddCanvasAsset(src, kind, name)
            }
            onAddQuickElement={handleAddQuickElement}
          />
        </div>

        {/* Center Interactive Drag-and-Drop Artboard */}
        <CanvasStage
          platform={currentPlatform}
          backgroundColor={theme.background}
          elements={elements}
          property={property}
          selectedId={selectedId}
          zoomMode={zoomMode}
          snapEnabled={snapEnabled}
          onSelectElement={setSelectedId}
          onUpdateElement={handleUpdateElement}
          onTextChange={handleTextChange}
          onDropAssetOnCanvas={handleDropAssetOnCanvas}
          onDropLocalFiles={handleDropLocalFiles}
        />

        {/* Right Layer & Property Inspector */}
        <div
          className={`${
            mobileDrawer === 'right'
              ? 'fixed inset-y-14 right-0 z-40 shadow-xl'
              : 'hidden lg:flex'
          } h-full`}
        >
          <RightInspectorPanel
            platform={currentPlatform}
            elements={elements}
            selectedElement={selectedElement}
            savedDrafts={savedDrafts}
            onSelectElement={setSelectedId}
            onUpdateElement={handleUpdateElement}
            onTextChange={handleTextChange}
            onReorderLayer={handleReorderLayer}
            onDuplicateElement={handleDuplicateElement}
            onDeleteElement={handleDeleteElement}
            onCenterElement={handleCenterElement}
            onSaveDraft={handleSaveDraft}
            onLoadDraft={handleLoadDraft}
            onDeleteDraft={(id) =>
              setSavedDrafts((prev) => prev.filter((d) => d.id !== id))
            }
          />
        </div>
      </main>

      {/* Instagram & Facebook Export Modal */}
      <ExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        currentPlatform={currentPlatform}
        elements={elements}
        hasManualEdits={hasManualEdits}
        templateId={templateId}
        theme={theme}
        fontPairing={fontPairing}
        variation={variation}
        property={property}
      />
    </div>
  );
}
