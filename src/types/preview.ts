export type ViewportPresetId = 'full' | 'desktop' | 'tablet' | 'mobile' | 'custom';

export type ZoomMode = 'auto' | 0.5 | 0.75 | 1;

export type LayoutMode = 'single' | 'compare';

export interface ViewportPreset {
  id: ViewportPresetId;
  label: string;
  width: number;
  height: number;
  rotatable: boolean;
}

export interface SiteInspectionResult {
  status: 'idle' | 'loading' | 'ready' | 'cors-limited' | 'error';
  url: string;
  httpStatus?: number;
  fetchDurationMs?: number;
  title?: string;
  description?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogType?: string;
  ogImage?: string;
  fonts: string[];
  stylesheetCount: number;
  scriptCount: number;
  bodyThemeHint?: string;
  errorMessage?: string;
  checkedAt?: string;
}

export const DEFAULT_PREVIEW_URL = 'https://sonic-orpin.vercel.app/';

export const VIEWPORT_PRESETS: ViewportPreset[] = [
  { id: 'full', label: 'Fill Canvas', width: 0, height: 0, rotatable: false },
  { id: 'desktop', label: 'Desktop', width: 1440, height: 900, rotatable: false },
  { id: 'tablet', label: 'Tablet', width: 768, height: 1024, rotatable: true },
  { id: 'mobile', label: 'Mobile', width: 390, height: 844, rotatable: true },
];
