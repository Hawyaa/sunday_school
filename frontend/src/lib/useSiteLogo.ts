'use client';

/**
 * useSiteLogo.ts   →  src/lib/useSiteLogo.ts
 *
 * One shared source for the site logo URL. Header, Footer (and anything else)
 * call useSiteLogo(); when an admin uploads a new logo (via Platform Settings or /api/site-logo),
 * every mounted component refreshes instantly.
 */

import { useEffect, useState } from 'react';
import { fetchCmsSettings, resolveMediaUrl } from '@/lib/cmsStore';

export const DEFAULT_LOGO = '/abun.jpg';

const EVENT = 'site-logo-changed';

let cached: string | null = null;
let inflight: Promise<string> | null = null;

function load(): Promise<string> {
  if (!inflight) {
    inflight = fetchCmsSettings()
      .then((s) => {
        if (s?.logoUrl && s.logoUrl !== DEFAULT_LOGO) {
          return (cached = resolveMediaUrl(s.logoUrl));
        }
        return fetch('/api/site-logo', { cache: 'no-store' })
          .then((r) => r.json())
          .then((j) => (cached = j.url || DEFAULT_LOGO))
          .catch(() => (cached = DEFAULT_LOGO));
      })
      .catch(() => (cached = DEFAULT_LOGO))
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export function notifyLogoChanged() {
  cached = null;
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENT));
}

export function useSiteLogo(): string {
  const [url, setUrl] = useState<string>(cached ?? DEFAULT_LOGO);

  useEffect(() => {
    let alive = true;
    const run = () => {
      cached = null;
      load().then((u) => {
        if (alive) setUrl(u);
      });
    };
    run();
    window.addEventListener(EVENT, run);
    window.addEventListener('abune_cms_updated', run);
    return () => {
      alive = false;
      window.removeEventListener(EVENT, run);
      window.removeEventListener('abune_cms_updated', run);
    };
  }, []);

  return url;
}
