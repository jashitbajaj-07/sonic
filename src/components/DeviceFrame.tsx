import { useEffect, useRef, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { ZoomMode } from '../types/preview';

interface DeviceFrameProps {
  url: string;
  reloadKey: number;
  label: string;
  width: number; // 0 means fill container
  height: number; // 0 means fill container
  zoom: ZoomMode;
  roundedVariant?: 'none' | 'desktop' | 'tablet' | 'mobile';
  onReload?: () => void;
}

export function DeviceFrame({
  url,
  reloadKey,
  label,
  width,
  height,
  zoom,
  roundedVariant = 'desktop',
  onReload,
}: DeviceFrameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [isLoaded, setIsLoaded] = useState(false);

  const isFill = width === 0 || height === 0;

  useEffect(() => {
    setIsLoaded(false);
  }, [url, reloadKey]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || isFill) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setContainerSize({ width: rect.width, height: rect.height });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isFill]);

  if (isFill) {
    return (
      <div className="relative w-full h-full bg-[#09090B] overflow-hidden">
        {!isLoaded && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#0B0D10] gap-3">
            <div className="w-6 h-6 rounded-full border-2 border-zinc-700 border-t-amber-400 animate-spin" />
            <p className="text-xs text-zinc-400 font-mono">Loading {url}</p>
          </div>
        )}
        <iframe
          key={`${url}-${reloadKey}`}
          src={url}
          title={`Live preview of ${url}`}
          className="w-full h-full border-0 bg-[#09090B]"
          onLoad={() => setIsLoaded(true)}
          allow="fullscreen; clipboard-read; clipboard-write"
        />
      </div>
    );
  }

  const paddingX = 32;
  const paddingY = 56;
  const availableW = Math.max(200, containerSize.width - paddingX);
  const availableH = Math.max(200, containerSize.height - paddingY);

  const computedScale =
    zoom === 'auto'
      ? Math.min(1, availableW / width, availableH / height)
      : zoom;

  const safeScale = Number.isFinite(computedScale) && computedScale > 0.1 ? computedScale : 1;
  const scaledW = Math.round(width * safeScale);
  const scaledH = Math.round(height * safeScale);
  const scalePercent = Math.round(safeScale * 100);

  const radiusClass =
    roundedVariant === 'mobile'
      ? 'rounded-[28px]'
      : roundedVariant === 'tablet'
        ? 'rounded-2xl'
        : roundedVariant === 'desktop'
          ? 'rounded-xl'
          : 'rounded-none';

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full flex flex-col items-center justify-start overflow-auto p-4 sm:p-6"
    >
      <div className="w-full flex items-center justify-between max-w-full mb-3 px-1 text-xs text-zinc-400">
        <div className="flex items-center gap-2 font-mono tabular-nums min-w-0">
          <span className="font-sans font-medium text-zinc-200 whitespace-nowrap">{label}</span>
          <span aria-hidden="true" className="text-zinc-600">
            ·
          </span>
          <span className="whitespace-nowrap">
            {width} × {height}
          </span>
          <span aria-hidden="true" className="text-zinc-600">
            ·
          </span>
          <span className="whitespace-nowrap">{scalePercent}%</span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {onReload && (
            <button
              type="button"
              onClick={onReload}
              className="text-zinc-400 hover:text-zinc-100 transition-colors inline-flex items-center gap-1 focus-visible:outline-2 focus-visible:outline-amber-400 rounded"
              aria-label={`Reload ${label} frame`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reload</span>
            </button>
          )}
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-zinc-400 hover:text-zinc-100 transition-colors inline-flex items-center gap-1 focus-visible:outline-2 focus-visible:outline-amber-400 rounded"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Tab</span>
          </a>
        </div>
      </div>

      <div
        className="relative shrink-0"
        style={{
          width: `${scaledW}px`,
          height: `${scaledH}px`,
        }}
      >
        <div
          className={`relative border border-zinc-800 bg-[#09090B] overflow-hidden shadow-2xl shadow-black/50 origin-top-left ${radiusClass}`}
          style={{
            width: `${width}px`,
            height: `${height}px`,
            transform: `scale(${safeScale})`,
          }}
        >
          {!isLoaded && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#0B0D10] gap-3">
              <div className="w-6 h-6 rounded-full border-2 border-zinc-700 border-t-amber-400 animate-spin" />
              <p className="text-xs text-zinc-400 font-mono">Loading preview...</p>
            </div>
          )}
          <iframe
            key={`${url}-${reloadKey}-${label}`}
            src={url}
            title={`${label} live preview of ${url}`}
            className="w-full h-full border-0 bg-[#09090B]"
            onLoad={() => setIsLoaded(true)}
            allow="fullscreen; clipboard-read; clipboard-write"
          />
        </div>
      </div>
    </div>
  );
}
