import React from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bookmark,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Trash2,
  Unlock,
} from 'lucide-react';
import { AVAILABLE_FONTS } from '../data/presets';
import { CanvasElement, PlatformPreset, SavedDraft } from '../types/studio';

interface RightInspectorPanelProps {
  platform: PlatformPreset;
  elements: CanvasElement[];
  selectedElement: CanvasElement | null;
  savedDrafts: SavedDraft[];
  onSelectElement: (id: string) => void;
  onUpdateElement: (id: string, patch: Partial<CanvasElement>, commitHistory?: boolean) => void;
  onTextChange: (el: CanvasElement, text: string) => void;
  onReorderLayer: (id: string, direction: 'up' | 'down') => void;
  onDuplicateElement: (id: string) => void;
  onDeleteElement: (id: string) => void;
  onCenterElement: (id: string, axis: 'x' | 'y') => void;
  onSaveDraft: () => void;
  onLoadDraft: (draft: SavedDraft) => void;
  onDeleteDraft: (id: string) => void;
}

export const RightInspectorPanel: React.FC<RightInspectorPanelProps> = ({
  platform,
  elements,
  selectedElement,
  savedDrafts,
  onSelectElement,
  onUpdateElement,
  onTextChange,
  onReorderLayer,
  onDuplicateElement,
  onDeleteElement,
  onCenterElement,
  onSaveDraft,
  onLoadDraft,
  onDeleteDraft,
}) => {
  const orderedLayers = elements.slice().sort((a, b) => b.zIndex - a.zIndex);

  return (
    <aside className="w-[290px] shrink-0 bg-white border-l border-slate-200 flex flex-col h-full overflow-y-auto studio-scroll">
      {/* Selected Layer Inspector */}
      <div className="p-4 border-b border-slate-200">
        {selectedElement ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 truncate">
                  {selectedElement.name}
                </div>
                <div className="text-[11px] text-slate-500 capitalize">
                  {selectedElement.kind} layer
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onDuplicateElement(selectedElement.id)}
                  title="Duplicate layer"
                  className="p-1.5 rounded border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateElement(selectedElement.id, {
                      locked: !selectedElement.locked,
                    })
                  }
                  title={selectedElement.locked ? 'Unlock layer' : 'Lock layer'}
                  className="p-1.5 rounded border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                >
                  {selectedElement.locked ? (
                    <Lock className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  ) : (
                    <Unlock className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteElement(selectedElement.id)}
                  title="Delete layer"
                  className="p-1.5 rounded border border-slate-200 hover:bg-red-50 hover:text-red-600 text-slate-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Position & Alignment */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-600">
                  Position & Size
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => onCenterElement(selectedElement.id, 'x')}
                    className="px-2 py-0.5 text-[10px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                  >
                    Center H
                  </button>
                  <button
                    type="button"
                    onClick={() => onCenterElement(selectedElement.id, 'y')}
                    className="px-2 py-0.5 text-[10px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                  >
                    Center V
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['x', 'X'],
                    ['y', 'Y'],
                    ['width', 'W'],
                    ['height', 'H'],
                  ] as const
                ).map(([field, label]) => (
                  <label
                    key={field}
                    className="flex items-center gap-2 px-2 py-1.5 rounded border border-slate-200 bg-slate-50/50"
                  >
                    <span className="text-[11px] font-medium text-slate-500 w-4">
                      {label}
                    </span>
                    <input
                      type="number"
                      value={selectedElement[field]}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, {
                          [field]: Number(e.target.value) || 0,
                        })
                      }
                      className="w-full text-xs font-mono-tabular bg-transparent text-slate-900 focus:outline-none"
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Opacity & Rotation */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                  <span>Opacity</span>
                  <span className="font-mono-tabular">
                    {Math.round(selectedElement.opacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={selectedElement.opacity}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.id, {
                      opacity: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#1D4ED8] cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                  <span>Rotate</span>
                  <span className="font-mono-tabular">
                    {selectedElement.rotation}°
                  </span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={selectedElement.rotation}
                  onChange={(e) =>
                    onUpdateElement(selectedElement.id, {
                      rotation: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#1D4ED8] cursor-pointer"
                />
              </div>
            </div>

            {/* Text Controls */}
            {(selectedElement.kind === 'text' || selectedElement.kind === 'badge') && (
              <div className="border-t border-slate-100 pt-3 space-y-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Text Content
                  </label>
                  <textarea
                    rows={2}
                    value={selectedElement.text || ''}
                    onChange={(e) => onTextChange(selectedElement, e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded focus:outline-none focus:border-[#1D4ED8] resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Font
                    </label>
                    <select
                      value={selectedElement.fontFamily || 'Playfair Display'}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, {
                          fontFamily: e.target.value,
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs bg-white border border-slate-200 rounded focus:outline-none"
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
                      Size (px)
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={180}
                      value={selectedElement.fontSize || 32}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, {
                          fontSize: Math.max(10, Number(e.target.value) || 12),
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-white border border-slate-200 rounded focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex border border-slate-200 rounded overflow-hidden">
                    {(
                      [
                        ['left', AlignLeft],
                        ['center', AlignCenter],
                        ['right', AlignRight],
                      ] as const
                    ).map(([align, Icon]) => (
                      <button
                        key={align}
                        type="button"
                        onClick={() =>
                          onUpdateElement(selectedElement.id, { textAlign: align })
                        }
                        className={`p-1.5 cursor-pointer ${
                          selectedElement.textAlign === align
                            ? 'bg-slate-900 text-white'
                            : 'bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>

                  <label className="flex items-center gap-1.5 px-2 py-1 border border-slate-200 rounded cursor-pointer">
                    <input
                      type="color"
                      value={selectedElement.color || '#0F172A'}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, { color: e.target.value })
                      }
                      className="w-4 h-4 bg-transparent border-0 cursor-pointer"
                    />
                    <span className="text-[11px] text-slate-700">Text</span>
                  </label>
                </div>
              </div>
            )}

            {/* Shape / Badge / Image Fill & Corner Radius */}
            {(selectedElement.kind === 'shape' ||
              selectedElement.kind === 'badge' ||
              selectedElement.kind === 'image') && (
              <div className="border-t border-slate-100 pt-3 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  {selectedElement.kind !== 'image' && (
                    <label className="flex items-center gap-2 px-2 py-1.5 border border-slate-200 rounded cursor-pointer">
                      <input
                        type="color"
                        value={
                          selectedElement.backgroundColor &&
                          selectedElement.backgroundColor !== 'transparent'
                            ? selectedElement.backgroundColor
                            : '#FFFFFF'
                        }
                        onChange={(e) =>
                          onUpdateElement(selectedElement.id, {
                            backgroundColor: e.target.value,
                          })
                        }
                        className="w-4 h-4 bg-transparent border-0 cursor-pointer"
                      />
                      <span className="text-[11px] text-slate-700">Fill</span>
                    </label>
                  )}

                  <label className="flex items-center gap-2 px-2 py-1.5 border border-slate-200 rounded cursor-pointer">
                    <span className="text-[11px] text-slate-600">Radius</span>
                    <input
                      type="number"
                      min={0}
                      max={120}
                      value={selectedElement.borderRadius || 0}
                      onChange={(e) =>
                        onUpdateElement(selectedElement.id, {
                          borderRadius: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full text-xs font-mono-tabular focus:outline-none"
                    />
                  </label>
                </div>

                {selectedElement.kind === 'image' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-600">
                      <span>Fade & Scrim Style</span>
                      <span className="font-mono-tabular">
                        {(selectedElement.overlayGradient || 'none').startsWith('fade-')
                          ? 'Edge Fade'
                          : `${Math.round((selectedElement.overlayOpacity || 0) * 100)}%`}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.85}
                      step={0.05}
                      value={selectedElement.overlayOpacity || 0}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        onUpdateElement(selectedElement.id, {
                          overlayOpacity: val,
                          overlayGradient:
                            val === 0
                              ? 'none'
                              : selectedElement.overlayGradient &&
                                  selectedElement.overlayGradient !== 'none'
                                ? selectedElement.overlayGradient
                                : 'bottom',
                        });
                      }}
                      className="w-full accent-[#1D4ED8] cursor-pointer"
                    />
                    <div className="grid grid-cols-2 gap-1">
                      {(
                        [
                          ['none', 'Non-Fade'],
                          ['bottom', 'Fade Scrim'],
                          ['full', 'Full Tint'],
                          ['fade-bottom-bg', 'Edge Fade'],
                        ] as const
                      ).map(([grad, label]) => (
                        <button
                          key={grad}
                          type="button"
                          onClick={() =>
                            onUpdateElement(selectedElement.id, {
                              overlayGradient: grad,
                              overlayOpacity:
                                grad === 'none'
                                  ? 0
                                  : grad.startsWith('fade-')
                                    ? 1
                                    : Math.max(selectedElement.overlayOpacity || 0.45, 0.35),
                            })
                          }
                          className={`py-1 px-1.5 text-[10px] font-medium rounded border cursor-pointer whitespace-nowrap ${
                            (selectedElement.overlayGradient || 'none') === grad
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="py-3 text-center space-y-1">
            <div className="text-xs font-semibold text-slate-800">
              Canvas Ready · {platform.ratioLabel}
            </div>
            <div className="text-[11px] text-slate-500">
              Click any layer to drag, resize, rotate, or double-click text to edit inline.
            </div>
          </div>
        )}
      </div>

      {/* Layer Stack */}
      <div className="p-4 border-b border-slate-200 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-900">Layers</h3>
          <span className="text-[11px] text-slate-500 font-mono-tabular">
            {orderedLayers.length}
          </span>
        </div>

        <div className="space-y-1 max-h-60 overflow-y-auto studio-scroll pr-1">
          {orderedLayers.map((el) => {
            const isSelected = selectedElement?.id === el.id;
            return (
              <div
                key={el.id}
                onClick={() => onSelectElement(el.id)}
                className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-md text-xs cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-[#1D4ED8]/10 text-[#1D4ED8] font-medium'
                    : 'hover:bg-slate-100 text-slate-700'
                }`}
              >
                <span className="truncate flex-1">{el.name}</span>
                <div
                  className="flex items-center gap-0.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onReorderLayer(el.id, 'up')}
                    title="Bring forward"
                    className="p-1 rounded hover:bg-white text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onReorderLayer(el.id, 'down')}
                    title="Send backward"
                    className="p-1 rounded hover:bg-white text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateElement(el.id, { visible: !el.visible })
                    }
                    title={el.visible ? 'Hide layer' : 'Show layer'}
                    className="p-1 rounded hover:bg-white text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {el.visible ? (
                      <Eye className="w-3 h-3" />
                    ) : (
                      <EyeOff className="w-3 h-3 text-slate-400" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Saved Drafts */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-900">Saved Drafts</h3>
          <button
            type="button"
            onClick={onSaveDraft}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 cursor-pointer whitespace-nowrap"
          >
            <Bookmark className="w-3 h-3" />
            <span>Save Current</span>
          </button>
        </div>

        {savedDrafts.length === 0 ? (
          <div className="text-[11px] text-slate-500 py-2">
            Save post variations locally to switch between listings or campaigns anytime.
          </div>
        ) : (
          <div className="space-y-1.5">
            {savedDrafts.map((draft) => (
              <div
                key={draft.id}
                className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-md border border-slate-200 bg-slate-50/60 hover:bg-slate-100/70 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onLoadDraft(draft)}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <div className="text-xs font-medium text-slate-900 truncate">
                    {draft.name}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono-tabular">
                    {draft.platformId}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteDraft(draft.id)}
                  title="Delete draft"
                  className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};
