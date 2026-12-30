'use client';

import { useEffect } from 'react';
import { useAppStore } from '@/lib/store';
import type { Locale } from '@/lib/i18n';

/**
 * Hydrates persisted locale (`abune_locale`) from localStorage on client mount
 * and syncs language switches across browser tabs (Admin <-> Public Site <-> Attendance).
 */
export function LocaleSync() {
  useEffect(() => {
    const syncFromStorage = () => {
      try {
        const saved = localStorage.getItem('abune_locale');
        if (saved === 'en' || saved === 'am') {
          const state = useAppStore.getState();
          if (state.locale !== saved) {
            state.setLocale(saved as Locale);
          }
        }
      } catch {
        // Ignore storage restrictions
      }
    };

    syncFromStorage();

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'abune_locale' && (e.newValue === 'en' || e.newValue === 'am')) {
        useAppStore.getState().setLocale(e.newValue as Locale);
      }
    };

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  return null;
}
