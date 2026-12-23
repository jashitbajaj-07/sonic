import { useCallback, useEffect, useState } from 'react';
import {
  Columns2,
  ExternalLink,
  PanelRight,
  RotateCcw,
  RotateCw,
  Square,
} from 'lucide-react';
import { DeviceFrame } from './components/DeviceFrame';
import { InspectorPanel } from './components/InspectorPanel';
import {
  DEFAULT_PREVIEW_URL,
  LayoutMode,
  SiteInspectionResult,
  VIEWPORT_PRESETS,
  ViewportPresetId,
  ZoomMode,
} from './types/preview';
import { inspectLiveUrl, normalizePreviewUrl } from './utils/inspectUrl';

const ZOOM_OPTIONS: { label: string; value: ZoomMode }[] = [
  { label: 'Auto', value: 'auto' },
  { label: '50%', value: 0.5 },
  { label: '75%', value: 0.75 },
  { label: '100%', value: 1 },
];

export default function App() {
  const [activeUrl, setActiveUrl] = useState(DEFAULT_PREVIEW_URL);
  const [urlInput, setUrlInput] = useState(DEFAULT_PREVIEW_URL);
  const [urlError, setUrlError] = useState<string | null>(null);

  const [presetId, setPresetId] = useState<ViewportPresetId>('full');
  const [isLandscape, setIsLandscape] = useState(false);
  const [customSize, setCustomSize] = useState({ width: 1280, height: 800 });
  const [zoom, setZoom] = useState<ZoomMode>('auto');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('single');
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [inspection, setInspection] = useState<SiteInspectionResult>({
    status: 'idle',
    url: DEFAULT_PREVIEW_URL,
    fonts: [],
    stylesheetCount: 0,
    scriptCount: 0,
  });

  const runInspection = useCallback((targetUrl: string, signal?: AbortSignal) => {
    setInspection((prev) => ({
      ...prev,
      status: 'loading',
      url: targetUrl,
    }));

    inspectLiveUrl(targetUrl, signal)
      .then((result) => {
        setInspection(result);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    runInspection(activeUrl, controller.signal);
    return () => controller.abort();
  }, [activeUrl, runInspection]);

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizePreviewUrl(urlInput);
    if (!normalized.valid) {
      setUrlError(normalized.error || 'Invalid URL');
      return;
    }
    setUrlError(null);
    setUrlInput(normalized.url);
    if (normalized.url === activeUrl) {
      setReloadKey((k) => k + 1);
      runInspection(normalized.url);
    } else {
      setActiveUrl(normalized.url);
    }
  };

  const handleResetDefault = () => {
    setUrlError(null);
    setUrlInput(DEFAULT_PREVIEW_URL);
    setActiveUrl(DEFAULT_PREVIEW_URL);
    setReloadKey((k) => k + 1);
  };

  const handleSelectPreset = (nextPreset: ViewportPresetId) => {
    setPresetId(nextPreset);
    setLayoutMode('single');
    setIsLandscape(false);
  };

  const handleApplyCustomSize = (width: number, height: number) => {
    setCustomSize({ width, height });
    setPresetId('custom');
    setLayoutMode('single');
    setIsLandscape(false);
  };

  const currentPreset = VIEWPORT_PRESETS.find((p) => p.id === presetId);
  const rawWidth = presetId === 'custom' ? customSize.width : (currentPreset?.width ?? 0);
  const rawHeight = presetId === 'custom' ? customSize.height : (currentPreset?.height ?? 0);

  const canRotate =
    layoutMode === 'single' &&
    (presetId === 'tablet' || presetId === 'mobile' || presetId === 'custom');

  const activeWidth = canRotate && isLandscape ? rawHeight : rawWidth;
  const activeHeight = canRotate && isLandscape ? rawWidth : rawHeight;
  const activeLabel =
    presetId === 'custom'
      ? 'Custom'
      : (currentPreset?.label ?? 'Fill Canvas');

  const roundedVariant =
    presetId === 'mobile'
      ? 'mobile'
      : presetId === 'tablet'
        ? 'tablet'
        : presetId === 'full'
          ? 'none'
          : 'desktop';

  const isDefaultUrl = activeUrl === DEFAULT_PREVIEW_URL;

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0B0D10] text-zinc-100 overflow-hidden">
      {/* Top Bar: strict 3-zone contract */}
      <header className="h-14 shrink-0 flex items-center justify-between gap-8 px-4 sm:px-6 border-b border-zinc-800 bg-[#111318]">
        <a
          href="#preview-stage"
          onClick={(e) => {
            e.preventDefault();
            handleSelectPreset('full');
          }}
          className="font-display text-base font-semibold tracking-tight text-zinc-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 rounded"
        >
          Sonic Studio Preview
        </a>

        <nav
          aria-label="Viewport presets"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {VIEWPORT_PRESETS.map((preset) => {
            const active = layoutMode === 'single' && presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  active
                    ? 'text-zinc-100 border-amber-400'
                    : 'text-zinc-400 border-transparent hover:text-zinc-200'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <a
            href={activeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-zinc-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
          >
            <span>Open Live Site</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </header>

      {/* Workspace Controls Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-2.5 border-b border-zinc-800/90 bg-[#0E1015]">
        <form
          onSubmit={handleUrlSubmit}
          className="flex items-center gap-2 flex-1 min-w-[240px] max-w-2xl"
        >
          <div className="relative flex-1 min-w-0">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                if (urlError) setUrlError(null);
              }}
              aria-label="Preview URL"
              placeholder="https://sonic-orpin.vercel.app/"
              className="w-full h-9 px-3 text-xs font-mono bg-[#090B0E] border border-zinc-800 rounded-md text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400 transition-colors"
            />
          </div>
          <button
            type="submit"
            className="h-9 px-3.5 text-xs font-medium text-zinc-100 bg-zinc-800 hover:bg-zinc-700 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            Preview
          </button>
          {!isDefaultUrl && (
            <button
              type="button"
              onClick={handleResetDefault}
              className="h-9 px-3 text-xs font-medium text-zinc-400 hover:text-zinc-100 border border-zinc-800 hover:border-zinc-700 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="h-9 w-9 inline-flex items-center justify-center text-zinc-400 hover:text-zinc-100 border border-zinc-800 hover:border-zinc-700 rounded-md transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
            aria-label="Reload preview"
            title="Reload preview"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto max-w-full">
          {/* Mobile viewport quick selector (shown below md breakpoint) */}
          <div className="flex md:hidden items-center gap-1 p-0.5 bg-[#090B0E] border border-zinc-800 rounded-md">
            {VIEWPORT_PRESETS.map((preset) => {
              const active = layoutMode === 'single' && presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`px-2 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {preset.id === 'full' ? 'Fill' : preset.label}
                </button>
              );
            })}
          </div>

          {/* Layout mode segmented control: Single vs Compare */}
          <div
            className="flex items-center gap-1 p-0.5 bg-[#090B0E] border border-zinc-800 rounded-md shrink-0"
            role="group"
            aria-label="Preview layout mode"
          >
            <button
              type="button"
              onClick={() => setLayoutMode('single')}
              className={`h-7 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                layoutMode === 'single'
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Square className="w-3.5 h-3.5" />
              <span>Single</span>
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('compare')}
              className={`h-7 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                layoutMode === 'compare'
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>Compare</span>
            </button>
          </div>

          {/* Rotate control for Tablet/Mobile/Custom */}
          {canRotate && (
            <button
              type="button"
              onClick={() => setIsLandscape((prev) => !prev)}
              className={`h-8 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                isLandscape
                  ? 'border-amber-400/60 text-amber-300 bg-amber-400/10'
                  : 'border-zinc-800 text-zinc-300 hover:text-zinc-100 hover:border-zinc-700'
              }`}
              title="Rotate viewport orientation"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isLandscape ? 'Landscape' : 'Portrait'}</span>
            </button>
          )}

          {/* Zoom selector when framed */}
          {(layoutMode === 'compare' || presetId !== 'full') && (
            <div
              className="hidden sm:flex items-center gap-0.5 p-0.5 bg-[#090B0E] border border-zinc-800 rounded-md shrink-0"
              role="group"
              aria-label="Zoom level"
            >
              {ZOOM_OPTIONS.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setZoom(opt.value)}
                  className={`h-7 px-2 text-xs font-mono tabular-nums rounded transition-colors whitespace-nowrap shrink-0 ${
                    zoom === opt.value
                      ? 'bg-zinc-800 text-zinc-100'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {/* Inspector Toggle */}
          <button
            type="button"
            onClick={() => setInspectorOpen((prev) => !prev)}
            className={`h-8 px-3 inline-flex items-center gap-1.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
              inspectorOpen
                ? 'border-amber-400/60 text-amber-300 bg-amber-400/10'
                : 'border-zinc-800 text-zinc-300 hover:text-zinc-100 hover:border-zinc-700'
            }`}
            aria-expanded={inspectorOpen}
          >
            <PanelRight className="w-3.5 h-3.5" />
            <span>Site Info</span>
          </button>
        </div>
      </div>

      {urlError && (
        <div
          role="alert"
          className="px-6 py-2 text-xs text-red-300 bg-red-950/60 border-b border-red-900/60"
        >
          {urlError}
        </div>
      )}

      {/* Main Preview Stage + Optional Right Inspector */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        <main
          id="preview-stage"
          className={`flex-1 min-w-0 min-h-0 overflow-hidden ${
            layoutMode === 'single' && presetId === 'full' ? 'bg-[#09090B]' : 'studio-grid-bg'
          }`}
        >
          {layoutMode === 'compare' ? (
            <div className="w-full h-full grid grid-cols-1 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] divide-y xl:divide-y-0 xl:divide-x divide-zinc-800/80 overflow-hidden">
              <div className="min-w-0 min-h-0 h-full">
                <DeviceFrame
                  url={activeUrl}
                  reloadKey={reloadKey}
                  label="Desktop"
                  width={1440}
                  height={900}
                  zoom={zoom}
                  roundedVariant="desktop"
                  onReload={() => setReloadKey((k) => k + 1)}
                />
              </div>
              <div className="min-w-0 min-h-0 h-full">
                <DeviceFrame
                  url={activeUrl}
                  reloadKey={reloadKey}
                  label="Mobile"
                  width={390}
                  height={844}
                  zoom={zoom}
                  roundedVariant="mobile"
                  onReload={() => setReloadKey((k) => k + 1)}
                />
              </div>
            </div>
          ) : (
            <DeviceFrame
              url={activeUrl}
              reloadKey={reloadKey}
              label={activeLabel}
              width={activeWidth}
              height={activeHeight}
              zoom={zoom}
              roundedVariant={roundedVariant}
              onReload={() => setReloadKey((k) => k + 1)}
            />
          )}
        </main>

        {inspectorOpen && (
          <InspectorPanel
            url={activeUrl}
            inspection={inspection}
            customWidth={customSize.width}
            customHeight={customSize.height}
            onApplyCustomSize={handleApplyCustomSize}
            onRescan={() => runInspection(activeUrl)}
            onClose={() => setInspectorOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
