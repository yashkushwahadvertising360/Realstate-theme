import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Share2,
  X,
} from 'lucide-react';
import { PLATFORM_PRESETS } from '../data/presets';
import {
  CanvasElement,
  ColorTheme,
  FontPairing,
  PlatformId,
  PlatformPreset,
  PropertyDetails,
  TemplateId,
} from '../types/studio';
import {
  exportDesignAsBlob,
  generateSocialCaption,
  renderDesignToCanvas,
} from '../utils/canvasExporter';
import {
  buildTemplateElements,
  LayoutVariation,
  reflowElementsProportionally,
} from '../utils/templates';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPlatform: PlatformPreset;
  elements: CanvasElement[];
  hasManualEdits: boolean;
  templateId: TemplateId;
  theme: ColorTheme;
  fontPairing: FontPairing;
  variation: LayoutVariation;
  property: PropertyDetails;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  currentPlatform,
  elements,
  hasManualEdits,
  templateId,
  theme,
  fontPairing,
  variation,
  property,
}) => {
  const [targetChannel, setTargetChannel] = useState<'Instagram' | 'Facebook'>(
    currentPlatform.platform
  );
  const [selectedExportPlatformId, setSelectedExportPlatformId] = useState<PlatformId>(
    currentPlatform.id
  );
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isRendering, setIsRendering] = useState(false);
  const [isBatchExporting, setIsBatchExporting] = useState(false);
  const [caption, setCaption] = useState('');
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setTargetChannel(currentPlatform.platform);
    setSelectedExportPlatformId(currentPlatform.id);
    setStatusMessage('');
  }, [isOpen, currentPlatform]);

  useEffect(() => {
    if (!isOpen) return;
    setCaption(generateSocialCaption(property, targetChannel));
  }, [isOpen, property, targetChannel]);

  const exportPlatform =
    PLATFORM_PRESETS.find((p) => p.id === selectedExportPlatformId) ||
    currentPlatform;

  const getElementsForPlatform = (target: PlatformPreset): CanvasElement[] => {
    if (target.id === currentPlatform.id) return elements;
    if (!hasManualEdits) {
      const rebuilt = buildTemplateElements(
        templateId,
        target,
        property,
        theme,
        fontPairing,
        variation
      );
      const extraCustom = elements.filter((el) => !el.bindingKey && el.kind === 'logo');
      return [...rebuilt, ...reflowElementsProportionally(extraCustom, currentPlatform, target)];
    }
    return reflowElementsProportionally(elements, currentPlatform, target);
  };

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setIsRendering(true);

    const targetElements = getElementsForPlatform(exportPlatform);
    renderDesignToCanvas(targetElements, exportPlatform, theme.background, property)
      .then((canvas) => {
        if (!active) return;
        setPreviewUrl(canvas.toDataURL('image/png'));
      })
      .finally(() => {
        if (active) setIsRendering(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, selectedExportPlatformId, format, elements, property, theme, fontPairing, templateId]);

  if (!isOpen) return null;

  const slug =
    property.headline
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'real-estate-post';

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadSingle = async () => {
    setIsRendering(true);
    try {
      const targetElements = getElementsForPlatform(exportPlatform);
      const blob = await exportDesignAsBlob(
        targetElements,
        exportPlatform,
        theme.background,
        property,
        format
      );
      triggerDownload(blob, `${slug}-${exportPlatform.id}.${format}`);
      setStatusMessage(
        `Downloaded ${exportPlatform.name} (${exportPlatform.ratioLabel}) as ${format.toUpperCase()}.`
      );
    } finally {
      setIsRendering(false);
    }
  };

  const handleDownloadAllSizes = async () => {
    setIsBatchExporting(true);
    try {
      const targets: PlatformId[] = ['ig-square', 'ig-portrait', 'ig-story', 'fb-feed'];
      for (const pid of targets) {
        const preset = PLATFORM_PRESETS.find((p) => p.id === pid);
        if (!preset) continue;
        const targetElements = getElementsForPlatform(preset);
        const blob = await exportDesignAsBlob(
          targetElements,
          preset,
          theme.background,
          property,
          format
        );
        triggerDownload(blob, `${slug}-${preset.id}.${format}`);
        await new Promise((r) => setTimeout(r, 180));
      }
      setStatusMessage('Exported all 4 auto-resized Instagram & Facebook formats.');
    } finally {
      setIsBatchExporting(false);
    }
  };

  const handleNativeShare = async () => {
    try {
      const targetElements = getElementsForPlatform(exportPlatform);
      const blob = await exportDesignAsBlob(
        targetElements,
        exportPlatform,
        theme.background,
        property,
        format
      );
      const file = new File([blob], `${slug}-${exportPlatform.id}.${format}`, {
        type: format === 'jpeg' ? 'image/jpeg' : 'image/png',
      });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `${property.status}: ${property.headline}`,
          text: caption,
        });
        setStatusMessage(`Shared to ${targetChannel} via system share sheet.`);
      } else {
        triggerDownload(blob, `${slug}-${exportPlatform.id}.${format}`);
        await navigator.clipboard?.writeText(caption);
        setStatusMessage(
          'Image downloaded and caption copied to clipboard — ready to drop into Instagram or Meta Business Suite.'
        );
      }
    } catch {
      // User canceled share dialog
    }
  };

  const handleCopyCaption = async () => {
    await navigator.clipboard?.writeText(caption);
    setCopiedCaption(true);
    setTimeout(() => setCopiedCaption(false), 2000);
  };

  const channelPresets = PLATFORM_PRESETS.filter(
    (p) => p.platform === targetChannel
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Export to Instagram & Facebook
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Native pixel-exact rendering with auto-resized platform ratios and ready-to-post listing copy.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-2">
          {/* Left: High-Res Render Preview */}
          <div className="bg-[#EEF0F4] p-6 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-slate-200 min-h-[340px]">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Export preview"
                className="max-h-[380px] max-w-full rounded shadow-lg border border-slate-200 bg-white object-contain"
              />
            ) : (
              <div className="w-64 h-64 rounded bg-slate-200 animate-pulse" />
            )}
            <div className="mt-3 text-xs text-slate-600 font-mono-tabular">
              {exportPlatform.name} · {exportPlatform.ratioLabel} px
            </div>
          </div>

          {/* Right: Export & Publish Controls */}
          <div className="p-6 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              {/* Platform Channel Selector */}
              <div className="flex gap-1 p-1 bg-slate-100 rounded-lg">
                {(['Instagram', 'Facebook'] as const).map((channel) => (
                  <button
                    key={channel}
                    type="button"
                    onClick={() => {
                      setTargetChannel(channel);
                      const first = PLATFORM_PRESETS.find((p) => p.platform === channel);
                      if (first) setSelectedExportPlatformId(first.id);
                    }}
                    className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      targetChannel === channel
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {channel}
                  </button>
                ))}
              </div>

              {/* Size Picker */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                  Auto-Resized Format
                </label>
                <div className="grid grid-cols-1 gap-1.5">
                  {channelPresets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSelectedExportPlatformId(preset.id)}
                      className={`flex items-center justify-between px-3 py-2 rounded-md border text-xs transition-colors cursor-pointer ${
                        selectedExportPlatformId === preset.id
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/5 text-[#1D4ED8] font-semibold'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span>{preset.name}</span>
                      <span className="font-mono-tabular text-[11px] opacity-80">
                        {preset.ratioLabel}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* File Type */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800">
                  Image File Format
                </span>
                <div className="flex gap-1 p-1 bg-slate-100 rounded-md">
                  {(['png', 'jpeg'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setFormat(fmt)}
                      className={`px-3 py-1 text-xs font-medium uppercase rounded cursor-pointer ${
                        format === fmt
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Caption Box */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-800">
                    {targetChannel} Listing Caption
                  </label>
                  <button
                    type="button"
                    onClick={handleCopyCaption}
                    className="flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    {copiedCaption ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Caption</span>
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-[#1D4ED8] text-slate-800"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              {statusMessage && (
                <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2">
                  {statusMessage}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={isRendering}
                  onClick={handleDownloadSingle}
                  className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-4 h-4" />
                  <span>Download {exportPlatform.shortName}</span>
                </button>

                <button
                  type="button"
                  disabled={isRendering}
                  onClick={handleNativeShare}
                  className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#1D4ED8] hover:bg-blue-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Send to {targetChannel}</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  disabled={isBatchExporting}
                  onClick={handleDownloadAllSizes}
                  className="text-xs font-medium text-slate-700 hover:text-slate-900 underline underline-offset-2 cursor-pointer disabled:opacity-50"
                >
                  {isBatchExporting
                    ? 'Rendering all 4 sizes...'
                    : 'Download All 4 IG & FB Sizes'}
                </button>

                <a
                  href={
                    targetChannel === 'Instagram'
                      ? 'https://www.instagram.com/'
                      : 'https://business.facebook.com/latest/composer'
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#1D4ED8]"
                >
                  <span>
                    Open {targetChannel === 'Instagram' ? 'Instagram' : 'Meta Composer'}
                  </span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
