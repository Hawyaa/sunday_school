// src/lib/cmsStore.ts
// Client + Server CMS synchronization, file upload, settings, roles, and React hooks

'use client';

import { useEffect, useState, useCallback } from 'react';
import { API, getSession, refreshSession } from '@/lib/auth';
import {
  INITIAL_PAGES_DATA,
  type PageDef,
  type SectionDef,
  type HeroMediaConfig,
  type AbuneMediaConfig,
  INITIAL_HERO_MEDIA,
  INITIAL_ABUNE_MEDIA,
} from '@/lib/cmsDefaults';

export interface CmsSettings {
  websiteName: string;
  logoUrl: string;
  faviconUrl: string;
  address: string;
  phone: string;
  telegram: string;
  youtube: string;
  tiktok: string;
  maxImageMb: number;
  maxVideoMb: number;
  maintenanceMode: boolean;
  requireStrongPasswords: boolean;
}

export interface CmsRole {
  id: string;
  name: string;
  description?: string;
  perms: number[];
  locked?: boolean;
}

export interface CmsAuditEntry {
  id: string;
  timestamp: string;
  who: string;
  action: string;
  target: string;
  details: string;
  category: string;
}

export const DEFAULT_CMS_SETTINGS: CmsSettings = {
  websiteName: 'Abune Media',
  logoUrl: '/abun.jpg',
  faviconUrl: '/favicon.ico',
  address: 'Addis Ababa, Abune Wereda',
  phone: '+251 911 123 456',
  telegram: 'https://t.me/abune_media',
  youtube: 'https://youtube.com/@abune_media',
  tiktok: 'https://tiktok.com/@abune_media',
  maxImageMb: 5,
  maxVideoMb: 200,
  maintenanceMode: false,
  requireStrongPasswords: true,
};

export const DEFAULT_CMS_ROLES: CmsRole[] = [
  {
    id: 'super-admin',
    name: 'Super Admin',
    description: 'Full unrestricted platform access',
    perms: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    locked: true,
  },
  {
    id: 'admin',
    name: 'Admin',
    description: 'Manage members, content, and pages',
    perms: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
  },
  {
    id: 'content-editor',
    name: 'Content Editor',
    description: 'Create and edit public page content',
    perms: [1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0],
  },
  {
    id: 'media-manager',
    name: 'Media Manager',
    description: 'Manage gallery, mezmur, and teachings media',
    perms: [1, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0],
  },
];

const LS_PUBLISHED_PAGES = 'abune_cms_published_pages';
const LS_DRAFT_PAGES = 'abune_cms_draft_pages';
const LS_PUBLISHED_VIS = 'abune_cms_published_vis';
const LS_DRAFT_VIS = 'abune_cms_draft_vis';
const LS_SETTINGS = 'abune_cms_settings';
const LS_ROLES = 'abune_cms_roles';
const LS_PAGE_PERMS = 'abune_cms_page_perms';

const CHANNEL_NAME = 'abune_cms_sync';
const EVENT_NAME = 'abune_cms_updated';

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/uploads/')) {
    return `${API}${trimmed}`;
  }
  return trimmed;
}

export function broadcastCmsUpdate(key = 'all') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { key } }));
  try {
    const ch = new BroadcastChannel(CHANNEL_NAME);
    ch.postMessage({ key, ts: Date.now() });
    ch.close();
  } catch {
    // BroadcastChannel not supported
  }
}

function readLs<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLs(key: string, val: unknown) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore quota errors
  }
}

function authHeaders(tokenOverride?: string): Record<string, string> {
  const token = tokenOverride ?? getSession()?.accessToken;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

/** Fetch Express endpoint with automatic single-flight JWT refresh on 401 */
async function fetchAdminWithRefresh(
  url: string,
  buildInit: (token?: string) => RequestInit
): Promise<Response> {
  const session = getSession();
  const res = await fetch(url, buildInit(session?.accessToken));
  if (res.status !== 401) return res;
  const refreshed = await refreshSession();
  if (!refreshed?.accessToken) return res;
  return fetch(url, buildInit(refreshed.accessToken));
}

export function mergePageWithDefaults(slug: string, override?: PageDef | null): PageDef {
  const base = INITIAL_PAGES_DATA[slug] || INITIAL_PAGES_DATA.about;
  if (!override || !Array.isArray(override.secs)) return base;

  const overrideMap = new Map(override.secs.map((s) => [s.id, s]));
  // Preserve order from override first, merging each section with defaults
  const mergedSecs: SectionDef[] = [];
  for (const s of override.secs) {
    const defSec = base.secs?.find((d) => d.id === s.id);
    if (!defSec) {
      mergedSecs.push(s);
    } else {
      mergedSecs.push({
        ...defSec,
        ...s,
        heroMedia: s.heroMedia
          ? {
              ...INITIAL_HERO_MEDIA,
              ...s.heroMedia,
              slides:
                Array.isArray(s.heroMedia.slides) && s.heroMedia.slides.length > 0
                  ? s.heroMedia.slides
                  : INITIAL_HERO_MEDIA.slides,
            }
          : defSec.heroMedia,
        abuneMedia: s.abuneMedia
          ? {
              photos: Array.isArray(s.abuneMedia.photos)
                ? s.abuneMedia.photos
                : INITIAL_ABUNE_MEDIA.photos,
              videos: Array.isArray(s.abuneMedia.videos)
                ? s.abuneMedia.videos
                : INITIAL_ABUNE_MEDIA.videos,
            }
          : defSec.abuneMedia,
      });
    }
  }
  // Insert any newly added default sections right after their preceding default section if present
  const baseSecs = base.secs || [];
  for (let i = 0; i < baseSecs.length; i++) {
    const d = baseSecs[i];
    if (overrideMap.has(d.id)) continue;
    const prevDef = i > 0 ? baseSecs[i - 1] : null;
    const prevIdx = prevDef ? mergedSecs.findIndex((m) => m.id === prevDef.id) : -1;
    if (prevIdx >= 0) {
      mergedSecs.splice(prevIdx + 1, 0, d);
    } else {
      mergedSecs.push(d);
    }
  }
  return { ...base, ...override, lock: undefined, secs: mergedSecs };
}

/** Upload an image, video, audio, or PDF file to the backend (with local Next.js API fallback) */
export async function uploadCmsFile(file: File): Promise<{ url: string; filename: string; originalName: string }> {
  // 1. Try Express backend /api/upload (auto-refreshing expired JWT if needed)
  try {
    const res = await fetchAdminWithRefresh(`${API}/api/upload`, (token) => {
      const form = new FormData();
      form.append('file', file);
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      return { method: 'POST', headers, body: form };
    });
    if (res.ok) {
      const json = await res.json();
      const d = json?.data;
      if (d?.url) {
        return {
          url: resolveMediaUrl(d.url),
          filename: d.filename || file.name,
          originalName: d.originalName || file.name,
        };
      }
    }
  } catch {
    // fallback to Next.js upload route when backend is unreachable
  }

  // 2. Fallback to Next.js /api/cms/upload
  const fallbackForm = new FormData();
  fallbackForm.append('file', file);
  const res2 = await fetch('/api/cms/upload', {
    method: 'POST',
    body: fallbackForm,
  });
  const json2 = await res2.json().catch(() => ({}));
  if (!res2.ok || !json2?.data?.url) {
    throw new Error(json2?.message || 'File upload failed');
  }
  return {
    url: json2.data.url,
    filename: json2.data.filename || file.name,
    originalName: json2.data.originalName || file.name,
  };
}

/** Fetch public published CMS state (pages + visibleSections + settings) */
export async function fetchPublicCms(): Promise<{
  pages: Record<string, PageDef>;
  visibleSections: Record<string, boolean>;
  settings: CmsSettings;
}> {
  const localPages = readLs<Record<string, PageDef>>(LS_PUBLISHED_PAGES, {});
  const localVis = readLs<Record<string, boolean>>(LS_PUBLISHED_VIS, {});
  const localSettings = readLs<CmsSettings>(LS_SETTINGS, DEFAULT_CMS_SETTINGS);

  try {
    const res = await fetch(`${API}/api/cms/public`, { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      const d = json?.data;
      if (d) {
        const mergedPages = { ...localPages, ...(d.pages || {}) };
        const mergedVis = { ...localVis, ...(d.visibleSections || {}) };
        const mergedSettings = { ...DEFAULT_CMS_SETTINGS, ...localSettings, ...(d.settings || {}) };
        writeLs(LS_PUBLISHED_PAGES, mergedPages);
        writeLs(LS_PUBLISHED_VIS, mergedVis);
        writeLs(LS_SETTINGS, mergedSettings);
        return { pages: mergedPages, visibleSections: mergedVis, settings: mergedSettings };
      }
    }
  } catch {
    // fallback to Next.js /api/cms
  }

  try {
    const res2 = await fetch('/api/cms', { cache: 'no-store' });
    if (res2.ok) {
      const json2 = await res2.json();
      const d = json2?.data;
      if (d) {
        const mergedPages = { ...localPages, ...(d.publishedPages || {}) };
        const mergedVis = { ...localVis, ...(d.publishedVisibleSections || {}) };
        const mergedSettings = { ...DEFAULT_CMS_SETTINGS, ...localSettings, ...(d.settings || {}) };
        return { pages: mergedPages, visibleSections: mergedVis, settings: mergedSettings };
      }
    }
  } catch {
    // use localStorage cache
  }

  return { pages: localPages, visibleSections: localVis, settings: localSettings };
}

/** Fetch admin draft pages */
export async function fetchAdminCmsPages(): Promise<{
  draftPages: Record<string, PageDef>;
  publishedPages: Record<string, PageDef>;
  visibleSections: Record<string, boolean>;
  pagePermissions: Record<string, Record<string, string>>;
}> {
  const localDraft = readLs<Record<string, PageDef>>(LS_DRAFT_PAGES, {});
  const localPub = readLs<Record<string, PageDef>>(LS_PUBLISHED_PAGES, {});
  const localVis = readLs<Record<string, boolean>>(LS_DRAFT_VIS, {});
  const localPerms = readLs<Record<string, Record<string, string>>>(LS_PAGE_PERMS, {});

  try {
    const res = await fetchAdminWithRefresh(`${API}/api/cms/pages`, (token) => ({
      headers: authHeaders(token),
      cache: 'no-store',
    }));
    if (res.ok) {
      const json = await res.json();
      const d = json?.data;
      if (d) {
        return {
          draftPages: { ...localDraft, ...(d.draftPages || {}) },
          publishedPages: { ...localPub, ...(d.publishedPages || {}) },
          visibleSections: { ...localVis, ...(d.publishedVisibleSections || {}), ...(d.draftVisibleSections || {}) },
          pagePermissions: { ...localPerms, ...(d.pagePermissions || {}) },
        };
      }
    }
  } catch {
    // fallback
  }

  try {
    const res2 = await fetch('/api/cms', { cache: 'no-store' });
    if (res2.ok) {
      const json2 = await res2.json();
      const d = json2?.data;
      if (d) {
        return {
          draftPages: { ...localDraft, ...(d.draftPages || {}) },
          publishedPages: { ...localPub, ...(d.publishedPages || {}) },
          visibleSections: { ...localVis, ...(d.publishedVisibleSections || {}), ...(d.draftVisibleSections || {}) },
          pagePermissions: { ...localPerms, ...(d.pagePermissions || {}) },
        };
      }
    }
  } catch {
    // ignore
  }

  return { draftPages: localDraft, publishedPages: localPub, visibleSections: localVis, pagePermissions: localPerms };
}

/** Save draft or publish page changes */
export async function saveCmsPage(
  slug: string,
  page: PageDef,
  visibleSections: Record<string, boolean>,
  publish: boolean
): Promise<void> {
  // Always update local cache immediately for instant reactivity
  const drafts = readLs<Record<string, PageDef>>(LS_DRAFT_PAGES, {});
  writeLs(LS_DRAFT_PAGES, { ...drafts, [slug]: page });

  const draftVis = readLs<Record<string, boolean>>(LS_DRAFT_VIS, {});
  writeLs(LS_DRAFT_VIS, { ...draftVis, ...visibleSections });

  if (publish) {
    const pubs = readLs<Record<string, PageDef>>(LS_PUBLISHED_PAGES, {});
    writeLs(LS_PUBLISHED_PAGES, { ...pubs, [slug]: page });

    const pubVis = readLs<Record<string, boolean>>(LS_PUBLISHED_VIS, {});
    writeLs(LS_PUBLISHED_VIS, { ...pubVis, ...visibleSections });
  }

  let savedToBackend = false;
  let authErrorMsg: string | null = null;
  try {
    const res = await fetchAdminWithRefresh(`${API}/api/cms/pages/${encodeURIComponent(slug)}`, (token) => ({
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify({ page, visibleSections, publish }),
    }));
    if (res.ok) {
      savedToBackend = true;
    } else if (res.status === 401 || res.status === 403) {
      const errJson = await res.json().catch(() => ({}));
      authErrorMsg = errJson?.message || 'Your admin session expired. Please sign in again to publish live.';
    }
  } catch {
    // fallback to Next API when backend is unreachable
  }

  // Always mirror into Next /api/cms store so server-side fallback stays synced
  await fetch('/api/cms', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'page', slug, page, visibleSections, publish }),
  }).catch(() => {});

  if (!savedToBackend && authErrorMsg) {
    throw new Error(authErrorMsg);
  }

  broadcastCmsUpdate(publish ? `publish:${slug}` : `draft:${slug}`);
}

/** Settings API */
export async function fetchCmsSettings(): Promise<CmsSettings> {
  const local = readLs<CmsSettings>(LS_SETTINGS, DEFAULT_CMS_SETTINGS);
  try {
    const res = await fetch(`${API}/api/cms/settings`, { cache: 'no-store' });
    if (res.ok) {
      const json = await res.json();
      if (json?.data) {
        const merged = { ...DEFAULT_CMS_SETTINGS, ...local, ...json.data };
        writeLs(LS_SETTINGS, merged);
        return merged;
      }
    }
  } catch {
    // fallback
  }
  return local;
}

export async function saveCmsSettings(settings: CmsSettings): Promise<CmsSettings> {
  writeLs(LS_SETTINGS, settings);
  let saved = false;
  try {
    const res = await fetchAdminWithRefresh(`${API}/api/cms/settings`, (token) => ({
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(settings),
    }));
    if (res.ok) saved = true;
  } catch {
    // fallback
  }
  if (!saved) {
    await fetch('/api/cms', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'settings', settings }),
    }).catch(() => {});
  }
  broadcastCmsUpdate('settings');
  return settings;
}

/** Roles API */
export async function fetchCmsRoles(): Promise<CmsRole[]> {
  const local = readLs<CmsRole[]>(LS_ROLES, DEFAULT_CMS_ROLES);
  try {
    const res = await fetchAdminWithRefresh(`${API}/api/cms/roles`, (token) => ({
      headers: authHeaders(token),
      cache: 'no-store',
    }));
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.data?.roles)) {
        writeLs(LS_ROLES, json.data.roles);
        return json.data.roles;
      }
    }
  } catch {
    // fallback
  }
  try {
    const res2 = await fetch('/api/cms', { cache: 'no-store' });
    if (res2.ok) {
      const json2 = await res2.json();
      if (Array.isArray(json2?.data?.roles)) return json2.data.roles;
    }
  } catch {
    // ignore
  }
  return local;
}

export async function createCmsRole(role: { name: string; description?: string; perms: number[] }): Promise<CmsRole> {
  try {
    const res = await fetchAdminWithRefresh(`${API}/api/cms/roles`, (token) => ({
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify(role),
    }));
    const json = await res.json().catch(() => ({}));
    if (res.ok && json?.data) {
      const current = readLs<CmsRole[]>(LS_ROLES, DEFAULT_CMS_ROLES);
      writeLs(LS_ROLES, [...current.filter((r) => r.id !== json.data.id), json.data]);
      broadcastCmsUpdate('roles');
      return json.data;
    }
    if (res.status === 409 || res.status === 400) {
      throw new Error(json?.message || 'Failed to create role');
    }
  } catch (err: any) {
    if (err?.message && (err.message.includes('already exists') || err.message.includes('required'))) {
      throw err;
    }
  }

  // Fallback local + Next.js API
  const current = readLs<CmsRole[]>(LS_ROLES, DEFAULT_CMS_ROLES);
  if (current.some((r) => r.name.toLowerCase() === role.name.trim().toLowerCase())) {
    throw new Error(`Role "${role.name}" already exists`);
  }
  const newRole: CmsRole = {
    id: `role-${Date.now()}`,
    name: role.name.trim(),
    description: role.description?.trim() || '',
    perms: role.perms,
    locked: false,
  };
  const next = [...current, newRole];
  writeLs(LS_ROLES, next);
  await fetch('/api/cms', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'roles', roles: next }),
  }).catch(() => {});
  broadcastCmsUpdate('roles');
  return newRole;
}

export async function updateCmsRole(id: string, patch: Partial<CmsRole>): Promise<void> {
  const current = readLs<CmsRole[]>(LS_ROLES, DEFAULT_CMS_ROLES);
  const next = current.map((r) => (r.id === id ? { ...r, ...patch } : r));
  writeLs(LS_ROLES, next);

  let saved = false;
  try {
    const res = await fetchAdminWithRefresh(`${API}/api/cms/roles/${encodeURIComponent(id)}`, (token) => ({
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify(patch),
    }));
    if (res.ok) saved = true;
  } catch {
    // fallback
  }
  if (!saved) {
    await fetch('/api/cms', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'roles', roles: next }),
    }).catch(() => {});
  }
  broadcastCmsUpdate('roles');
}

export async function deleteCmsRole(id: string): Promise<void> {
  const current = readLs<CmsRole[]>(LS_ROLES, DEFAULT_CMS_ROLES);
  const next = current.filter((r) => r.id !== id);
  writeLs(LS_ROLES, next);

  let saved = false;
  try {
    const res = await fetchAdminWithRefresh(`${API}/api/cms/roles/${encodeURIComponent(id)}`, (token) => ({
      method: 'DELETE',
      headers: authHeaders(token),
    }));
    if (res.ok) saved = true;
  } catch {
    // fallback
  }
  if (!saved) {
    await fetch('/api/cms', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'roles', roles: next }),
    }).catch(() => {});
  }
  broadcastCmsUpdate('roles');
}

export async function savePagePermissions(pagePermissions: Record<string, Record<string, string>>): Promise<void> {
  writeLs(LS_PAGE_PERMS, pagePermissions);
  let saved = false;
  try {
    const res = await fetchAdminWithRefresh(`${API}/api/cms/page-permissions`, (token) => ({
      method: 'PUT',
      headers: authHeaders(token),
      body: JSON.stringify({ pagePermissions }),
    }));
    if (res.ok) saved = true;
  } catch {
    // fallback
  }
  if (!saved) {
    await fetch('/api/cms', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'pagePermissions', pagePermissions }),
    }).catch(() => {});
  }
  broadcastCmsUpdate('pagePermissions');
}

export async function fetchCmsAuditLogs(): Promise<CmsAuditEntry[]> {
  try {
    const res = await fetchAdminWithRefresh(`${API}/api/cms/audit`, (token) => ({
      headers: authHeaders(token),
      cache: 'no-store',
    }));
    if (res.ok) {
      const json = await res.json();
      if (Array.isArray(json?.data)) return json.data;
    }
  } catch {
    // ignore
  }
  return [];
}

/** Helpers to extract field values cleanly inside public pages */
export function getSection(page: PageDef | undefined, secId: string): SectionDef | undefined {
  return page?.secs?.find((s) => s.id === secId);
}

export function getFieldVal(
  sec: SectionDef | undefined,
  label: string,
  fallback = '',
  isAm = false
): string {
  const f = sec?.f?.find((x) => x.l.toLowerCase() === label.toLowerCase());
  if (!f) return fallback;
  if (isAm && f.am && f.am.trim()) return f.am;
  return f.v !== undefined && f.v !== '' ? f.v : fallback;
}

export function getIntroVal(
  sec: SectionDef | undefined,
  label: string,
  fallback = '',
  isAm = false
): string {
  const f = sec?.intro?.find((x) => x.l.toLowerCase() === label.toLowerCase());
  if (!f) return fallback;
  if (isAm && f.am && f.am.trim()) return f.am;
  return f.v !== undefined && f.v !== '' ? f.v : fallback;
}

/** React Hook: subscribe to a published public page + visible sections + settings */
export function useCmsPage(slug: string) {
  const [page, setPage] = useState<PageDef>(() => mergePageWithDefaults(slug));
  const [visibleSections, setVisibleSections] = useState<Record<string, boolean>>({});
  const [settings, setSettings] = useState<CmsSettings>(DEFAULT_CMS_SETTINGS);

  const load = useCallback(async () => {
    const data = await fetchPublicCms();
    setPage(mergePageWithDefaults(slug, data.pages[slug]));
    setVisibleSections(data.visibleSections || {});
    setSettings(data.settings || DEFAULT_CMS_SETTINGS);
  }, [slug]);

  useEffect(() => {
    // Immediately hydrate from localStorage if present
    const localPages = readLs<Record<string, PageDef>>(LS_PUBLISHED_PAGES, {});
    const localVis = readLs<Record<string, boolean>>(LS_PUBLISHED_VIS, {});
    const localSet = readLs<CmsSettings>(LS_SETTINGS, DEFAULT_CMS_SETTINGS);
    if (localPages[slug]) {
      setPage(mergePageWithDefaults(slug, localPages[slug]));
    }
    if (Object.keys(localVis).length > 0) setVisibleSections(localVis);
    setSettings(localSet);

    // Then fetch latest from server
    load();

    const onUpdate = () => load();
    window.addEventListener(EVENT_NAME, onUpdate);
    window.addEventListener('storage', onUpdate);

    let ch: BroadcastChannel | null = null;
    try {
      ch = new BroadcastChannel(CHANNEL_NAME);
      ch.onmessage = () => load();
    } catch {
      // ignore
    }

    return () => {
      window.removeEventListener(EVENT_NAME, onUpdate);
      window.removeEventListener('storage', onUpdate);
      if (ch) ch.close();
    };
  }, [slug, load]);

  const isSectionVisible = useCallback(
    (secId: string) => {
      const key = `${slug}.${secId}`;
      return visibleSections[key] !== false;
    },
    [slug, visibleSections]
  );

  return { page, settings, visibleSections, isSectionVisible, reload: load };
}

/** React Hook: subscribe to site-wide CMS settings */
export function useCmsSettings(): CmsSettings {
  const [settings, setSettings] = useState<CmsSettings>(DEFAULT_CMS_SETTINGS);

  const load = useCallback(async () => {
    const s = await fetchCmsSettings();
    setSettings(s);
  }, []);

  useEffect(() => {
    setSettings(readLs<CmsSettings>(LS_SETTINGS, DEFAULT_CMS_SETTINGS));
    load();

    const onUpdate = () => load();
    window.addEventListener(EVENT_NAME, onUpdate);
    window.addEventListener('storage', onUpdate);
    let ch: BroadcastChannel | null = null;
    try {
      ch = new BroadcastChannel(CHANNEL_NAME);
      ch.onmessage = () => load();
    } catch {
      // ignore
    }
    return () => {
      window.removeEventListener(EVENT_NAME, onUpdate);
      window.removeEventListener('storage', onUpdate);
      if (ch) ch.close();
    };
  }, [load]);

  return settings;
}
