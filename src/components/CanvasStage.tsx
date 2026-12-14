import React, { useEffect, useRef, useState } from 'react';
import { Home, RotateCw } from 'lucide-react';
import {
  CanvasElement,
  PlatformPreset,
  PropertyDetails,
} from '../types/studio';

interface CanvasStageProps {
  platform: PlatformPreset;
  backgroundColor: string;
  elements: CanvasElement[];
  property: PropertyDetails;
  selectedId: string | null;
  zoomMode: 'fit' | number;
  snapEnabled: boolean;
  onSelectElement: (id: string | null) => void;
  onUpdateElement: (id: string, patch: Partial<CanvasElement>, commitHistory?: boolean) => void;
  onTextChange: (el: CanvasElement, newText: string) => void;
  onDropAssetOnCanvas: (
    payload: { src: string; kind: 'image' | 'logo'; name: string },
    canvasX: number,
    canvasY: number,
    targetElementId?: string
  ) => void;
  onDropLocalFiles: (files: FileList, canvasX?: number, canvasY?: number) => void;
}

type DragMode =
  | { type: 'move'; id: string; startX: number; startY: number; origX: number; origY: number }
  | {
      type: 'resize';
      id: string;
      handle: 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w';
      startX: number;
      startY: number;
      origX: number;
      origY: number;
      origW: number;
      origH: number;
    }
  | {
      type: 'rotate';
      id: string;
      centerX: number;
      centerY: number;
      startAngle: number;
      origRotation: number;
    };

export const CanvasStage: React.FC<CanvasStageProps> = ({
  platform,
  backgroundColor,
  elements,
  property,
  selectedId,
  zoomMode,
  snapEnabled,
  onSelectElement,
  onUpdateElement,
  onTextChange,
  onDropAssetOnCanvas,
  onDropLocalFiles,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const artboardRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState({ width: 800, height: 700 });
  const [dragState, setDragState] = useState<DragMode | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [snapGuides, setSnapGuides] = useState<{ x: number | null; y: number | null }>({
    x: null,
    y: null,
  });
  const [isDragOver, setIsDragOver] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const node = viewportRef.current;
    if (!node) return;
    const updateSize = () => {
      setContainerSize({
        width: node.clientWidth,
        height: node.clientHeight,
      });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const fitScale = Math.min(
    (containerSize.width - 72) / platform.width,
    (containerSize.height - 72) / platform.height,
    1
  );
  const scale = zoomMode === 'fit' ? Math.max(0.18, fitScale) : zoomMode;

  useEffect(() => {
    if (!dragState) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (dragState.type === 'move') {
        const dx = (e.clientX - dragState.startX) / scale;
        const dy = (e.clientY - dragState.startY) / scale;
        const el = elements.find((item) => item.id === dragState.id);
        if (!el) return;

        let nextX = Math.round(dragState.origX + dx);
        let nextY = Math.round(dragState.origY + dy);
        let guideX: number | null = null;
        let guideY: number | null = null;

        if (snapEnabled) {
          const threshold = 10;
          const elCenterX = nextX + el.width / 2;
          const elCenterY = nextY + el.height / 2;
          const boardCenterX = platform.width / 2;
          const boardCenterY = platform.height / 2;
          const margin = 56;

          if (Math.abs(elCenterX - boardCenterX) < threshold) {
            nextX = Math.round(boardCenterX - el.width / 2);
            guideX = boardCenterX;
          } else if (Math.abs(nextX - margin) < threshold) {
            nextX = margin;
            guideX = margin;
          } else if (Math.abs(nextX + el.width - (platform.width - margin)) < threshold) {
            nextX = platform.width - margin - el.width;
            guideX = platform.width - margin;
          }

          if (Math.abs(elCenterY - boardCenterY) < threshold) {
            nextY = Math.round(boardCenterY - el.height / 2);
            guideY = boardCenterY;
          } else if (Math.abs(nextY - margin) < threshold) {
            nextY = margin;
            guideY = margin;
          } else if (Math.abs(nextY + el.height - (platform.height - margin)) < threshold) {
            nextY = platform.height - margin - el.height;
            guideY = platform.height - margin;
          }
        }

        setSnapGuides({ x: guideX, y: guideY });
        onUpdateElement(dragState.id, { x: nextX, y: nextY }, false);
      } else if (dragState.type === 'resize') {
        const dx = (e.clientX - dragState.startX) / scale;
        const dy = (e.clientY - dragState.startY) / scale;
        let { origX: x, origY: y, origW: w, origH: h } = dragState;
        const minSize = 36;

        if (dragState.handle.includes('e')) {
          w = Math.max(minSize, Math.round(dragState.origW + dx));
        }
        if (dragState.handle.includes('s')) {
          h = Math.max(minSize, Math.round(dragState.origH + dy));
        }
        if (dragState.handle.includes('w')) {
          const nextW = Math.max(minSize, Math.round(dragState.origW - dx));
          x = Math.round(dragState.origX + (dragState.origW - nextW));
          w = nextW;
        }
        if (dragState.handle.includes('n')) {
          const nextH = Math.max(minSize, Math.round(dragState.origH - dy));
          y = Math.round(dragState.origY + (dragState.origH - nextH));
          h = nextH;
        }

        onUpdateElement(dragState.id, { x, y, width: w, height: h }, false);
      } else if (dragState.type === 'rotate') {
        const angle =
          Math.atan2(e.clientY - dragState.centerY, e.clientX - dragState.centerX) *
          (180 / Math.PI);
        let nextRotation = Math.round(dragState.origRotation + (angle - dragState.startAngle));
        if (Math.abs(nextRotation % 90) < 4) {
          nextRotation = Math.round(nextRotation / 90) * 90;
        }
        onUpdateElement(dragState.id, { rotation: nextRotation }, false);
      }
    };

    const handlePointerUp = () => {
      setDragState(null);
      setSnapGuides({ x: null, y: null });
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [dragState, elements, onUpdateElement, platform.height, platform.width, scale, snapEnabled]);

  const sortedElements = elements
    .filter((e) => e.visible)
    .slice()
    .sort((a, b) => a.zIndex - b.zIndex);

  const selectedElement = elements.find((e) => e.id === selectedId);

  const startMove = (e: React.PointerEvent, el: CanvasElement) => {
    if (editingId === el.id) return;
    e.stopPropagation();
    onSelectElement(el.id);
    if (el.locked) return;
    setDragState({
      type: 'move',
      id: el.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: el.x,
      origY: el.y,
    });
  };

  const startResize = (
    e: React.PointerEvent,
    el: CanvasElement,
    handle: 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w'
  ) => {
    e.stopPropagation();
    if (el.locked) return;
    setDragState({
      type: 'resize',
      id: el.id,
      handle,
      startX: e.clientX,
      startY: e.clientY,
      origX: el.x,
      origY: el.y,
      origW: el.width,
      origH: el.height,
    });
  };

  const startRotate = (e: React.PointerEvent, el: CanvasElement) => {
    e.stopPropagation();
    if (el.locked || !artboardRef.current) return;
    const rect = artboardRef.current.getBoundingClientRect();
    const cx = rect.left + (el.x + el.width / 2) * scale;
    const cy = rect.top + (el.y + el.height / 2) * scale;
    const startAngle =
      Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
    setDragState({
      type: 'rotate',
      id: el.id,
      centerX: cx,
      centerY: cy,
      startAngle,
      origRotation: el.rotation || 0,
    });
  };

  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    if (!artboardRef.current) return;
    const rect = artboardRef.current.getBoundingClientRect();
    const canvasX = Math.round((e.clientX - rect.left) / scale);
    const canvasY = Math.round((e.clientY - rect.top) / scale);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onDropLocalFiles(e.dataTransfer.files, canvasX, canvasY);
      return;
    }

    const raw = e.dataTransfer.getData('application/x-keystone-asset');
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as { src: string; kind: 'image' | 'logo'; name: string };
        // Check if dropped directly onto an existing image element to swap photo cleanly
        const hitImage = sortedElements
          .slice()
          .reverse()
          .find(
            (el) =>
              el.kind === 'image' &&
              canvasX >= el.x &&
              canvasX <= el.x + el.width &&
              canvasY >= el.y &&
              canvasY <= el.y + el.height
          );
        onDropAssetOnCanvas(parsed, canvasX, canvasY, hitImage?.id);
      } catch {
        // Ignore malformed drag payload
      }
    }
  };

  const renderElementContent = (el: CanvasElement) => {
    const isEditing = editingId === el.id;

    if (el.kind === 'image' || el.kind === 'logo') {
      const hasFailed = el.imageSrc ? brokenImages[el.id + el.imageSrc] : true;
      return (
        <div
          className="w-full h-full relative overflow-hidden"
          style={{
            borderRadius: el.borderRadius ? `${el.borderRadius}px` : undefined,
            border:
              el.borderWidth && el.borderColor
                ? `${el.borderWidth}px solid ${el.borderColor}`
                : undefined,
            boxShadow: el.shadow ? '0 16px 40px rgba(15, 23, 42, 0.24)' : undefined,
          }}
        >
          {el.imageSrc && !hasFailed ? (
            <img
              src={el.imageSrc}
              alt={el.name}
              referrerPolicy="no-referrer"
              draggable={false}
              onError={() =>
                setBrokenImages((prev) => ({
                  ...prev,
                  [el.id + (el.imageSrc || '')]: true,
                }))
              }
              className="w-full h-full select-none pointer-events-none"
              style={{ objectFit: el.objectFit || 'cover' }}
            />
          ) : (
            <div className="w-full h-full bg-slate-200 flex flex-col items-center justify-center gap-2 text-slate-500">
              <Home className="w-10 h-10 opacity-50" />
              <span className="text-sm font-medium">{el.name}</span>
            </div>
          )}

          {el.overlayGradient && el.overlayGradient !== 'none' && (() => {
            const color = el.overlayColor || '#0F172A';
            const op = el.overlayOpacity ?? 0.55;
            const isBgFade = el.overlayGradient.startsWith('fade-');
            let bgStyle = color;

            if (el.overlayGradient === 'full') {
              bgStyle = color;
            } else if (el.overlayGradient === 'bottom') {
              bgStyle = `linear-gradient(to top, ${color} 0%, rgba(15,23,42,0.42) 52%, transparent 100%)`;
            } else if (el.overlayGradient === 'top') {
              bgStyle = `linear-gradient(to bottom, ${color} 0%, transparent 70%)`;
            } else if (el.overlayGradient === 'left') {
              bgStyle = `linear-gradient(to right, ${color} 0%, transparent 72%)`;
            } else if (el.overlayGradient === 'right') {
              bgStyle = `linear-gradient(to left, ${color} 0%, transparent 72%)`;
            } else if (el.overlayGradient === 'fade-bottom-bg') {
              bgStyle = `linear-gradient(to top, ${color} 2%, transparent 56%)`;
            } else if (el.overlayGradient === 'fade-top-bg') {
              bgStyle = `linear-gradient(to bottom, ${color} 2%, transparent 56%)`;
            } else if (el.overlayGradient === 'fade-left-bg') {
              bgStyle = `linear-gradient(to right, ${color} 2%, transparent 54%)`;
            } else if (el.overlayGradient === 'fade-right-bg') {
              bgStyle = `linear-gradient(to left, ${color} 2%, transparent 54%)`;
            }

            return (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: bgStyle,
                  opacity: isBgFade ? 1 : op,
                }}
              />
            );
          })()}
        </div>
      );
    }

    if (el.kind === 'shape') {
      return (
        <div
          className="w-full h-full"
          style={{
            backgroundColor: el.backgroundColor || 'transparent',
            borderRadius: el.borderRadius ? `${el.borderRadius}px` : undefined,
            border:
              el.borderWidth && el.borderColor
                ? `${el.borderWidth}px solid ${el.borderColor}`
                : undefined,
            boxShadow: el.shadow ? '0 20px 50px rgba(15, 23, 42, 0.22)' : undefined,
          }}
        />
      );
    }

    if (el.kind === 'divider') {
      return (
        <div className="w-full h-full flex items-center">
          <div
            className="w-full"
            style={{
              height: `${Math.max(2, el.borderWidth || 2)}px`,
              backgroundColor: el.backgroundColor || el.color || '#CBD5E1',
            }}
          />
        </div>
      );
    }

    if (el.kind === 'badge') {
      return (
        <div
          className="w-full h-full flex items-center justify-center px-3 select-none"
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (!el.locked) setEditingId(el.id);
          }}
          style={{
            backgroundColor: el.backgroundColor || '#0F172A',
            color: el.color || '#FFFFFF',
            borderRadius: el.borderRadius ? `${el.borderRadius}px` : '4px',
            border:
              el.borderWidth && el.borderColor
                ? `${el.borderWidth}px solid ${el.borderColor}`
                : undefined,
            fontFamily: el.fontFamily || 'DM Sans',
            fontSize: `${el.fontSize || 18}px`,
            fontWeight: el.fontWeight || 700,
            letterSpacing: el.letterSpacing ? `${el.letterSpacing}px` : '2px',
            textTransform: el.textTransform || 'uppercase',
            textAlign: el.textAlign || 'center',
          }}
        >
          {isEditing ? (
            <input
              autoFocus
              value={el.text || ''}
              onChange={(e) => onTextChange(el, e.target.value)}
              onBlur={() => setEditingId(null)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === 'Escape') setEditingId(null);
              }}
              className="w-full bg-transparent text-center outline-none"
              style={{ color: 'inherit', font: 'inherit', letterSpacing: 'inherit' }}
            />
          ) : (
            <span className="truncate">{el.text}</span>
          )}
        </div>
      );
    }

    if (el.kind === 'text') {
      return (
        <div
          className="w-full h-full"
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (!el.locked) setEditingId(el.id);
          }}
          style={{
            fontFamily: el.fontFamily || 'Playfair Display',
            fontSize: `${el.fontSize || 32}px`,
            fontWeight: el.fontWeight || 500,
            fontStyle: el.fontStyle || 'normal',
            lineHeight: el.lineHeight || 1.2,
            letterSpacing: el.letterSpacing ? `${el.letterSpacing}px` : undefined,
            textTransform: el.textTransform || 'none',
            textAlign: el.textAlign || 'left',
            color: el.color || '#0F172A',
          }}
        >
          {isEditing ? (
            <textarea
              autoFocus
              value={el.text || ''}
              onChange={(e) => onTextChange(el, e.target.value)}
              onBlur={() => setEditingId(null)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditingId(null);
              }}
              className="w-full h-full bg-transparent resize-none outline-none"
              style={{
                color: 'inherit',
                font: 'inherit',
                lineHeight: 'inherit',
                textAlign: el.textAlign || 'left',
              }}
            />
          ) : (
            <div className="w-full h-full whitespace-pre-wrap break-words select-none">
              {el.text}
            </div>
          )}
        </div>
      );
    }

    if (el.kind === 'specs') {
      return (
        <div
          className="w-full h-full flex items-center select-none"
          style={{
            backgroundColor: el.backgroundColor || 'transparent',
            borderTop: `1.5px solid ${el.borderColor || 'rgba(148,163,184,0.35)'}`,
            borderRadius: el.borderRadius ? `${el.borderRadius}px` : undefined,
            color: el.color || '#0F172A',
            fontFamily: el.fontFamily || 'DM Sans',
            fontSize: `${el.fontSize || 22}px`,
            fontWeight: 600,
            justifyContent:
              el.textAlign === 'center'
                ? 'center'
                : el.textAlign === 'right'
                  ? 'flex-end'
                  : 'flex-start',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <span>
            {property.beds} Beds &nbsp;·&nbsp; {property.baths} Baths &nbsp;·&nbsp; {property.sqft} Sq Ft
          </span>
        </div>
      );
    }

    if (el.kind === 'agent-card') {
      const avatarSize = Math.min(el.height - 10, 62);
      return (
        <div
          className="w-full h-full flex items-center select-none"
          style={{
            backgroundColor: el.backgroundColor || 'transparent',
            borderRadius: el.borderRadius ? `${el.borderRadius}px` : undefined,
            paddingLeft: el.paddingX ? `${el.paddingX}px` : undefined,
            paddingRight: el.paddingX ? `${el.paddingX}px` : undefined,
            gap: '16px',
          }}
        >
          {property.agentHeadshot && (
            <img
              src={property.agentHeadshot}
              alt={property.agentName}
              referrerPolicy="no-referrer"
              draggable={false}
              className="rounded-full object-cover shrink-0 pointer-events-none"
              style={{ width: `${avatarSize}px`, height: `${avatarSize}px` }}
            />
          )}
          <div className="min-w-0 flex flex-col justify-center">
            <div
              className="truncate font-semibold"
              style={{
                fontFamily: el.fontFamily || 'DM Sans',
                fontSize: `${el.fontSize || 20}px`,
                color: el.color || '#0F172A',
              }}
            >
              {property.agentName} &nbsp;·&nbsp; {property.brokerage}
            </div>
            <div
              className="truncate opacity-85"
              style={{
                fontFamily: el.fontFamily || 'DM Sans',
                fontSize: `${Math.round((el.fontSize || 20) * 0.85)}px`,
                color: el.borderColor || el.color || '#64748B',
              }}
            >
              {property.contact}
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  const handleSize = Math.max(8, Math.round(10 / scale));

  return (
    <div
      ref={viewportRef}
      onClick={() => {
        setEditingId(null);
        onSelectElement(null);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleCanvasDrop}
      className="flex-1 studio-canvas-backdrop relative overflow-auto flex items-center justify-center p-6 select-none"
    >
      {/* Wrapper matched to scaled pixel size so scrollbars & centering work smoothly */}
      <div
        className="relative shrink-0 transition-shadow duration-150"
        style={{
          width: `${platform.width * scale}px`,
          height: `${platform.height * scale}px`,
          boxShadow: isDragOver
            ? '0 0 0 3px #1D4ED8, 0 24px 60px rgba(15, 23, 42, 0.22)'
            : '0 24px 60px rgba(15, 23, 42, 0.16), 0 0 0 1px rgba(15, 23, 42, 0.08)',
        }}
      >
        <div
          ref={artboardRef}
          onClick={(e) => e.stopPropagation()}
          className="origin-top-left relative overflow-hidden"
          style={{
            width: `${platform.width}px`,
            height: `${platform.height}px`,
            transform: `scale(${scale})`,
            backgroundColor,
          }}
        >
          {sortedElements.map((el) => {
            const isSelected = el.id === selectedId;
            return (
              <div
                key={el.id}
                onPointerDown={(e) => startMove(e, el)}
                style={{
                  position: 'absolute',
                  left: `${el.x}px`,
                  top: `${el.y}px`,
                  width: `${el.width}px`,
                  height: `${el.height}px`,
                  opacity: el.opacity,
                  transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                  zIndex: el.zIndex,
                  cursor: el.locked ? 'default' : dragState?.type === 'move' ? 'grabbing' : 'grab',
                }}
                className="group"
              >
                {renderElementContent(el)}

                {/* Hover outline */}
                {!isSelected && !el.locked && (
                  <div
                    className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-100"
                    style={{
                      outline: `${Math.max(1.5, 1.5 / scale)}px dashed rgba(29, 78, 216, 0.55)`,
                    }}
                  />
                )}

                {/* Selection bounding box + 8 resize handles + rotation handle */}
                {isSelected && (
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      outline: `${Math.max(2, 2 / scale)}px solid #1D4ED8`,
                    }}
                  >
                    {!el.locked && (
                      <>
                        {(
                          [
                            ['nw', -handleSize / 2, -handleSize / 2, 'nwse-resize'],
                            ['ne', el.width - handleSize / 2, -handleSize / 2, 'nesw-resize'],
                            ['sw', -handleSize / 2, el.height - handleSize / 2, 'nesw-resize'],
                            ['se', el.width - handleSize / 2, el.height - handleSize / 2, 'nwse-resize'],
                            ['n', el.width / 2 - handleSize / 2, -handleSize / 2, 'ns-resize'],
                            ['s', el.width / 2 - handleSize / 2, el.height - handleSize / 2, 'ns-resize'],
                            ['w', -handleSize / 2, el.height / 2 - handleSize / 2, 'ew-resize'],
                            ['e', el.width - handleSize / 2, el.height / 2 - handleSize / 2, 'ew-resize'],
                          ] as const
                        ).map(([handle, left, top, cursor]) => (
                          <div
                            key={handle}
                            onPointerDown={(e) => startResize(e, el, handle)}
                            className="absolute bg-white border-2 border-[#1D4ED8] rounded-[2px] pointer-events-auto"
                            style={{
                              width: `${handleSize}px`,
                              height: `${handleSize}px`,
                              left: `${left}px`,
                              top: `${top}px`,
                              cursor,
                            }}
                          />
                        ))}

                        {/* Rotate handle */}
                        <div
                          onPointerDown={(e) => startRotate(e, el)}
                          title="Drag to rotate"
                          className="absolute bg-white border-2 border-[#1D4ED8] rounded-full flex items-center justify-center pointer-events-auto cursor-grab"
                          style={{
                            width: `${Math.max(18, 24 / scale)}px`,
                            height: `${Math.max(18, 24 / scale)}px`,
                            left: `${el.width / 2 - Math.max(9, 12 / scale)}px`,
                            top: `${-Math.max(28, 36 / scale)}px`,
                          }}
                        >
                          <RotateCw
                            className="text-[#1D4ED8]"
                            style={{
                              width: `${Math.max(10, 13 / scale)}px`,
                              height: `${Math.max(10, 13 / scale)}px`,
                            }}
                          />
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Smart Snap Guides */}
          {snapGuides.x !== null && (
            <div
              className="absolute top-0 bottom-0 pointer-events-none z-[999]"
              style={{
                left: `${snapGuides.x}px`,
                width: `${Math.max(1.5, 1.5 / scale)}px`,
                backgroundColor: '#1D4ED8',
              }}
            />
          )}
          {snapGuides.y !== null && (
            <div
              className="absolute left-0 right-0 pointer-events-none z-[999]"
              style={{
                top: `${snapGuides.y}px`,
                height: `${Math.max(1.5, 1.5 / scale)}px`,
                backgroundColor: '#1D4ED8',
              }}
            />
          )}
        </div>
      </div>

      {/* Subtle floating live coordinate readout only while actively dragging/resizing */}
      {dragState && selectedElement && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-[#0F172A] text-white px-3 py-1.5 rounded-md text-xs font-mono-tabular shadow-lg pointer-events-none z-50">
          X {selectedElement.x} · Y {selectedElement.y} · {selectedElement.width} × {selectedElement.height}
          {selectedElement.rotation ? ` · ${selectedElement.rotation}°` : ''}
        </div>
      )}
    </div>
  );
};
