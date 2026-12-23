import { useState } from 'react';
import { Check, Copy, RefreshCw, X } from 'lucide-react';
import { SiteInspectionResult } from '../types/preview';

interface InspectorPanelProps {
  url: string;
  inspection: SiteInspectionResult;
  customWidth: number;
  customHeight: number;
  onApplyCustomSize: (width: number, height: number) => void;
  onRescan: () => void;
  onClose: () => void;
}

const QUICK_BREAKPOINTS = [
  { label: 'iPhone SE', width: 375, height: 667 },
  { label: 'iPhone 15', width: 390, height: 844 },
  { label: 'iPad Portrait', width: 768, height: 1024 },
  { label: 'Laptop 1280', width: 1280, height: 800 },
  { label: 'Desktop 1440', width: 1440, height: 900 },
];

export function InspectorPanel({
  url,
  inspection,
  customWidth,
  customHeight,
  onApplyCustomSize,
  onRescan,
  onClose,
}: InspectorPanelProps) {
  const [draftWidth, setDraftWidth] = useState(String(customWidth));
  const [draftHeight, setDraftHeight] = useState(String(customHeight));
  const [copied, setCopied] = useState(false);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleApplyDimensions = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Math.min(2560, Math.max(320, Number(draftWidth) || 1440));
    const h = Math.min(2160, Math.max(480, Number(draftHeight) || 900));
    setDraftWidth(String(w));
    setDraftHeight(String(h));
    onApplyCustomSize(w, h);
  };

  return (
    <aside
      aria-label="Site inspection panel"
      className="w-full lg:w-80 shrink-0 border-t lg:border-t-0 lg:border-l border-zinc-800 bg-[#111318] flex flex-col overflow-y-auto"
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
        <h2 className="font-display text-sm font-semibold text-zinc-100">Site Inspector</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRescan}
            disabled={inspection.status === 'loading'}
            className="p-1.5 text-zinc-400 hover:text-zinc-100 rounded-md hover:bg-zinc-800/70 transition-colors disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-amber-400"
            aria-label="Re-scan site metadata"
            title="Re-scan site metadata"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${inspection.status === 'loading' ? 'animate-spin' : ''}`}
            />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-zinc-100 rounded-md hover:bg-zinc-800/70 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
            aria-label="Close inspector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="divide-y divide-zinc-800/80 text-sm">
        {/* URL & Quick Copy */}
        <section className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-medium text-zinc-400">Active URL</h3>
            <button
              type="button"
              onClick={handleCopyUrl}
              className="text-xs text-amber-400 hover:text-amber-300 inline-flex items-center gap-1 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 rounded"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy URL'}</span>
            </button>
          </div>
          <p className="font-mono text-xs text-zinc-200 break-all leading-relaxed">{url}</p>
        </section>

        {/* Live Fetched Document Metadata */}
        <section className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-medium text-zinc-400">Document Metadata</h3>
            {inspection.status === 'ready' && inspection.httpStatus && (
              <span className="font-mono text-xs tabular-nums text-emerald-400">
                HTTP {inspection.httpStatus} · {inspection.fetchDurationMs} ms
              </span>
            )}
          </div>

          {inspection.status === 'loading' && (
            <div className="space-y-2.5 animate-pulse">
              <div className="h-4 bg-zinc-800 rounded w-3/4" />
              <div className="h-3 bg-zinc-800 rounded w-full" />
              <div className="h-3 bg-zinc-800 rounded w-5/6" />
            </div>
          )}

          {inspection.status === 'cors-limited' && (
            <p className="text-xs text-zinc-400 leading-relaxed">{inspection.errorMessage}</p>
          )}

          {inspection.status === 'ready' && (
            <div className="space-y-4">
              <div>
                <p className="text-xs text-zinc-500 mb-1">Page Title</p>
                <p className="text-sm font-medium text-zinc-100 leading-snug">
                  {inspection.title || 'Untitled page'}
                </p>
              </div>

              {inspection.description && (
                <div>
                  <p className="text-xs text-zinc-500 mb-1">Meta Description</p>
                  <p className="text-xs text-zinc-300 leading-relaxed">{inspection.description}</p>
                </div>
              )}

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 pt-1">
                <div>
                  <dt className="text-xs text-zinc-500">Stylesheets</dt>
                  <dd className="font-mono text-sm tabular-nums text-zinc-200 mt-0.5">
                    {inspection.stylesheetCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">Module Scripts</dt>
                  <dd className="font-mono text-sm tabular-nums text-zinc-200 mt-0.5">
                    {inspection.scriptCount}
                  </dd>
                </div>
                {inspection.ogType && (
                  <div>
                    <dt className="text-xs text-zinc-500">Open Graph Type</dt>
                    <dd className="font-mono text-xs text-zinc-200 mt-0.5">{inspection.ogType}</dd>
                  </div>
                )}
                {inspection.bodyThemeHint && (
                  <div>
                    <dt className="text-xs text-zinc-500">Surface Canvas</dt>
                    <dd className="font-mono text-xs text-zinc-200 mt-0.5 flex items-center gap-1.5">
                      <span
                        className="inline-block w-3 h-3 rounded-sm border border-zinc-600 shrink-0"
                        style={{ backgroundColor: inspection.bodyThemeHint }}
                        aria-hidden="true"
                      />
                      <span>{inspection.bodyThemeHint}</span>
                    </dd>
                  </div>
                )}
              </dl>

              {inspection.fonts.length > 0 && (
                <div>
                  <p className="text-xs text-zinc-500 mb-1">Loaded Web Fonts</p>
                  <p className="text-xs text-zinc-200 leading-relaxed">
                    {inspection.fonts.join(' · ')}
                  </p>
                </div>
              )}

              {inspection.checkedAt && (
                <p className="text-xs text-zinc-500 font-mono tabular-nums">
                  Inspected at {inspection.checkedAt}
                </p>
              )}
            </div>
          )}
        </section>

        {/* Open Graph Social Card Preview */}
        {inspection.status === 'ready' && (inspection.ogTitle || inspection.ogDescription) && (
          <section className="p-5 space-y-2.5">
            <h3 className="text-xs font-medium text-zinc-400">Social Share Preview</h3>
            <div className="border border-zinc-800 rounded-lg p-3.5 bg-[#0B0D10] space-y-1.5">
              <p className="text-[11px] font-mono text-zinc-500 truncate">
                {(() => {
                  try {
                    return new URL(url).hostname;
                  } catch {
                    return url;
                  }
                })()}
              </p>
              <p className="text-xs font-semibold text-zinc-100 leading-snug">
                {inspection.ogTitle || inspection.title}
              </p>
              {inspection.ogDescription && (
                <p className="text-xs text-zinc-400 leading-relaxed line-clamp-3">
                  {inspection.ogDescription}
                </p>
              )}
            </div>
          </section>
        )}

        {/* Custom Viewport Breakpoint Tool */}
        <section className="p-5 space-y-3.5">
          <h3 className="text-xs font-medium text-zinc-400">Custom Viewport Size</h3>
          <form onSubmit={handleApplyDimensions} className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-xs text-zinc-500 block">Width (px)</span>
              <input
                type="number"
                min={320}
                max={2560}
                value={draftWidth}
                onChange={(e) => setDraftWidth(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#0B0D10] border border-zinc-800 rounded-md text-zinc-100 focus:outline-none focus:border-amber-400"
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-zinc-500 block">Height (px)</span>
              <input
                type="number"
                min={480}
                max={2160}
                value={draftHeight}
                onChange={(e) => setDraftHeight(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#0B0D10] border border-zinc-800 rounded-md text-zinc-100 focus:outline-none focus:border-amber-400"
              />
            </label>
            <button
              type="submit"
              className="col-span-2 px-3 py-2 text-xs font-medium text-zinc-100 bg-zinc-800 hover:bg-zinc-700 rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              Apply Custom Dimensions
            </button>
          </form>

          <div className="space-y-1 pt-1">
            <p className="text-xs text-zinc-500 mb-1.5">Quick Breakpoints</p>
            {QUICK_BREAKPOINTS.map((bp) => (
              <button
                key={bp.label}
                type="button"
                onClick={() => {
                  setDraftWidth(String(bp.width));
                  setDraftHeight(String(bp.height));
                  onApplyCustomSize(bp.width, bp.height);
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded-md text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800/70 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
              >
                <span>{bp.label}</span>
                <span className="font-mono tabular-nums text-zinc-500">
                  {bp.width} × {bp.height}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </aside>
  );
}
