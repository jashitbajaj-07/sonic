import { SiteInspectionResult } from '../types/preview';

export function normalizePreviewUrl(raw: string): { valid: boolean; url: string; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, url: '', error: 'Enter a website URL to preview.' };
  }

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, url: '', error: 'Only HTTP and HTTPS URLs are supported.' };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, url: '', error: 'Please enter a valid web address.' };
  }
}

function extractFontFamilies(doc: Document): string[] {
  const families = new Set<string>();
  const links = Array.from(doc.querySelectorAll('link[href*="fonts.googleapis.com"]'));

  for (const link of links) {
    const href = link.getAttribute('href') || '';
    const matches = href.matchAll(/family=([^&:]+)/g);
    for (const match of matches) {
      const cleaned = decodeURIComponent(match[1]).replace(/\+/g, ' ').trim();
      if (cleaned) {
        families.add(cleaned);
      }
    }
  }

  return Array.from(families);
}

export async function inspectLiveUrl(
  url: string,
  signal?: AbortSignal
): Promise<SiteInspectionResult> {
  const startedAt = performance.now();

  try {
    const response = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      cache: 'no-store',
      signal,
    });

    const elapsedMs = Math.round(performance.now() - startedAt);
    const html = await response.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    const title = doc.querySelector('title')?.textContent?.trim() || undefined;
    const description =
      doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim() || undefined;
    const ogTitle =
      doc.querySelector('meta[property="og:title"]')?.getAttribute('content')?.trim() || undefined;
    const ogDescription =
      doc.querySelector('meta[property="og:description"]')?.getAttribute('content')?.trim() ||
      undefined;
    const ogType =
      doc.querySelector('meta[property="og:type"]')?.getAttribute('content')?.trim() || undefined;
    const ogImage =
      doc.querySelector('meta[property="og:image"]')?.getAttribute('content')?.trim() || undefined;

    const fonts = extractFontFamilies(doc);
    const stylesheetCount = doc.querySelectorAll('link[rel="stylesheet"]').length;
    const scriptCount = doc.querySelectorAll('script[src]').length;
    const bodyClass = doc.body?.getAttribute('class') || '';
    const bgMatch = bodyClass.match(/bg-\[#([0-9A-Fa-f]{6})\]/);

    return {
      status: 'ready',
      url,
      httpStatus: response.status,
      fetchDurationMs: elapsedMs,
      title,
      description,
      ogTitle,
      ogDescription,
      ogType,
      ogImage,
      fonts,
      stylesheetCount,
      scriptCount,
      bodyThemeHint: bgMatch ? `#${bgMatch[1].toUpperCase()}` : undefined,
      checkedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }

    return {
      status: 'cors-limited',
      url,
      fonts: [],
      stylesheetCount: 0,
      scriptCount: 0,
      errorMessage:
        'Direct document inspection is restricted by this site’s CORS policy. The interactive preview frame remains active.',
      checkedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    };
  }
}
