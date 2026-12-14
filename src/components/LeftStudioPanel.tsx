import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  Layers,
  Palette,
  Plus,
  Search,
  Shuffle,
  Sliders,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  AVAILABLE_FONTS,
  BUILTIN_GRAPHIC_ASSETS,
  COLOR_PALETTES,
  CURATED_PHOTO_LIBRARY,
  FONT_PAIRINGS,
  LISTING_STATUSES,
  SAMPLE_LISTINGS,
  TEMPLATES,
  TOTAL_TEMPLATE_COUNT,
} from '../data/presets';
import {
  ColorTheme,
  FadeMode,
  FontPairing,
  ListingStatus,
  PropertyDetails,
  TemplateId,
  TemplateVariantPreset,
  UploadedAsset,
} from '../types/studio';
import { formatTemplateCount, queryCatalogPage } from '../utils/catalogEngine';

export type LeftTabId = 'templates' | 'property' | 'style' | 'assets';

interface LeftStudioPanelProps {
  activeTab: LeftTabId;
  onChangeTab: (tab: LeftTabId) => void;
  activeCatalogId: string;
  fadeFilter: 'all' | FadeMode;
  onChangeFadeFilter: (filter: 'all' | FadeMode) => void;
  templateId: TemplateId;
  theme: ColorTheme;
  fontPairing: FontPairing;
  property: PropertyDetails;
  uploadedAssets: UploadedAsset[];
  onSelectCatalogPreset: (preset: TemplateVariantPreset) => void;
  onShuffleAll: () => void;
  onShuffleColors: () => void;
  onShuffleFonts: () => void;
  onSelectTheme: (theme: ColorTheme) => void;
  onUpdateCustomColor: (key: keyof ColorTheme, value: string) => void;
  onSelectFontPairing: (fonts: FontPairing) => void;
  onUpdateCustomFont: (target: 'displayFont' | 'bodyFont', font: string) => void;
  onUpdateProperty: (patch: Partial<PropertyDetails>) => void;
  onLoadSampleListing: (sample: PropertyDetails) => void;
  onUploadFiles: (files: FileList, role: UploadedAsset['category']) => void;
  onDeleteUploadedAsset: (id: string) => void;
  onApplyPhotoToSlot: (src: string, slot: 'primaryImage' | 'secondaryImage' | 'agentHeadshot' | 'brokerageLogo') => void;
  onAddCanvasAsset: (src: string, kind: 'image' | 'logo', name: string) => void;
  onAddQuickElement: (kind: 'text' | 'badge' | 'shape' | 'divider') => void;
}

const TemplateMiniPreview: React.FC<{
  preset: TemplateVariantPreset;
}> = ({ preset }) => {
  const { templateId: id, theme, fadeMode, flipHorizontal } = preset;
  const isFade = fadeMode === 'fade';
  const bg = theme.background;
  const surf = theme.surface;
  const accent = theme.accent;
  const ink = theme.textPrimary;

  const photoFill = isFade
    ? `linear-gradient(to bottom, #475569 25%, ${bg} 100%)`
    : '#475569';
  const photoBorder = isFade ? 'none' : `1.5px solid ${ink}`;

  switch (id) {
    case 'editorial-split':
      return (
        <div
          className="w-full h-14 rounded border border-slate-200 overflow-hidden flex flex-col"
          style={{ backgroundColor: bg }}
        >
          {flipHorizontal ? (
            <>
              <div className="p-1.5 space-y-1">
                <div className="h-1.5 w-6 rounded-sm" style={{ backgroundColor: accent }} />
                <div className="h-1.5 w-12 rounded-sm" style={{ backgroundColor: ink }} />
              </div>
              <div className="flex-1 w-full" style={{ background: photoFill }} />
            </>
          ) : (
            <>
              <div className="h-8 w-full" style={{ background: photoFill }} />
              <div className="p-1.5 space-y-1">
                <div className="h-1.5 w-6 rounded-sm" style={{ backgroundColor: accent }} />
                <div className="h-1.5 w-12 rounded-sm" style={{ backgroundColor: ink }} />
              </div>
            </>
          )}
        </div>
      );
    case 'dusk-fullbleed':
      return (
        <div
          className="w-full h-14 rounded border border-slate-200 overflow-hidden p-1.5 flex flex-col justify-between relative"
          style={{
            background: isFade
              ? `linear-gradient(to bottom, #64748B 0%, ${theme.scrimColor} 100%)`
              : '#64748B',
          }}
        >
          <div className="h-1.5 w-7 rounded-sm" style={{ backgroundColor: accent }} />
          {isFade ? (
            <div className="space-y-1">
              <div className="h-2 w-14 bg-white rounded-sm" />
              <div className="h-1 w-10 bg-white/70 rounded-sm" />
            </div>
          ) : (
            <div
              className="p-1 rounded-[2px] space-y-0.5"
              style={{ backgroundColor: surf, border: `1px solid ${accent}` }}
            >
              <div className="h-1.5 w-12 rounded-sm" style={{ backgroundColor: ink }} />
              <div className="h-1 w-8 rounded-sm opacity-60" style={{ backgroundColor: ink }} />
            </div>
          )}
        </div>
      );
    case 'gallery-frame':
      return (
        <div
          className="w-full h-14 rounded border border-slate-200 p-1.5 flex flex-col items-center justify-between"
          style={{ backgroundColor: bg }}
        >
          <div className="h-1 w-10 rounded-sm" style={{ backgroundColor: ink }} />
          <div
            className="w-full h-7 rounded-[2px]"
            style={{ background: photoFill, border: photoBorder }}
          />
          <div className="h-1.5 w-8 rounded-sm" style={{ backgroundColor: accent }} />
        </div>
      );
    case 'architectural-grid':
      return (
        <div
          className="w-full h-14 rounded border border-slate-200 p-1.5 flex flex-col gap-1"
          style={{ backgroundColor: bg }}
        >
          <div className="flex justify-between">
            <div className="h-1.5 w-6 rounded-sm" style={{ backgroundColor: accent }} />
            <div className="h-1.5 w-8 rounded-sm" style={{ backgroundColor: ink }} />
          </div>
          <div className="flex-1 grid grid-cols-3 gap-1">
            <div className="col-span-2 rounded-[2px]" style={{ background: photoFill }} />
            <div className="flex flex-col gap-1">
              <div className="flex-1 bg-slate-500 rounded-[2px]" />
              <div className="flex-1 rounded-[2px]" style={{ backgroundColor: surf }} />
            </div>
          </div>
        </div>
      );
    case 'minimal-band':
      return (
        <div
          className="w-full h-14 rounded border border-slate-200 overflow-hidden flex flex-col justify-end"
          style={{
            background: isFade
              ? `linear-gradient(to bottom, #64748B 20%, ${surf} 85%)`
              : '#64748B',
          }}
        >
          <div
            className="h-5 p-1 flex items-center justify-between"
            style={{
              backgroundColor: surf,
              borderTop: isFade ? 'none' : `1.5px solid ${accent}`,
            }}
          >
            <div className="h-2 w-8 rounded-sm" style={{ backgroundColor: ink }} />
            <div className="h-1.5 w-5 rounded-sm" style={{ backgroundColor: accent }} />
          </div>
        </div>
      );
    case 'floating-dossier':
      return (
        <div
          className="w-full h-14 rounded border border-slate-200 p-1.5 flex items-end"
          style={{
            background: isFade
              ? `linear-gradient(to bottom, #64748B, ${theme.scrimColor})`
              : '#64748B',
          }}
        >
          <div
            className="w-full h-8 rounded-[3px] p-1 space-y-1"
            style={{
              backgroundColor: surf,
              opacity: isFade ? 0.88 : 1,
              border: isFade ? 'none' : `1.5px solid ${accent}`,
            }}
          >
            <div className="h-1.5 w-5 rounded-sm" style={{ backgroundColor: accent }} />
            <div className="h-1.5 w-11 rounded-sm" style={{ backgroundColor: ink }} />
          </div>
        </div>
      );
    case 'dual-collage':
      return (
        <div
          className="w-full h-14 rounded border border-slate-200 p-1.5 relative"
          style={{ backgroundColor: bg }}
        >
          <div className="w-9 h-8 rounded-[2px]" style={{ background: photoFill }} />
          <div
            className="w-6 h-5 bg-slate-500 rounded-[2px] absolute right-1.5 top-3"
            style={{ border: `1.5px solid ${bg}` }}
          />
          <div className="mt-1.5 h-1.5 w-10 rounded-sm" style={{ backgroundColor: ink }} />
        </div>
      );
    case 'bold-statement':
      return (
        <div
          className="w-full h-14 rounded border border-slate-200 p-1 flex items-center justify-center"
          style={{
            background: isFade
              ? `linear-gradient(135deg, #334155, #0F172A)`
              : '#64748B',
          }}
        >
          <div
            className="w-full h-full flex flex-col items-center justify-center gap-1"
            style={{
              border: '1px solid rgba(255,255,255,0.5)',
              backgroundColor: isFade ? 'transparent' : bg,
            }}
          >
            <div className="h-1.5 w-6 rounded-sm" style={{ backgroundColor: accent }} />
            <div
              className="h-2.5 w-12 rounded-sm"
              style={{ backgroundColor: isFade ? '#FFFFFF' : ink }}
            />
          </div>
        </div>
      );
    case 'open-house-ribbon':
      return (
        <div
          className="w-full h-14 rounded border border-slate-200 p-1.5 flex flex-col gap-1"
          style={{ backgroundColor: bg }}
        >
          <div className="h-3 w-full rounded-[2px]" style={{ backgroundColor: accent }} />
          <div className="flex-1 rounded-[2px]" style={{ background: photoFill }} />
          <div className="h-1.5 w-10 rounded-sm" style={{ backgroundColor: ink }} />
        </div>
      );
    case 'diagonal-terrace':
      return (
        <div
          className={`w-full h-14 rounded border border-slate-200 overflow-hidden flex ${
            flipHorizontal ? 'flex-row-reverse' : 'flex-row'
          }`}
          style={{ backgroundColor: bg }}
        >
          <div
            className="w-1/2 h-full"
            style={{
              background: isFade
                ? `linear-gradient(${flipHorizontal ? 'to left' : 'to right'}, #475569 30%, ${bg} 100%)`
                : '#475569',
            }}
          />
          <div className="w-1/2 p-1.5 flex flex-col justify-center gap-1">
            <div className="h-1.5 w-5 rounded-sm" style={{ backgroundColor: accent }} />
            <div className="h-2 w-8 rounded-sm" style={{ backgroundColor: ink }} />
            <div className="h-1 w-6 rounded-sm opacity-60" style={{ backgroundColor: ink }} />
          </div>
        </div>
      );
    case 'monograph-poster':
      return (
        <div
          className="w-full h-14 rounded border border-slate-200 p-1.5 flex flex-col gap-1"
          style={{ backgroundColor: bg }}
        >
          <div className="flex justify-between items-center">
            <div className="h-1.5 w-5 rounded-sm" style={{ backgroundColor: accent }} />
            <div className="h-2 w-8 rounded-sm" style={{ backgroundColor: ink }} />
          </div>
          <div
            className="flex-1 rounded-[2px]"
            style={{
              background: isFade
                ? `linear-gradient(to bottom, ${bg} 0%, #475569 75%)`
                : '#475569',
              border: photoBorder,
            }}
          />
        </div>
      );
    case 'penthouse-arch':
      return (
        <div
          className="w-full h-14 rounded border border-slate-200 p-1.5 flex flex-col items-center justify-between"
          style={{ backgroundColor: bg }}
        >
          <div className="h-1 w-8 rounded-sm" style={{ backgroundColor: accent }} />
          <div
            className="w-9 h-7 rounded-t-full"
            style={{ background: photoFill, border: photoBorder }}
          />
          <div className="h-1.5 w-10 rounded-sm" style={{ backgroundColor: ink }} />
        </div>
      );
    case 'atelier-lookbook':
      return (
        <div
          className="w-full h-14 rounded border border-slate-200 p-1.5 flex flex-col justify-between relative"
          style={{ backgroundColor: bg }}
        >
          <div className="grid grid-cols-2 gap-1 h-8">
            <div className="rounded-[2px]" style={{ background: photoFill, border: photoBorder }} />
            <div className="rounded-[2px] bg-slate-500" style={{ border: photoBorder }} />
          </div>
          <div
            className="mx-auto w-12 h-4 -mt-3 rounded-[2px] z-10 flex items-center justify-center"
            style={{
              backgroundColor: surf,
              opacity: isFade ? 0.9 : 1,
              border: `1px solid ${accent}`,
            }}
          >
            <div className="h-1.5 w-7 rounded-sm" style={{ backgroundColor: ink }} />
          </div>
        </div>
      );
    case 'skyline-panorama':
      return (
        <div
          className="w-full h-14 rounded border border-slate-200 overflow-hidden flex flex-col"
          style={{ backgroundColor: bg }}
        >
          <div
            className="h-8 w-full"
            style={{
              background: isFade
                ? `linear-gradient(to bottom, #475569 20%, ${bg} 100%)`
                : '#475569',
              borderBottom: isFade ? 'none' : `1.5px solid ${accent}`,
            }}
          />
          <div className="px-1.5 py-1 flex items-center justify-between">
            <div className="h-1.5 w-8 rounded-sm" style={{ backgroundColor: ink }} />
            <div className="h-1.5 w-6 rounded-sm" style={{ backgroundColor: accent }} />
          </div>
        </div>
      );
    case 'vault-edition':
      return (
        <div
          className="w-full h-14 rounded border border-slate-200 p-1"
          style={{ backgroundColor: bg }}
        >
          <div
            className="w-full h-full p-1 flex flex-col items-center justify-between"
            style={{ border: `1px solid ${accent}` }}
          >
            <div className="h-1 w-7 rounded-sm" style={{ backgroundColor: ink }} />
            <div
              className="w-full h-5 rounded-[1px]"
              style={{
                background: isFade
                  ? `linear-gradient(to bottom, ${bg} 0%, #475569 75%)`
                  : '#475569',
                border: photoBorder,
              }}
            />
            <div className="h-1 w-9 rounded-sm" style={{ backgroundColor: ink }} />
          </div>
        </div>
      );
    case 'spotlight-card':
    default:
      return (
        <div
          className="w-full h-14 rounded border border-slate-200 overflow-hidden flex flex-col"
          style={{ backgroundColor: bg }}
        >
          <div
            className="h-9 p-1.5 flex items-end"
            style={{
              background: isFade
                ? `linear-gradient(to bottom, #64748B, ${theme.scrimColor})`
                : '#64748B',
            }}
          >
            <div
              className="h-2 w-10 rounded-sm"
              style={{ backgroundColor: isFade ? '#FFFFFF' : surf }}
            />
          </div>
          <div className="flex-1 px-1.5 flex items-center gap-1" style={{ backgroundColor: surf }}>
            <div className="w-2.5 h-2.5 rounded-full bg-slate-400" />
            <div className="h-1.5 w-10 rounded-sm" style={{ backgroundColor: ink }} />
          </div>
        </div>
      );
  }
};

const PAGE_SIZE = 24;

export const LeftStudioPanel: React.FC<LeftStudioPanelProps> = ({
  activeTab,
  onChangeTab,
  activeCatalogId,
  fadeFilter,
  onChangeFadeFilter,
  theme,
  fontPairing,
  property,
  uploadedAssets,
  onSelectCatalogPreset,
  onShuffleAll,
  onShuffleColors,
  onShuffleFonts,
  onSelectTheme,
  onUpdateCustomColor,
  onSelectFontPairing,
  onUpdateCustomFont,
  onUpdateProperty,
  onLoadSampleListing,
  onUploadFiles,
  onDeleteUploadedAsset,
  onApplyPhotoToSlot,
  onAddCanvasAsset,
  onAddQuickElement,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadRole, setUploadRole] = useState<UploadedAsset['category']>('photo');
  const [dropActive, setDropActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [archetypeFilter, setArchetypeFilter] = useState<string>('all');
  const [paletteFilter, setPaletteFilter] = useState<string>('all');
  const [page, setPage] = useState(1);

  const catalogResult = useMemo(
    () =>
      queryCatalogPage({
        fadeFilter,
        archetypeFilter,
        paletteFilter,
        searchQuery,
        page,
        pageSize: PAGE_SIZE,
      }),
    [archetypeFilter, fadeFilter, page, paletteFilter, searchQuery]
  );

  const { items: visibleCatalog, totalCount, totalPages, safePage } = catalogResult;

  const tabs: { id: LeftTabId; label: string; icon: React.ReactNode }[] = [
    { id: 'templates', label: 'Templates', icon: <Layers className="w-4 h-4" /> },
    { id: 'property', label: 'Property', icon: <Sliders className="w-4 h-4" /> },
    { id: 'style', label: 'Style', icon: <Palette className="w-4 h-4" /> },
    { id: 'assets', label: 'Assets', icon: <ImagePlus className="w-4 h-4" /> },
  ];

  const handleDragStartAsset = (
    e: React.DragEvent,
    src: string,
    kind: 'image' | 'logo',
    name: string
  ) => {
    e.dataTransfer.setData(
      'application/x-keystone-asset',
      JSON.stringify({ src, kind, name })
    );
  };

  return (
    <aside className="w-[340px] shrink-0 bg-white border-r border-slate-200 flex flex-col h-full">
      {/* Segmented workbench tabs */}
      <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50/70 p-1.5 gap-1">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeTab(tab.id)}
              className={`flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Panel body */}
      <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-4">
        {/* TEMPLATES & SHUFFLE (4,00,000 Fade & Non-Fade Library) */}
        {activeTab === 'templates' && (
          <>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onShuffleAll}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="w-4 h-4" />
                <span>
                  Shuffle {fadeFilter === 'fade' ? '2,00,000 Fade' : fadeFilter === 'non-fade' ? '2,00,000 Non-Fade' : formatTemplateCount(TOTAL_TEMPLATE_COUNT)} Designs
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onShuffleColors}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>Shuffle Colors</span>
                </button>
                <button
                  type="button"
                  onClick={onShuffleFonts}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Type className="w-3.5 h-3.5" />
                  <span>Shuffle Fonts</span>
                </button>
              </div>
            </div>

            {/* Fade vs Non-Fade Filter Bar */}
            <div className="border-t border-slate-100 pt-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-900">
                  Premium Template Library
                </h2>
                <span className="text-xs text-slate-500 font-mono-tabular">
                  {formatTemplateCount(totalCount)} designs
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    ['all', 'All (4 Lakh)'],
                    ['fade', 'Fade (2L)'],
                    ['non-fade', 'Non-Fade (2L)'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      onChangeFadeFilter(mode);
                      setPage(1);
                    }}
                    className={`py-1.5 px-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      fadeFilter === mode
                        ? 'bg-white text-slate-900 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Search, Layout & Palette Filters */}
              <div className="space-y-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search #000001–400000 or style (e.g. gold bold)"
                    className="w-full pl-8 pr-2 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={archetypeFilter}
                    onChange={(e) => {
                      setArchetypeFilter(e.target.value);
                      setPage(1);
                    }}
                    className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                  >
                    <option value="all">All {TEMPLATES.length} Layouts</option>
                    {TEMPLATES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={paletteFilter}
                    onChange={(e) => {
                      setPaletteFilter(e.target.value);
                      setPage(1);
                    }}
                    className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                  >
                    <option value="all">All {COLOR_PALETTES.length} Palettes</option>
                    {COLOR_PALETTES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Paginated 4,00,000-Template Grid */}
              {visibleCatalog.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  No templates match "{searchQuery}". Clear search to browse all {formatTemplateCount(TOTAL_TEMPLATE_COUNT)} templates.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {visibleCatalog.map((preset) => {
                    const active = preset.id === activeCatalogId;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onSelectCatalogPreset(preset)}
                        className={`text-left p-2 rounded-lg border transition-all cursor-pointer ${
                          active
                            ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.04] ring-1 ring-[#1D4ED8]'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <TemplateMiniPreview preset={preset} />
                        <div className="mt-2">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {preset.name}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate font-mono-tabular">
                            #{preset.code} · {preset.fadeMode === 'fade' ? 'Fade' : 'Non-Fade'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>
                  <span className="text-[11px] text-slate-600 font-mono-tabular">
                    Page {formatTemplateCount(safePage)} / {formatTemplateCount(totalPages)}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {/* PROPERTY DETAILS */}
        {activeTab === 'property' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-900">
                Sample Listings
              </h2>
              <span className="text-[11px] text-slate-500">Quick fill</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {SAMPLE_LISTINGS.map((sample, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onLoadSampleListing(sample)}
                  className="text-left px-2.5 py-2 rounded-md border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="text-xs font-semibold text-slate-900 truncate">
                    {sample.headline}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono-tabular truncate">
                    {sample.price}
                  </div>
                </button>
              ))}
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Listing Status
                </label>
                <select
                  value={property.status}
                  onChange={(e) =>
                    onUpdateProperty({ status: e.target.value as ListingStatus })
                  }
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                >
                  {LISTING_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Asking Price
                  </label>
                  <input
                    type="text"
                    value={property.price}
                    onChange={(e) => onUpdateProperty({ price: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Sq Ft
                  </label>
                  <input
                    type="text"
                    value={property.sqft}
                    onChange={(e) => onUpdateProperty({ sqft: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Bedrooms
                  </label>
                  <input
                    type="text"
                    value={property.beds}
                    onChange={(e) => onUpdateProperty({ beds: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Bathrooms
                  </label>
                  <input
                    type="text"
                    value={property.baths}
                    onChange={(e) => onUpdateProperty({ baths: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Property Headline
                </label>
                <input
                  type="text"
                  value={property.headline}
                  onChange={(e) => onUpdateProperty({ headline: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Street Address
                </label>
                <input
                  type="text"
                  value={property.address}
                  onChange={(e) => onUpdateProperty({ address: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Open House / Showing Schedule
                </label>
                <input
                  type="text"
                  value={property.openHouse}
                  onChange={(e) => onUpdateProperty({ openHouse: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-3">
              <h3 className="text-xs font-semibold text-slate-900">
                Agent & Brokerage
              </h3>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Agent Name
                </label>
                <input
                  type="text"
                  value={property.agentName}
                  onChange={(e) => onUpdateProperty({ agentName: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Brokerage Name
                </label>
                <input
                  type="text"
                  value={property.brokerage}
                  onChange={(e) => onUpdateProperty({ brokerage: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Phone / Social Handle
                </label>
                <input
                  type="text"
                  value={property.contact}
                  onChange={(e) => onUpdateProperty({ contact: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>
          </div>
        )}

        {/* STYLE (COLORS & FONTS) */}
        {activeTab === 'style' && (
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="text-xs font-semibold text-slate-900">
                  Color Palettes
                </h2>
                <button
                  type="button"
                  onClick={onShuffleColors}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Randomize
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {COLOR_PALETTES.map((palette) => {
                  const active = palette.id === theme.id;
                  return (
                    <button
                      key={palette.id}
                      type="button"
                      onClick={() => onSelectTheme(palette)}
                      className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#1D4ED8] ring-1 ring-[#1D4ED8] bg-[#1D4ED8]/[0.03]'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex h-5 rounded overflow-hidden border border-slate-200/70 mb-1.5">
                        <span className="flex-1" style={{ backgroundColor: palette.background }} />
                        <span className="flex-1" style={{ backgroundColor: palette.surface }} />
                        <span className="flex-1" style={{ backgroundColor: palette.accent }} />
                        <span className="flex-1" style={{ backgroundColor: palette.textPrimary }} />
                      </div>
                      <div className="text-xs font-medium text-slate-800 truncate">
                        {palette.name}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-xs font-semibold text-slate-900 mb-2.5">
                Custom Brand Swatches
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    ['background', 'Background'],
                    ['surface', 'Card Surface'],
                    ['accent', 'Accent'],
                    ['textPrimary', 'Heading Ink'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center gap-2 p-2 rounded-md border border-slate-200 bg-white cursor-pointer hover:border-slate-300"
                  >
                    <input
                      type="color"
                      value={theme[key]}
                      onChange={(e) => onUpdateCustomColor(key, e.target.value)}
                      className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-slate-700 truncate">
                        {label}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono-tabular uppercase">
                        {theme[key]}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between mb-2.5">
                <h2 className="text-xs font-semibold text-slate-900">
                  Typography Pairings
                </h2>
                <button
                  type="button"
                  onClick={onShuffleFonts}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Randomize
                </button>
              </div>
              <div className="space-y-1.5">
                {FONT_PAIRINGS.map((pair) => {
                  const active = pair.id === fontPairing.id;
                  return (
                    <button
                      key={pair.id}
                      type="button"
                      onClick={() => onSelectFontPairing(pair)}
                      className={`w-full px-3 py-2 rounded-lg border text-left transition-all cursor-pointer flex items-center justify-between ${
                        active
                          ? 'border-[#1D4ED8] ring-1 ring-[#1D4ED8] bg-[#1D4ED8]/[0.03]'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <div
                          className="text-sm text-slate-900 truncate"
                          style={{ fontFamily: pair.displayFont, fontWeight: pair.displayWeight }}
                        >
                          {pair.name}
                        </div>
                        <div
                          className="text-[11px] text-slate-500 truncate"
                          style={{ fontFamily: pair.bodyFont }}
                        >
                          {pair.category}
                        </div>
                      </div>
                      <span
                        className="text-lg text-slate-700 shrink-0 pl-2"
                        style={{ fontFamily: pair.displayFont }}
                      >
                        Aa
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2.5 mt-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Display Font
                  </label>
                  <select
                    value={fontPairing.displayFont}
                    onChange={(e) => onUpdateCustomFont('displayFont', e.target.value)}
                    className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                  >
                    {AVAILABLE_FONTS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Body Font
                  </label>
                  <select
                    value={fontPairing.bodyFont}
                    onChange={(e) => onUpdateCustomFont('bodyFont', e.target.value)}
                    className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8]"
                  >
                    {AVAILABLE_FONTS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ASSETS & UPLOADS */}
        {activeTab === 'assets' && (
          <div className="space-y-5">
            {/* Upload Dropzone */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-900">
                  Upload Photos & Brand Assets
                </h2>
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
                {(
                  [
                    ['photo', 'Property'],
                    ['headshot', 'Headshot'],
                    ['logo', 'Logo'],
                    ['sticker', 'Overlay'],
                  ] as const
                ).map(([role, label]) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setUploadRole(role)}
                    className={`flex-1 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      uploadRole === role
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropActive(true);
                }}
                onDragLeave={() => setDropActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDropActive(false);
                  if (e.dataTransfer.files?.length) {
                    onUploadFiles(e.dataTransfer.files, uploadRole);
                  }
                }}
                className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
                  dropActive
                    ? 'border-[#1D4ED8] bg-[#1D4ED8]/5'
                    : 'border-slate-300 hover:border-slate-400 bg-slate-50/70'
                }`}
              >
                <Upload className="w-5 h-5 mx-auto text-slate-500 mb-1.5" />
                <div className="text-xs font-semibold text-slate-800">
                  Click or drop images here
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  PNG, JPG, SVG, or WebP · Applied as {uploadRole}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      onUploadFiles(e.target.files, uploadRole);
                      e.target.value = '';
                    }
                  }}
                />
              </div>
            </div>

            {/* Uploaded Assets Grid */}
            {uploadedAssets.length > 0 && (
              <div className="border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold text-slate-900">
                    Your Uploaded Assets
                  </h3>
                  <span className="text-[11px] text-slate-500 font-mono-tabular">
                    {uploadedAssets.length}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {uploadedAssets.map((asset) => (
                    <div
                      key={asset.id}
                      draggable
                      onDragStart={(e) =>
                        handleDragStartAsset(
                          e,
                          asset.src,
                          asset.category === 'logo' || asset.category === 'sticker'
                            ? 'logo'
                            : 'image',
                          asset.name
                        )
                      }
                      className="group relative rounded-lg border border-slate-200 bg-white overflow-hidden"
                    >
                      <div className="h-20 bg-slate-100 flex items-center justify-center overflow-hidden">
                        <img
                          src={asset.src}
                          alt={asset.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteUploadedAsset(asset.id)}
                        title="Remove asset"
                        className="absolute top-1 right-1 p-1 rounded bg-white/90 text-slate-700 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <div className="p-1.5 space-y-1">
                        <div className="text-[11px] font-medium text-slate-800 truncate">
                          {asset.name}
                        </div>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => onApplyPhotoToSlot(asset.src, 'primaryImage')}
                            className="flex-1 py-1 text-[10px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                          >
                            Set Main
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onAddCanvasAsset(
                                asset.src,
                                asset.category === 'logo' || asset.category === 'sticker'
                                  ? 'logo'
                                  : 'image',
                                asset.name
                              )
                            }
                            className="flex-1 py-1 text-[10px] font-medium bg-[#0F172A] hover:bg-slate-800 text-white rounded cursor-pointer"
                          >
                            Add Layer
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Add Elements */}
            <div className="border-t border-slate-100 pt-4">
              <h3 className="text-xs font-semibold text-slate-900 mb-2">
                Add Canvas Elements
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onAddQuickElement('text')}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-md border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Text Block</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAddQuickElement('badge')}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-md border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Status Tag</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAddQuickElement('shape')}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-md border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Accent Frame</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAddQuickElement('divider')}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-md border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Divider Line</span>
                </button>
              </div>
            </div>

            {/* Built-in Graphic Stamps */}
            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-slate-900">
                  Architectural Emblems
                </h3>
                <span className="text-[11px] text-slate-500">Drag or click</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {BUILTIN_GRAPHIC_ASSETS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    draggable
                    onDragStart={(e) =>
                      handleDragStartAsset(e, item.src, 'logo', item.name)
                    }
                    onClick={() => onAddCanvasAsset(item.src, 'logo', item.name)}
                    title={`Add ${item.name}`}
                    className="aspect-square rounded-lg border border-slate-200 bg-slate-800/90 p-2 hover:border-[#1D4ED8] transition-colors cursor-pointer flex items-center justify-center"
                  >
                    <img
                      src={item.src}
                      alt={item.name}
                      className="w-full h-full object-contain pointer-events-none"
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Curated Architectural Photo Library */}
            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-slate-900">
                  Property Photo Library
                </h3>
                <span className="text-[11px] text-slate-500">Drag onto canvas</span>
              </div>
              <div className="space-y-2">
                {CURATED_PHOTO_LIBRARY.map((photo) => (
                  <div
                    key={photo.id}
                    draggable
                    onDragStart={(e) =>
                      handleDragStartAsset(e, photo.src, 'image', photo.name)
                    }
                    className="flex items-center gap-2.5 p-1.5 rounded-lg border border-slate-200 bg-white hover:border-slate-300 transition-colors"
                  >
                    <img
                      src={photo.src}
                      alt={photo.name}
                      referrerPolicy="no-referrer"
                      className="w-16 h-12 rounded object-cover shrink-0 bg-slate-100"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {photo.name}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mb-1">
                        {photo.tag}
                      </div>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => onApplyPhotoToSlot(photo.src, 'primaryImage')}
                          className="px-2 py-0.5 text-[10px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                        >
                          Main Photo
                        </button>
                        <button
                          type="button"
                          onClick={() => onApplyPhotoToSlot(photo.src, 'secondaryImage')}
                          className="px-2 py-0.5 text-[10px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                        >
                          2nd Photo
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
