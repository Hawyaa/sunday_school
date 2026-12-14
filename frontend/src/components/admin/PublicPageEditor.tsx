'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { API, getSession } from '@/lib/auth';
import {
  INITIAL_PAGES_DATA,
  INITIAL_HERO_MEDIA,
  INITIAL_ABUNE_MEDIA,
  SV,
  type PageDef,
  type SectionDef,
  type FieldDef,
  type HeroMediaConfig,
  type AbuneMediaConfig,
  type AbunePhotoItem,
  type AbuneVideoItem,
} from '@/lib/cmsDefaults';
import {
  fetchAdminCmsPages,
  saveCmsPage,
  savePagePermissions,
  uploadCmsFile,
  resolveMediaUrl,
  mergePageWithDefaults,
} from '@/lib/cmsStore';
import {
  getStoredReports,
  saveStoredReports,
  getStoredMezmurs,
  saveStoredMezmurs,
  getStoredTeachings,
  saveStoredTeachings,
  getStoredAnnouncements,
  saveStoredAnnouncements,
  getStoredEvents,
  saveStoredEvents,
  broadcastStoreUpdate,
} from '@/lib/contentStore';
import './public-pages.css';

interface GalleryPhotoItem {
  id: string | number;
  t: string;
  cat: string;
  alt: string;
  src?: string;
  c: string;
  h: number;
  nw?: boolean;
  st?: string;
}

const GALLERY_PALETTES = [
  '#C99A3B,#082052',
  '#8A6414,#2F5D9E',
  '#082052,#C99A3B',
  '#2F5D9E,#E3EEF8',
  '#b3262e,#082052',
  '#C99A3B,#8A6414',
  '#082052,#2F5D9E',
  '#C99A3B,#2F5D9E',
];

const INITIAL_GALLERY_PHOTOS: GalleryPhotoItem[] = [
  { id: 1, t: 'Holy Scripture & Cross', cat: 'Worship', alt: 'Holy Scripture & Sacred Cross Ceremony', src: '/images/gallery/gallery-worship-1.jpg', c: GALLERY_PALETTES[0], h: 110 },
  { id: 2, t: 'Clergy Procession', cat: 'Celebrations', alt: 'Clergy Procession with Traditional Umbrellas', src: '/images/gallery/gallery-celebration-1.jpg', c: GALLERY_PALETTES[1], h: 150 },
  { id: 3, t: 'Sunday School Choir', cat: 'Youth', alt: 'Sunday School Students & Sacred Choir', src: '/images/gallery/gallery-youth-1.jpg', c: GALLERY_PALETTES[2], h: 90 },
  { id: 4, t: 'Congregation Worship', cat: 'Community', alt: 'Congregation Worship & Prayers', src: '/images/gallery/gallery-community-1.jpg', c: GALLERY_PALETTES[3], h: 130 },
  { id: 5, t: 'Church Dome Sunset', cat: 'Celebrations', alt: 'Church Dome Sunset & Golden Cross', src: '/images/gallery/gallery-architecture-1.jpg', c: GALLERY_PALETTES[4], h: 170 },
  { id: 6, t: 'Altar Service', cat: 'Worship', alt: 'Altar Service & Divine Liturgy', src: '/images/gallery/gallery-worship-2.jpg', c: GALLERY_PALETTES[5], h: 110 },
];

interface PublicPageEditorProps {
  pageSlug: string;
  isSuper: boolean;
}

function authHeader(): Record<string, string> {
  const s = getSession();
  return s?.accessToken ? { Authorization: `Bearer ${s.accessToken}` } : {};
}

export function PublicPageEditor({ pageSlug, isSuper }: PublicPageEditorProps) {
  const [pages, setPages] = useState<Record<string, PageDef>>(INITIAL_PAGES_DATA);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    'home.hero_bg': true,
    'home.h': true,
    'about.lg': true,
    'abune-diskoros.hero': true,
    'abune-diskoros.story': true,
    'abune-diskoros.media': true,
    'gallery.g': true,
  });
  const [visibleSections, setVisibleSections] = useState<Record<string, boolean>>({});
  const [pagePermissions, setPagePermissions] = useState<Record<string, Record<string, string>>>({});
  const [dirtyCount, setDirtyCount] = useState<number>(0);
  const [saving, setSaving] = useState<boolean>(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);

  // Gallery state
  const [galleryPhotos, setGalleryPhotos] = useState<GalleryPhotoItem[]>(INITIAL_GALLERY_PHOTOS);
  const [galleryCategories, setGalleryCategories] = useState<string[]>(['Worship', 'Celebrations', 'Youth', 'Community']);
  const [heroPhotoIds, setHeroPhotoIds] = useState<(string | number)[]>([1, 3, 5]);
  const [galleryFilter, setGalleryFilter] = useState<string>('All');

  // Module records loaded from backend (keyed by pageSlug)
  const [moduleRawIds, setModuleRawIds] = useState<Record<string, string[]>>({});

  // Generic Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalContent, setModalContent] = useState<React.ReactNode>(null);
  const [modalOkText, setModalOkText] = useState<string | null>(null);
  const [modalOnOk, setModalOnOk] = useState<(() => void) | null>(null);

  // Controlled Module Form Modal State
  const [modModalOpen, setModModalOpen] = useState(false);
  const [modModalSecId, setModModalSecId] = useState('');
  const [modModalRowIdx, setModModalRowIdx] = useState(-1);
  const [modFormValues, setModFormValues] = useState<Record<string, string>>({});
  const [modSaving, setModSaving] = useState(false);

  // Gallery Upload Modal State
  const [galUploadOpen, setGalUploadOpen] = useState(false);
  const [galPending, setGalPending] = useState<Array<{ t: string; alt: string; src: string }>>([]);
  const [galPos, setGalPos] = useState<'top' | 'bot' | 'aft'>('top');
  const [galAfterIdx, setGalAfterIdx] = useState(0);
  const [galCat, setGalCat] = useState('Worship');
  const [galStatus, setGalStatus] = useState('Published');

  // Toast State
  const [toastText, setToastText] = useState<string | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    setTimeout(() => setToastText(null), 3200);
  }, []);

  const markDirty = () => setDirtyCount((c) => c + 1);
  const closeModal = () => setModalOpen(false);

  // Load CMS state from backend / store on mount and when pageSlug changes
  useEffect(() => {
    let active = true;
    async function load() {
      const data = await fetchAdminCmsPages();
      if (!active) return;

      const nextPages: Record<string, PageDef> = {};
      for (const slug of Object.keys(INITIAL_PAGES_DATA)) {
        const saved = data.draftPages[slug] ?? data.publishedPages[slug] ?? null;
        nextPages[slug] = mergePageWithDefaults(slug, saved);
      }
      setPages(nextPages);
      setVisibleSections(data.visibleSections || {});
      setPagePermissions(data.pagePermissions || {});

      // Hydrate gallery photos from gallery page CMS if saved
      const galPage = nextPages.gallery as any;
      if (galPage?.galleryPhotos && Array.isArray(galPage.galleryPhotos)) {
        setGalleryPhotos(galPage.galleryPhotos);
      }
      if (galPage?.galleryCategories && Array.isArray(galPage.galleryCategories)) {
        setGalleryCategories(galPage.galleryCategories);
      }
      if (galPage?.heroPhotoIds && Array.isArray(galPage.heroPhotoIds)) {
        setHeroPhotoIds(galPage.heroPhotoIds);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [pageSlug]);

  // Load real backend module records for events / announcements / reports / mezmur / teachings
  useEffect(() => {
    const endpointMap: Record<string, string> = {
      events: '/api/admin/events?limit=50',
      announcements: '/api/admin/announcements?limit=50',
      reports: '/api/admin/reports?limit=50',
      mezmur: '/api/admin/mezmur?limit=50',
      teachings: '/api/admin/teachings?limit=50',
    };
    const ep = endpointMap[pageSlug];
    if (!ep) return;

    let active = true;
    fetch(`${API}${ep}`, { headers: authHeader(), cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json?.data || !Array.isArray(json.data) || json.data.length === 0) return;
        const items = json.data as any[];
        const ids = items.map((x) => String(x.id));
        setModuleRawIds((prev) => ({ ...prev, [pageSlug]: ids }));

        const rows: string[][] = items.map((item) => {
          const status = item.isPublished ? 'Published' : 'Draft';
          if (pageSlug === 'events') {
            const d = item.startDate ? String(item.startDate).slice(0, 10) : '';
            return [d, item.title || '', item.category || 'Church Programs', status];
          }
          if (pageSlug === 'announcements') {
            const d = item.publishedAt ? new Date(item.publishedAt).toLocaleDateString() : '';
            return [d, item.title || '', item.category || 'Church', status];
          }
          if (pageSlug === 'reports') {
            const yr = item.reportDate ? String(new Date(item.reportDate).getFullYear()) : '2026';
            return [yr, item.title || '', 'Public', status];
          }
          if (pageSlug === 'mezmur') {
            return [item.title || '', item.artistChoir || 'Abune Diskoros Choir', item.category || 'Mezmur', status];
          }
          // teachings
          return [item.title || '', item.category || 'Dogma', item.mediaUrl ? 'Media' : 'Article', status];
        });

        setPages((prev) => {
          const p = prev[pageSlug];
          if (!p?.secs) return prev;
          const secs = p.secs.map((s) =>
            s.k === 'module' && s.mod ? { ...s, mod: { ...s.mod, rows } } : s
          );
          return { ...prev, [pageSlug]: { ...p, secs } };
        });
      })
      .catch(() => {
        // fallback to existing rows
      });

    return () => {
      active = false;
    };
  }, [pageSlug]);

  // Permissions check
  const isReportsViewOnly = !isSuper && pageSlug === 'reports';
  const isAccessDenied = !isSuper && (pageSlug === 'shared' || pageSlug === 'acc');

  if (isAccessDenied) {
    return (
      <div className="ppm-root" style={{ width: '100%', padding: '24px 0' }}>
        <div className="ppm-note w" style={{ padding: 24, fontSize: 15 }}>
          <b>Access Denied:</b> Super Administrator privileges are required to edit{' '}
          {pageSlug === 'shared' ? 'Header, footer & top bar' : 'Page Permissions'}.
        </div>
      </div>
    );
  }

  // Update helpers for controlled fields
  const updateSection = (secId: string, updater: (sec: SectionDef) => SectionDef) => {
    setPages((prev) => {
      const page = prev[pageSlug];
      if (!page || !page.secs) return prev;
      const secs = page.secs.map((s) => (s.id === secId ? updater(s) : s));
      return { ...prev, [pageSlug]: { ...page, secs } };
    });
    markDirty();
  };

  const updateTextField = (secId: string, fIdx: number, prop: 'v' | 'am', val: string) => {
    updateSection(secId, (sec) => {
      if (!sec.f) return sec;
      const f = sec.f.map((fld, idx) => (idx === fIdx ? { ...fld, [prop]: val } : fld));
      return { ...sec, f };
    });
  };

  const updateIntroField = (secId: string, iIdx: number, prop: 'v' | 'am', val: string) => {
    updateSection(secId, (sec) => {
      if (!sec.intro) return sec;
      const intro = sec.intro.map((fld, idx) => (idx === iIdx ? { ...fld, [prop]: val } : fld));
      return { ...sec, intro };
    });
  };

  const updateExtraField = (secId: string, eIdx: number, val: string) => {
    updateSection(secId, (sec) => {
      if (!sec.extra) return sec;
      const extra = sec.extra.map((fld, idx) => (idx === eIdx ? { ...fld, v: val } : fld));
      return { ...sec, extra };
    });
  };

  const updateListCell = (secId: string, rIdx: number, cIdx: number, val: string) => {
    updateSection(secId, (sec) => {
      if (!sec.items) return sec;
      const items = sec.items.map((row, ri) =>
        ri === rIdx ? row.map((cell, ci) => (ci === cIdx ? val : cell)) : row
      );
      return { ...sec, items };
    });
  };

  const updateSubCell = (secId: string, rIdx: number, cIdx: number, val: string) => {
    updateSection(secId, (sec) => {
      if (!sec.sub) return sec;
      const items = sec.sub.items.map((row, ri) =>
        ri === rIdx ? row.map((cell, ci) => (ci === cIdx ? val : cell)) : row
      );
      return { ...sec, sub: { ...sec.sub, items } };
    });
  };

  const updateHeroMedia = (secId: string, patch: Partial<HeroMediaConfig>) => {
    updateSection(secId, (sec) => ({
      ...sec,
      heroMedia: { ...(sec.heroMedia || INITIAL_HERO_MEDIA), ...patch },
    }));
  };

  // Real file upload for any field.img
  const handleFieldFileUpload = async (secId: string, fIdx: number, file: File | null) => {
    if (!file) return;
    const key = `${secId}-${fIdx}`;
    setUploadingKey(key);
    try {
      const uploaded = await uploadCmsFile(file);
      updateTextField(secId, fIdx, 'v', uploaded.url);
      showToast(`Uploaded "${uploaded.originalName}". Click Publish to make it live!`);
    } catch (err: any) {
      showToast(err?.message || 'Upload failed');
    } finally {
      setUploadingKey(null);
    }
  };

  // Hero background image(s) upload
  const handleHeroImagesUpload = async (secId: string, files: FileList | null, replaceIdx?: number) => {
    if (!files || files.length === 0) return;
    setUploadingKey(`${secId}-hero-img`);
    try {
      const uploadedList: Array<{ src: string; alt: string; position: string }> = [];
      for (let i = 0; i < files.length; i++) {
        const res = await uploadCmsFile(files[i]);
        uploadedList.push({
          src: res.url,
          alt: files[i].name.replace(/\.[^.]+$/, ''),
          position: 'center 35%',
        });
      }
      updateSection(secId, (sec) => {
        const hm = sec.heroMedia || INITIAL_HERO_MEDIA;
        const nextSlides = [...(hm.slides || [])];
        if (replaceIdx !== undefined && uploadedList[0]) {
          nextSlides[replaceIdx] = { ...nextSlides[replaceIdx], src: uploadedList[0].src };
        } else {
          nextSlides.push(...uploadedList);
        }
        return { ...sec, heroMedia: { ...hm, slides: nextSlides } };
      });
      showToast(`Uploaded ${uploadedList.length} hero image(s). Click Publish to go live!`);
    } catch (err: any) {
      showToast(err?.message || 'Image upload failed');
    } finally {
      setUploadingKey(null);
    }
  };

  // Hero background video upload
  const handleHeroVideoUpload = async (secId: string, file: File | null) => {
    if (!file) return;
    setUploadingKey(`${secId}-hero-video`);
    try {
      const uploaded = await uploadCmsFile(file);
      updateHeroMedia(secId, { bgType: 'video', videoUrl: uploaded.url });
      showToast(`Video "${uploaded.originalName}" uploaded! Click Publish to go live.`);
    } catch (err: any) {
      showToast(err?.message || 'Video upload failed');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleHeroPosterUpload = async (secId: string, file: File | null) => {
    if (!file) return;
    setUploadingKey(`${secId}-hero-poster`);
    try {
      const uploaded = await uploadCmsFile(file);
      updateHeroMedia(secId, { videoPoster: uploaded.url });
      showToast('Video poster image uploaded!');
    } catch (err: any) {
      showToast(err?.message || 'Poster upload failed');
    } finally {
      setUploadingKey(null);
    }
  };

  // Abune Diskoros story photos & videos helpers
  const updateAbuneMedia = (secId: string, patch: Partial<AbuneMediaConfig>) => {
    updateSection(secId, (sec) => ({
      ...sec,
      abuneMedia: { ...(sec.abuneMedia || INITIAL_ABUNE_MEDIA), ...patch },
    }));
  };

  const handleAbunePhotosUpload = async (secId: string, files: FileList | null, replaceIdx?: number) => {
    if (!files || files.length === 0) return;
    setUploadingKey(`${secId}-abune-photo`);
    try {
      const uploadedItems: AbunePhotoItem[] = [];
      for (let i = 0; i < files.length; i++) {
        const res = await uploadCmsFile(files[i]);
        const title = files[i].name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
        uploadedItems.push({
          src: res.url,
          caption: title || 'Abune Diskoros Heritage',
          year: '',
          description: '',
        });
      }
      updateSection(secId, (sec) => {
        const am = sec.abuneMedia || INITIAL_ABUNE_MEDIA;
        const nextPhotos = [...(am.photos || [])];
        if (replaceIdx !== undefined && uploadedItems[0]) {
          nextPhotos[replaceIdx] = { ...nextPhotos[replaceIdx], src: uploadedItems[0].src };
        } else {
          nextPhotos.push(...uploadedItems);
        }
        return { ...sec, abuneMedia: { ...am, photos: nextPhotos } };
      });
      showToast(`Uploaded ${uploadedItems.length} story photo(s). Click Publish to go live!`);
    } catch (err: any) {
      showToast(err?.message || 'Photo upload failed');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleAbuneVideoUpload = async (secId: string, file: File | null, replaceIdx?: number) => {
    if (!file) return;
    setUploadingKey(`${secId}-abune-video-${replaceIdx ?? 'new'}`);
    try {
      const uploaded = await uploadCmsFile(file);
      const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      updateSection(secId, (sec) => {
        const am = sec.abuneMedia || INITIAL_ABUNE_MEDIA;
        const nextVideos = [...(am.videos || [])];
        if (replaceIdx !== undefined && nextVideos[replaceIdx]) {
          nextVideos[replaceIdx] = {
            ...nextVideos[replaceIdx],
            url: uploaded.url,
            title: nextVideos[replaceIdx].title || cleanTitle,
          };
        } else {
          nextVideos.push({
            url: uploaded.url,
            title: cleanTitle || 'Abune Diskoros Video Tribute',
            description: '',
            poster: '',
            duration: '',
          });
        }
        return { ...sec, abuneMedia: { ...am, videos: nextVideos } };
      });
      showToast(`Uploaded video "${uploaded.originalName}". Click Publish to go live!`);
    } catch (err: any) {
      showToast(err?.message || 'Video upload failed');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleAbuneVideoPosterUpload = async (secId: string, file: File | null, vIdx: number) => {
    if (!file) return;
    setUploadingKey(`${secId}-abune-vposter-${vIdx}`);
    try {
      const uploaded = await uploadCmsFile(file);
      updateSection(secId, (sec) => {
        const am = sec.abuneMedia || INITIAL_ABUNE_MEDIA;
        const nextVideos = (am.videos || []).map((v, idx) =>
          idx === vIdx ? { ...v, poster: uploaded.url } : v
        );
        return { ...sec, abuneMedia: { ...am, videos: nextVideos } };
      });
      showToast('Video thumbnail uploaded!');
    } catch (err: any) {
      showToast(err?.message || 'Poster upload failed');
    } finally {
      setUploadingKey(null);
    }
  };

  // Section toggle open / vis / reorder
  const toggleSectionOpen = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleSectionVis = (key: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setVisibleSections((prev) => ({ ...prev, [key]: prev[key] === false ? true : false }));
    markDirty();
  };

  const moveSection = (idx: number, delta: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setPages((prev) => {
      const page = prev[pageSlug];
      if (!page || !page.secs) return prev;
      const secs = [...page.secs];
      const targetIdx = idx + delta;
      if (targetIdx < 0 || targetIdx >= secs.length) return prev;
      const temp = secs[idx];
      secs[idx] = secs[targetIdx];
      secs[targetIdx] = temp;
      return { ...prev, [pageSlug]: { ...page, secs } };
    });
    markDirty();
  };

  const moveListItem = (secId: string, idx: number, delta: number) => {
    updateSection(secId, (s) => {
      if (!s.items) return s;
      const items = [...s.items];
      const targetIdx = idx + delta;
      if (targetIdx < 0 || targetIdx >= items.length) return s;
      const temp = items[idx];
      items[idx] = items[targetIdx];
      items[targetIdx] = temp;
      return { ...s, items };
    });
  };

  const removeListItem = (secId: string, idx: number) => {
    const s = pages[pageSlug]?.secs?.find((x) => x.id === secId);
    if (s?.items && s.items.length < 2) {
      showToast('At least one item is needed. Hide the section instead.');
      return;
    }
    updateSection(secId, (sec) => ({
      ...sec,
      items: sec.items ? sec.items.filter((_, i) => i !== idx) : [],
    }));
  };

  const addListItem = (secId: string) => {
    updateSection(secId, (s) => ({
      ...s,
      items: s.items && s.cols ? [...s.items, s.cols.map(() => '')] : s.items,
    }));
  };

  const moveSubItem = (secId: string, idx: number, delta: number) => {
    updateSection(secId, (s) => {
      if (!s.sub) return s;
      const items = [...s.sub.items];
      const targetIdx = idx + delta;
      if (targetIdx < 0 || targetIdx >= items.length) return s;
      const temp = items[idx];
      items[idx] = items[targetIdx];
      items[targetIdx] = temp;
      return { ...s, sub: { ...s.sub, items } };
    });
  };

  const removeSubItem = (secId: string, idx: number) => {
    updateSection(secId, (s) => {
      if (!s.sub) return s;
      return { ...s, sub: { ...s.sub, items: s.sub.items.filter((_, i) => i !== idx) } };
    });
  };

  const addSubItem = (secId: string) => {
    updateSection(secId, (s) => {
      if (!s.sub) return s;
      return { ...s, sub: { ...s.sub, items: [...s.sub.items, s.sub.cols.map(() => '')] } };
    });
  };

  // Controlled Module Form Open
  const openModuleForm = (secId: string, rowIdx: number) => {
    const s = pages[pageSlug]?.secs?.find((x) => x.id === secId);
    if (!s || !s.mod) return;
    const row = rowIdx >= 0 ? s.mod.rows[rowIdx] : null;
    const init: Record<string, string> = {};
    s.mod.form.forEach((f) => {
      init[f.l] = row && f.i !== undefined ? (row[f.i] ?? '') : (f.v || (f.sel ? f.sel[0] : ''));
    });
    setModFormValues(init);
    setModModalSecId(secId);
    setModModalRowIdx(rowIdx);
    setModModalOpen(true);
  };

  const handleSaveModuleItem = async () => {
    const s = pages[pageSlug]?.secs?.find((x) => x.id === modModalSecId);
    if (!s || !s.mod) return;

    setModSaving(true);
    try {
      const formDefs = s.mod.form;
      const newRow = s.mod.cols.map((_, cIdx) => {
        const matchingField = formDefs.find((f) => f.i === cIdx);
        return matchingField ? (modFormValues[matchingField.l] ?? '') : '';
      });

      const titleVal = modFormValues['Title'] || newRow[1] || newRow[0] || 'Untitled';
      const statusVal = modFormValues['Status'] || 'Published';
      const isPublished = statusVal === 'Published';
      const existingBackendId = modModalRowIdx >= 0 ? moduleRawIds[pageSlug]?.[modModalRowIdx] : undefined;

      // Sync to real backend module API if available
      if (pageSlug === 'events') {
        const payload = {
          title: titleVal,
          description: modFormValues['Description'] || titleVal,
          location: modFormValues['Location'] || 'St. Gabriel Church',
          startDate: modFormValues['Date'] ? new Date(modFormValues['Date']).toISOString() : new Date().toISOString(),
          category: modFormValues['Category'] || 'Church Programs',
          imageUrl: modFormValues['Image'] || undefined,
          isPublished,
        };
        const url = existingBackendId ? `${API}/api/admin/events/${existingBackendId}` : `${API}/api/admin/events`;
        await fetch(url, {
          method: existingBackendId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeader() },
          body: JSON.stringify(payload),
        }).catch(() => {});

        // Also mirror to contentStore
        const evs = getStoredEvents();
        if (modModalRowIdx >= 0 && evs[modModalRowIdx]) {
          evs[modModalRowIdx] = {
            ...evs[modModalRowIdx],
            title: titleVal,
            cat: payload.category,
            date: modFormValues['Date'] || evs[modModalRowIdx].date,
            place: payload.location,
            time: modFormValues['Time'] || evs[modModalRowIdx].time,
            img: payload.imageUrl || evs[modModalRowIdx].img,
            description: payload.description,
          };
        } else {
          evs.unshift({
            id: `ev-${Date.now()}`,
            title: titleVal,
            cat: payload.category,
            icon: 'church',
            date: modFormValues['Date'] || new Date().toISOString().slice(0, 10),
            place: payload.location,
            time: modFormValues['Time'] || '9:00 AM',
            img: payload.imageUrl || '/images/events/hero.jpg',
            description: payload.description,
          });
        }
        saveStoredEvents(evs);
      } else if (pageSlug === 'announcements') {
        const payload = {
          title: titleVal,
          summary: modFormValues['Short summary'] || titleVal,
          content: modFormValues['Full text'] || modFormValues['Short summary'] || titleVal,
          category: modFormValues['Category'] || 'Church',
          imageUrl: modFormValues['Image'] || undefined,
          isPinned: modFormValues['Position on page'] === 'Pinned top card',
          isPublished,
        };
        const url = existingBackendId ? `${API}/api/admin/announcements/${existingBackendId}` : `${API}/api/admin/announcements`;
        await fetch(url, {
          method: existingBackendId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeader() },
          body: JSON.stringify(payload),
        }).catch(() => {});

        const anns = getStoredAnnouncements();
        anns.unshift({
          id: `ann-${Date.now()}`,
          title: titleVal,
          summary: payload.summary,
          content: payload.content,
          category: 'Parish Notices',
          priority: payload.isPinned ? 'Urgent' : 'Notice',
          dateStr: modFormValues['Date'] || new Date().toLocaleDateString(),
          author: 'Administration',
          imageUrl: payload.imageUrl,
          isPinned: payload.isPinned,
          publishedAt: new Date().toISOString(),
        });
        saveStoredAnnouncements(anns);
      } else if (pageSlug === 'reports') {
        const yr = modFormValues['Year / period label'] || '2026';
        const payload = {
          title: titleVal,
          summary: modFormValues['Short description'] || titleVal,
          content: modFormValues['Short description'] || titleVal,
          category: 'Administrative',
          fileUrl: modFormValues['PDF file'] || undefined,
          reportDate: new Date(`${yr}-01-01`).toISOString(),
          isPublished,
        };
        const url = existingBackendId ? `${API}/api/admin/reports/${existingBackendId}` : `${API}/api/admin/reports`;
        await fetch(url, {
          method: existingBackendId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeader() },
          body: JSON.stringify(payload),
        }).catch(() => {});

        const reps = getStoredReports();
        reps.unshift({
          id: `rep-${Date.now()}`,
          title: titleVal,
          category: 'Administrative',
          dateStr: yr,
          description: payload.summary,
          fileSize: '1.0 MB',
          fileUrl: payload.fileUrl || '#',
          isRestricted: modFormValues['Who can open it?'] === 'Restricted',
        });
        saveStoredReports(reps);
      } else if (pageSlug === 'mezmur') {
        const payload = {
          title: titleVal,
          originalTitle: modFormValues['Amharic title'] || titleVal,
          lyrics: modFormValues['Lyrics (shown in the Lyrics panel)'] || '',
          category: modFormValues['Type'] || 'Mezmur',
          artistChoir: modFormValues['Choir'] || 'Abune Diskoros Choir',
          audioUrl: modFormValues['Audio file'] || undefined,
          isPublished,
        };
        const url = existingBackendId ? `${API}/api/admin/mezmur/${existingBackendId}` : `${API}/api/admin/mezmur`;
        await fetch(url, {
          method: existingBackendId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeader() },
          body: JSON.stringify(payload),
        }).catch(() => {});

        const mezs = getStoredMezmurs();
        mezs.unshift({
          id: `mez-${Date.now()}`,
          title: payload.originalTitle || titleVal,
          titleEn: titleVal,
          category: 'hymns',
          addedAt: new Date().toISOString().slice(0, 10),
          audioUrl: payload.audioUrl,
          lyrics: payload.lyrics ? payload.lyrics.split('\n') : [],
        });
        saveStoredMezmurs(mezs);
      } else if (pageSlug === 'teachings') {
        const payload = {
          title: titleVal,
          content: modFormValues['Description'] || titleVal,
          author: modFormValues['Speaker / author'] || 'Abba Mikael',
          category: modFormValues['Category'] || 'Dogma',
          mediaUrl: modFormValues['Video link or file'] || modFormValues['PDF file'] || modFormValues['Audio file'] || undefined,
          isPublished,
        };
        const url = existingBackendId ? `${API}/api/admin/teachings/${existingBackendId}` : `${API}/api/admin/teachings`;
        await fetch(url, {
          method: existingBackendId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeader() },
          body: JSON.stringify(payload),
        }).catch(() => {});

        const tchs = getStoredTeachings();
        tchs.unshift({
          id: `tch-${Date.now()}`,
          title: titleVal,
          content: payload.content,
          description: payload.content,
          author: payload.author,
          category: payload.category,
          subject: payload.category,
          format: modFormValues['Video link or file'] ? 'video' : modFormValues['PDF file'] ? 'pdf' : 'audio',
          videoUrl: modFormValues['Video link or file'] || undefined,
          pdfUrl: modFormValues['PDF file'] || undefined,
          audioUrl: modFormValues['Audio file'] || undefined,
          imageUrl: modFormValues['Thumbnail'] || undefined,
          isPublished,
          publishedAt: new Date().toISOString().slice(0, 10),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        saveStoredTeachings(tchs);
      }

      // Update editor table rows
      updateSection(modModalSecId, (sec) => {
        if (!sec.mod) return sec;
        const rows = [...sec.mod.rows];
        if (modModalRowIdx >= 0) rows[modModalRowIdx] = newRow;
        else rows.unshift(newRow);
        return { ...sec, mod: { ...sec.mod, rows } };
      });

      broadcastStoreUpdate(pageSlug);
      setModModalOpen(false);
      showToast('Saved! Changes are synced to the public website.');
    } finally {
      setModSaving(false);
    }
  };

  const deleteModuleRow = (secId: string, rowIdx: number) => {
    const s = pages[pageSlug]?.secs?.find((x) => x.id === secId);
    if (!s || !s.mod) return;

    setModalTitle('Delete this item?');
    setModalContent(
      <p style={{ color: 'var(--slate)' }}>
        “{s.mod.rows[rowIdx][1] || s.mod.rows[rowIdx][0]}” will be removed from the public page. This can’t be undone.
      </p>
    );
    setModalOkText('Delete');
    setModalOnOk(() => async () => {
      const existingId = moduleRawIds[pageSlug]?.[rowIdx];
      const epMap: Record<string, string> = {
        events: 'events',
        announcements: 'announcements',
        reports: 'reports',
        mezmur: 'mezmur',
        teachings: 'teachings',
      };
      if (existingId && epMap[pageSlug]) {
        await fetch(`${API}/api/admin/${epMap[pageSlug]}/${existingId}`, {
          method: 'DELETE',
          headers: authHeader(),
        }).catch(() => {});
      }
      updateSection(secId, (sec) => {
        if (!sec.mod) return sec;
        return { ...sec, mod: { ...sec.mod, rows: sec.mod.rows.filter((_, i) => i !== rowIdx) } };
      });
      closeModal();
      showToast('Deleted');
    });
    setModalOpen(true);
  };

  // Gallery Actions
  const moveGalleryPhoto = (idx: number, dir: 'top' | 'bot' | number) => {
    setGalleryPhotos((prev) => {
      const next = [...prev];
      const [photo] = next.splice(idx, 1);
      const targetIdx =
        dir === 'top' ? 0 : dir === 'bot' ? next.length : Math.max(0, Math.min(next.length, idx + dir));
      next.splice(targetIdx, 0, photo);
      return next;
    });
    markDirty();
  };

  const deleteGalleryPhoto = (idx: number) => {
    const photo = galleryPhotos[idx];
    setModalTitle('Delete this photo?');
    setModalContent(
      <p style={{ color: 'var(--slate)' }}>
        “{photo.t}” disappears from the public gallery.
      </p>
    );
    setModalOkText('Delete');
    setModalOnOk(() => () => {
      setGalleryPhotos((prev) => prev.filter((_, i) => i !== idx));
      setHeroPhotoIds((prev) => prev.map((h) => (h === photo.id ? galleryPhotos[0]?.id ?? 1 : h)));
      closeModal();
      showToast('Photo deleted');
      markDirty();
    });
    setModalOpen(true);
  };

  const editGalleryPhoto = (idx: number) => {
    const photo = galleryPhotos[idx];
    let nextTitle = photo.t;
    let nextCat = photo.cat;
    let nextAlt = photo.alt;
    let nextSrc = photo.src || '';

    setModalTitle('Edit photo');
    setModalContent(
      <div>
        <div className="ppm-fg">
          <div>
            <label>Title</label>
            <input defaultValue={photo.t} onChange={(e) => { nextTitle = e.target.value; }} />
          </div>
          <div>
            <label>Category</label>
            <select defaultValue={photo.cat} onChange={(e) => { nextCat = e.target.value; }}>
              {galleryCategories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
        <label>Alt text (describes the photo for screen readers) *</label>
        <input defaultValue={photo.alt} onChange={(e) => { nextAlt = e.target.value; }} />
        <label>Replace image</label>
        <input
          type="file"
          accept="image/*"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              const up = await uploadCmsFile(f);
              nextSrc = up.url;
              showToast('Image uploaded! Click Save.');
            } catch {
              showToast('Failed to upload image');
            }
          }}
        />
      </div>
    );
    setModalOkText('Save');
    setModalOnOk(() => () => {
      setGalleryPhotos((prev) =>
        prev.map((p, i) => (i === idx ? { ...p, t: nextTitle, cat: nextCat, alt: nextAlt, src: nextSrc } : p))
      );
      closeModal();
      showToast('Photo updated');
      markDirty();
    });
    setModalOpen(true);
  };

  const addCategory = () => {
    setModalTitle('New category');
    setModalContent(
      <div>
        <label>Name</label>
        <input id="newCatInput" placeholder="e.g. Feasts" />
      </div>
    );
    setModalOkText('Add');
    setModalOnOk(() => () => {
      const input = document.getElementById('newCatInput') as HTMLInputElement;
      const v = input?.value?.trim();
      if (!v) {
        showToast('Enter a name');
        return;
      }
      setGalleryCategories((prev) => [...prev, v]);
      closeModal();
      showToast(`Category "${v}" added`);
      markDirty();
    });
    setModalOpen(true);
  };

  const pickHeroCollage = () => {
    setModalTitle('Hero collage');
    setModalContent(
      <div>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ marginBottom: 12 }}>
            <label>{['Large photo', 'Small photo (top)', 'Small photo (bottom)'][i]}</label>
            <select
              id={`heroPick${i}`}
              defaultValue={String(heroPhotoIds[i] ?? '')}
              style={{ width: '100%', padding: '8px' }}
            >
              {galleryPhotos.map((g) => (
                <option key={g.id} value={g.id}>
                  #{g.id} · {g.t}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    );
    setModalOkText('Save');
    setModalOnOk(() => () => {
      const newHero = [0, 1, 2].map(
        (i) => (document.getElementById(`heroPick${i}`) as HTMLSelectElement)?.value || galleryPhotos[0]?.id
      );
      setHeroPhotoIds(newHero);
      closeModal();
      showToast('Hero collage photos updated');
      markDirty();
    });
    setModalOpen(true);
  };

  const handleGalleryFileSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingKey('gallery-modal');
    try {
      const added: Array<{ t: string; alt: string; src: string }> = [];
      for (let i = 0; i < files.length; i++) {
        const up = await uploadCmsFile(files[i]);
        const name = files[i].name.replace(/\.[^.]+$/, '');
        added.push({ t: name, alt: name, src: up.url });
      }
      setGalPending((prev) => [...prev, ...added]);
      showToast(`Uploaded ${added.length} photo(s)`);
    } catch (err: any) {
      showToast(err?.message || 'Upload failed');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleConfirmGalleryUpload = () => {
    if (galPending.length === 0) {
      showToast('Please upload at least one image first.');
      return;
    }
    const newItems: GalleryPhotoItem[] = galPending.map((f, i) => ({
      id: Date.now() + i,
      t: f.t || `Photo ${galleryPhotos.length + i + 1}`,
      cat: galCat,
      alt: f.alt || f.t || 'Sunday School photo',
      src: f.src,
      c: GALLERY_PALETTES[(galleryPhotos.length + i) % 8],
      h: [110, 150, 130][i % 3],
      nw: true,
      st: galStatus,
    }));

    setGalleryPhotos((prev) => {
      const next = [...prev];
      if (galPos === 'top') next.unshift(...newItems);
      else if (galPos === 'bot') next.push(...newItems);
      else next.splice(galAfterIdx + 1, 0, ...newItems);
      return next;
    });

    setGalPending([]);
    setGalUploadOpen(false);
    showToast(`${newItems.length} photo(s) added to gallery. Click Publish to go live!`);
    markDirty();
  };

  // Persist Draft or Publish
  const handlePersistPage = async (publish: boolean) => {
    setSaving(true);
    try {
      let pageToSave: any = pages[pageSlug] || INITIAL_PAGES_DATA[pageSlug];
      if (pageSlug === 'gallery') {
        pageToSave = {
          ...pageToSave,
          galleryPhotos,
          galleryCategories,
          heroPhotoIds,
        };
      }
      await saveCmsPage(pageSlug, pageToSave, visibleSections, publish);
      setDirtyCount(0);
      showToast(
        publish
          ? `Published! The public ${curPageDef.n} page is updated live.`
          : 'Draft saved successfully.'
      );
    } catch (err: any) {
      showToast(err?.message || 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  const curPageDef = pages[pageSlug] || pages.about;
  const liveHref =
    pageSlug === 'shared' || pageSlug === 'home'
      ? '/'
      : pageSlug === 'abune-diskoros'
      ? '/about/abune-diskoros'
      : `/${pageSlug}`;

  return (
    <div className="ppm-root" style={{ width: '100%', background: 'none', border: 'none', padding: 0 }}>
      {/* ── View 1: Permissions Matrix ("Who can edit what") ── */}
      {pageSlug === 'acc' && isSuper ? (
        <div>
          <div className="ppm-top">
            <div>
              <h1>Who can edit what</h1>
              <p>Page-level access per role. Enforced on the server. Super Admin only.</p>
            </div>
          </div>
          <div className="ppm-card ppm-wrap" style={{ padding: '12px 16px' }}>
            <table className="ppm-table">
              <thead>
                <tr>
                  <th>Page</th>
                  <th>Super Admin</th>
                  <th>Admin (Content Editor)</th>
                  <th>Events Manager</th>
                  <th>Media Manager</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(pages).map(([k, v]) => {
                  const rowPerms = pagePermissions[k] || {};
                  const updatePerm = async (roleKey: string, val: string) => {
                    const next = {
                      ...pagePermissions,
                      [k]: { ...rowPerms, [roleKey]: val },
                    };
                    setPagePermissions(next);
                    await savePagePermissions(next);
                    showToast(`Permissions for ${v.n} updated`);
                  };
                  return (
                    <tr key={k}>
                      <td><b>{v.n}</b></td>
                      <td>
                        <select disabled value="Edit">
                          <option>Edit</option>
                        </select>
                      </td>
                      <td>
                        <select
                          value={rowPerms.admin ?? (k === 'shared' ? '—' : k === 'reports' ? 'View' : 'Edit')}
                          onChange={(e) => updatePerm('admin', e.target.value)}
                        >
                          <option>Edit</option>
                          <option>View</option>
                          <option>—</option>
                        </select>
                      </td>
                      <td>
                        <select
                          value={rowPerms.events ?? (k === 'events' || k === 'announcements' ? 'Edit' : '—')}
                          onChange={(e) => updatePerm('events', e.target.value)}
                        >
                          <option>Edit</option>
                          <option>View</option>
                          <option>—</option>
                        </select>
                      </td>
                      <td>
                        <select
                          value={rowPerms.media ?? (k === 'gallery' ? 'Edit' : '—')}
                          onChange={(e) => updatePerm('media', e.target.value)}
                        >
                          <option>Edit</option>
                          <option>View</option>
                          <option>—</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="ppm-note" style={{ marginTop: 14 }}>
            “—” hides the page from that role completely. “View” shows it read-only. Super Admin always has full access.
          </div>
        </div>
      ) : (
        /* ── Full Editable Page Studio (INCLUDING HOME!) ── */
        <div>
          <div className="ppm-top">
            <div>
              <h1>{curPageDef.n}</h1>
              <p>
                Everything you can change on the public{' '}
                {curPageDef.n === 'Header, footer & top bar' ? 'site chrome' : `${curPageDef.n} page`}, synced live when published.
              </p>
            </div>
            <Link href={liveHref} target="_blank" className="ppm-btn o">
              View live page ↗
            </Link>
          </div>

          {isReportsViewOnly ? (
            <div className="ppm-note w" style={{ marginBottom: 14 }}>
              <b>View only:</b> You don’t have permission to edit this page. Ask the Super Admin.
            </div>
          ) : (
            <div className="ppm-sticky">
              <span className={`ppm-tag ${dirtyCount ? 'ppm-dr' : 'ppm-pub'}`}>
                {dirtyCount ? `${dirtyCount} unsaved change${dirtyCount > 1 ? 's' : ''}` : 'All changes saved'}
              </span>
              <span className="sp" />
              <Link href={liveHref} target="_blank" className="ppm-btn o">
                Open live site ↗
              </Link>
              <button
                type="button"
                className="ppm-btn o"
                disabled={saving}
                onClick={() => handlePersistPage(false)}
              >
                {saving ? 'Saving…' : 'Save draft'}
              </button>
              <button
                type="button"
                className="ppm-btn g"
                disabled={saving}
                onClick={() => handlePersistPage(true)}
              >
                {saving ? 'Publishing…' : 'Publish'}
              </button>
            </div>
          )}

          {/* Sections List */}
          <div className={isReportsViewOnly ? 'ppm-ro' : ''}>
            {curPageDef.secs?.map((s, i) => {
              const key = `${pageSlug}.${s.id}`;
              const isOpen = openSections[key] ?? s.open ?? false;
              const isVis = visibleSections[key] !== false;

              const tagConfig = {
                text: { label: 'Text', cls: 'ppm-t-text' },
                list: { label: 'List', cls: 'ppm-t-list' },
                auto: { label: 'Automatic', cls: 'ppm-t-auto' },
                module: { label: 'Records', cls: 'ppm-t-mod' },
                gallery: { label: 'Photos', cls: 'ppm-t-gal' },
                heroMedia: { label: 'Background', cls: 'ppm-t-gal' },
                abuneMedia: { label: 'Photos & Videos', cls: 'ppm-t-gal' },
              }[s.k];

              return (
                <div key={s.id} className="ppm-card ppm-sec">
                  <div className="ppm-sh" onClick={() => toggleSectionOpen(key)}>
                    <span style={{ color: 'var(--slate)', width: 14 }}>{isOpen ? '▾' : '▸'}</span>
                    <div className="nm">
                      <b>{s.n}</b>
                      {s.why && <small>{s.why}</small>}
                    </div>
                    <span className={`ppm-tag ${tagConfig.cls}`}>{tagConfig.label}</span>

                    {s.mv && (
                      <div style={{ display: 'inline-flex', gap: 3 }}>
                        <button
                          type="button"
                          className="ppm-ib"
                          onClick={(e) => moveSection(i, -1, e)}
                          title="Move section up"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="ppm-ib"
                          onClick={(e) => moveSection(i, 1, e)}
                          title="Move section down"
                        >
                          ↓
                        </button>
                      </div>
                    )}

                    {!s.nohide && s.k !== 'auto' && (
                      <span
                        className={`ppm-sw ${isVis ? 'on' : ''}`}
                        onClick={(e) => toggleSectionVis(key, e)}
                        title={isVis ? 'Visible on page' : 'Hidden from page'}
                      />
                    )}
                  </div>

                  {isOpen && (
                    <div className="ppm-body">
                      {/* 0. HERO BACKGROUND (VIDEO OR MULTIPLE IMAGES) */}
                      {s.k === 'heroMedia' && (() => {
                        const hm = s.heroMedia || INITIAL_HERO_MEDIA;
                        return (
                          <div>
                            <label style={{ marginTop: 0 }}>Background type</label>
                            <div className="ppm-chips" style={{ marginTop: 6, marginBottom: 14 }}>
                              <button
                                type="button"
                                className={`ppm-chip ${hm.bgType === 'images' ? 'on' : ''}`}
                                onClick={() => updateHeroMedia(s.id, { bgType: 'images' })}
                              >
                                🖼️ Multiple Images (Slideshow)
                              </button>
                              <button
                                type="button"
                                className={`ppm-chip ${hm.bgType === 'video' ? 'on' : ''}`}
                                onClick={() => updateHeroMedia(s.id, { bgType: 'video' })}
                              >
                                🎬 Background Video
                              </button>
                            </div>

                            {hm.bgType === 'images' ? (
                              <div>
                                <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
                                  <label className="ppm-btn g" style={{ margin: 0, cursor: 'pointer' }}>
                                    {uploadingKey === `${s.id}-hero-img` ? 'Uploading…' : '⬆ Upload hero images (single or multiple)'}
                                    <input
                                      type="file"
                                      accept="image/*"
                                      multiple
                                      style={{ display: 'none' }}
                                      onChange={(e) => handleHeroImagesUpload(s.id, e.target.files)}
                                    />
                                  </label>

                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <small style={{ color: 'var(--slate)', fontWeight: 600 }}>Change every (seconds):</small>
                                    <input
                                      type="number"
                                      min={2}
                                      max={30}
                                      value={hm.intervalSeconds || 6}
                                      onChange={(e) => updateHeroMedia(s.id, { intervalSeconds: Math.max(2, Number(e.target.value) || 6) })}
                                      style={{ width: 72 }}
                                    />
                                  </div>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
                                  {(hm.slides || []).map((slide, sIdx) => (
                                    <div
                                      key={sIdx}
                                      style={{
                                        border: '1px solid var(--line)',
                                        borderRadius: 10,
                                        overflow: 'hidden',
                                        background: '#fff',
                                      }}
                                    >
                                      <div style={{ position: 'relative', height: 120, background: '#082052' }}>
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                          src={resolveMediaUrl(slide.src)}
                                          alt={slide.alt || `Slide ${sIdx + 1}`}
                                          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: slide.position || 'center 35%' }}
                                        />
                                        <span
                                          style={{
                                            position: 'absolute',
                                            top: 6,
                                            left: 6,
                                            background: 'rgba(8,32,82,0.85)',
                                            color: '#fff',
                                            padding: '2px 8px',
                                            borderRadius: 99,
                                            fontSize: 11,
                                            fontWeight: 700,
                                          }}
                                        >
                                          Slide #{sIdx + 1}
                                        </span>
                                      </div>
                                      <div style={{ padding: 10 }}>
                                        <label style={{ marginTop: 0, fontSize: 11 }}>Image URL or uploaded path</label>
                                        <input
                                          value={slide.src}
                                          onChange={(e) => {
                                            const slides = hm.slides.map((x, xi) => (xi === sIdx ? { ...x, src: e.target.value } : x));
                                            updateHeroMedia(s.id, { slides });
                                          }}
                                          style={{ fontSize: 12 }}
                                        />
                                        <label style={{ marginTop: 6, fontSize: 11 }}>Alt description</label>
                                        <input
                                          value={slide.alt}
                                          onChange={(e) => {
                                            const slides = hm.slides.map((x, xi) => (xi === sIdx ? { ...x, alt: e.target.value } : x));
                                            updateHeroMedia(s.id, { slides });
                                          }}
                                          style={{ fontSize: 12 }}
                                        />
                                        <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                                          <label className="ppm-btn o s" style={{ margin: 0, cursor: 'pointer' }}>
                                            Replace
                                            <input
                                              type="file"
                                              accept="image/*"
                                              style={{ display: 'none' }}
                                              onChange={(e) => handleHeroImagesUpload(s.id, e.target.files, sIdx)}
                                            />
                                          </label>
                                          <button
                                            type="button"
                                            className="ppm-ib"
                                            disabled={sIdx === 0}
                                            onClick={() => {
                                              if (sIdx === 0) return;
                                              const slides = [...hm.slides];
                                              [slides[sIdx - 1], slides[sIdx]] = [slides[sIdx], slides[sIdx - 1]];
                                              updateHeroMedia(s.id, { slides });
                                            }}
                                          >
                                            ↑
                                          </button>
                                          <button
                                            type="button"
                                            className="ppm-ib"
                                            disabled={sIdx === hm.slides.length - 1}
                                            onClick={() => {
                                              if (sIdx >= hm.slides.length - 1) return;
                                              const slides = [...hm.slides];
                                              [slides[sIdx + 1], slides[sIdx]] = [slides[sIdx], slides[sIdx + 1]];
                                              updateHeroMedia(s.id, { slides });
                                            }}
                                          >
                                            ↓
                                          </button>
                                          <button
                                            type="button"
                                            className="ppm-ib"
                                            style={{ color: 'var(--red)', marginLeft: 'auto' }}
                                            disabled={hm.slides.length <= 1}
                                            onClick={() => {
                                              if (hm.slides.length <= 1) return;
                                              updateHeroMedia(s.id, {
                                                slides: hm.slides.filter((_, xi) => xi !== sIdx),
                                              });
                                            }}
                                          >
                                            ✕
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>

                                <button
                                  type="button"
                                  className="ppm-btn o s"
                                  style={{ marginTop: 10 }}
                                  onClick={() =>
                                    updateHeroMedia(s.id, {
                                      slides: [
                                        ...(hm.slides || []),
                                        { src: '/images/hero/hero-3.jpg', alt: 'Hero slide', position: 'center 35%' },
                                      ],
                                    })
                                  }
                                >
                                  + Add slide slot
                                </button>
                              </div>
                            ) : (
                              <div>
                                <div className="ppm-fg">
                                  <div>
                                    <label>Upload background video (MP4 / WebM)</label>
                                    <label
                                      className="ppm-img-upload"
                                      style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 4 }}
                                    >
                                      <span>
                                        {uploadingKey === `${s.id}-hero-video`
                                          ? '⏳ Uploading video…'
                                          : hm.videoUrl
                                          ? '🎬 Replace background video'
                                          : '⬆ Click to upload video file (.mp4, .webm)'}
                                      </span>
                                      <input
                                        type="file"
                                        accept="video/mp4,video/webm,video/quicktime"
                                        style={{ display: 'none' }}
                                        onChange={(e) => handleHeroVideoUpload(s.id, e.target.files?.[0] || null)}
                                      />
                                    </label>
                                    <label style={{ marginTop: 8 }}>Or paste video URL (MP4 or YouTube)</label>
                                    <input
                                      value={hm.videoUrl || ''}
                                      placeholder="https://... or /uploads/video.mp4 or YouTube link"
                                      onChange={(e) => updateHeroMedia(s.id, { videoUrl: e.target.value })}
                                    />
                                  </div>

                                  <div>
                                    <label>Fallback / poster image</label>
                                    <label className="ppm-img-upload" style={{ cursor: 'pointer', flexDirection: 'column', gap: 6 }}>
                                      {hm.videoPoster && (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                          src={resolveMediaUrl(hm.videoPoster)}
                                          alt="Video poster"
                                          style={{ height: 64, borderRadius: 6, objectFit: 'cover' }}
                                        />
                                      )}
                                      <span>
                                        {uploadingKey === `${s.id}-hero-poster` ? 'Uploading…' : '⬆ Upload / Replace poster image'}
                                      </span>
                                      <input
                                        type="file"
                                        accept="image/*"
                                        style={{ display: 'none' }}
                                        onChange={(e) => handleHeroPosterUpload(s.id, e.target.files?.[0] || null)}
                                      />
                                    </label>
                                  </div>
                                </div>

                                {hm.videoUrl && !hm.videoUrl.includes('youtube.com') && !hm.videoUrl.includes('youtu.be') && (
                                  <div style={{ marginTop: 12 }}>
                                    <label>Video preview</label>
                                    <video
                                      src={resolveMediaUrl(hm.videoUrl)}
                                      poster={resolveMediaUrl(hm.videoPoster)}
                                      controls
                                      muted
                                      loop
                                      style={{ width: '100%', maxHeight: 220, borderRadius: 10, background: '#000' }}
                                    />
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* 0B. ABUNE DISKOROS STORY PHOTOS & VIDEOS */}
                      {s.k === 'abuneMedia' && (() => {
                        const am = s.abuneMedia || INITIAL_ABUNE_MEDIA;
                        const photos = am.photos || [];
                        const videos = am.videos || [];
                        return (
                          <div>
                            <div className="ppm-note" style={{ marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                              <span>
                                Photos and videos uploaded here appear on the dedicated <b>Abune Diskoros Story Page</b> when visitors click <b>&ldquo;Read more&rdquo;</b> on the About page.
                              </span>
                              <Link href="/about/abune-diskoros" target="_blank" className="ppm-btn o s">
                                Preview Story Page ↗
                              </Link>
                            </div>

                            {/* Story Photos */}
                            <div style={{ marginBottom: 22 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                                <label style={{ margin: 0, fontSize: 13 }}>Story Photos ({photos.length})</label>
                                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                  <label className="ppm-btn g s" style={{ margin: 0, cursor: 'pointer' }}>
                                    {uploadingKey === `${s.id}-abune-photo` ? 'Uploading…' : '⬆ Upload story photos'}
                                    <input
                                      type="file"
                                      accept="image/*"
                                      multiple
                                      style={{ display: 'none' }}
                                      onChange={(e) => handleAbunePhotosUpload(s.id, e.target.files)}
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    className="ppm-btn o s"
                                    onClick={() =>
                                      updateAbuneMedia(s.id, {
                                        photos: [
                                          ...photos,
                                          { src: '/images/abune-diskoros-portrait.png', caption: 'Archival Photo', year: '', description: '' },
                                        ],
                                      })
                                    }
                                  >
                                    + Add photo slot
                                  </button>
                                </div>
                              </div>

                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 12 }}>
                                {photos.map((photo, pIdx) => (
                                  <div
                                    key={pIdx}
                                    style={{
                                      border: '1px solid var(--line)',
                                      borderRadius: 10,
                                      overflow: 'hidden',
                                      background: '#fff',
                                    }}
                                  >
                                    <div style={{ position: 'relative', height: 130, background: '#082052' }}>
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={resolveMediaUrl(photo.src)}
                                        alt={photo.caption || `Photo ${pIdx + 1}`}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                      />
                                      <span
                                        style={{
                                          position: 'absolute',
                                          top: 6,
                                          left: 6,
                                          background: 'rgba(8,32,82,0.85)',
                                          color: '#fff',
                                          padding: '2px 8px',
                                          borderRadius: 99,
                                          fontSize: 11,
                                          fontWeight: 700,
                                        }}
                                      >
                                        Photo #{pIdx + 1}
                                      </span>
                                    </div>
                                    <div style={{ padding: 10 }}>
                                      <label style={{ marginTop: 0, fontSize: 11 }}>Caption / Title</label>
                                      <input
                                        value={photo.caption || ''}
                                        placeholder="e.g. Serving at Debre Dioskoros"
                                        onChange={(e) => {
                                          const next = photos.map((x, xi) => (xi === pIdx ? { ...x, caption: e.target.value } : x));
                                          updateAbuneMedia(s.id, { photos: next });
                                        }}
                                        style={{ fontSize: 12 }}
                                      />
                                      <label style={{ marginTop: 6, fontSize: 11 }}>Year / Era (optional)</label>
                                      <input
                                        value={photo.year || ''}
                                        placeholder="e.g. 1995 or Liturgy"
                                        onChange={(e) => {
                                          const next = photos.map((x, xi) => (xi === pIdx ? { ...x, year: e.target.value } : x));
                                          updateAbuneMedia(s.id, { photos: next });
                                        }}
                                        style={{ fontSize: 12 }}
                                      />
                                      <label style={{ marginTop: 6, fontSize: 11 }}>Story description (optional)</label>
                                      <textarea
                                        rows={2}
                                        value={photo.description || ''}
                                        placeholder="Tell the story behind this photo..."
                                        onChange={(e) => {
                                          const next = photos.map((x, xi) => (xi === pIdx ? { ...x, description: e.target.value } : x));
                                          updateAbuneMedia(s.id, { photos: next });
                                        }}
                                        style={{ fontSize: 12 }}
                                      />
                                      <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                                        <label className="ppm-btn o s" style={{ margin: 0, cursor: 'pointer' }}>
                                          Replace image
                                          <input
                                            type="file"
                                            accept="image/*"
                                            style={{ display: 'none' }}
                                            onChange={(e) => handleAbunePhotosUpload(s.id, e.target.files, pIdx)}
                                          />
                                        </label>
                                        <button
                                          type="button"
                                          className="ppm-ib"
                                          disabled={pIdx === 0}
                                          onClick={() => {
                                            if (pIdx === 0) return;
                                            const next = [...photos];
                                            [next[pIdx - 1], next[pIdx]] = [next[pIdx], next[pIdx - 1]];
                                            updateAbuneMedia(s.id, { photos: next });
                                          }}
                                        >
                                          ↑
                                        </button>
                                        <button
                                          type="button"
                                          className="ppm-ib"
                                          disabled={pIdx >= photos.length - 1}
                                          onClick={() => {
                                            if (pIdx >= photos.length - 1) return;
                                            const next = [...photos];
                                            [next[pIdx + 1], next[pIdx]] = [next[pIdx], next[pIdx + 1]];
                                            updateAbuneMedia(s.id, { photos: next });
                                          }}
                                        >
                                          ↓
                                        </button>
                                        <button
                                          type="button"
                                          className="ppm-ib"
                                          style={{ color: 'var(--red)', marginLeft: 'auto' }}
                                          onClick={() =>
                                            updateAbuneMedia(s.id, { photos: photos.filter((_, xi) => xi !== pIdx) })
                                          }
                                        >
                                          ✕
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Story Videos */}
                            <div style={{ borderTop: '1px solid var(--line)', paddingTop: 16 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                                <label style={{ margin: 0, fontSize: 13 }}>Story Videos ({videos.length})</label>
                                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                  <label className="ppm-btn g s" style={{ margin: 0, cursor: 'pointer' }}>
                                    {uploadingKey === `${s.id}-abune-video-new` ? 'Uploading video…' : '⬆ Upload video (.mp4 / .webm)'}
                                    <input
                                      type="file"
                                      accept="video/mp4,video/webm,video/quicktime"
                                      style={{ display: 'none' }}
                                      onChange={(e) => handleAbuneVideoUpload(s.id, e.target.files?.[0] || null)}
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    className="ppm-btn o s"
                                    onClick={() =>
                                      updateAbuneMedia(s.id, {
                                        videos: [
                                          ...videos,
                                          { url: '', title: 'Video Tribute', description: '', poster: '', duration: '' },
                                        ],
                                      })
                                    }
                                  >
                                    + Add video URL / YouTube
                                  </button>
                                </div>
                              </div>

                              {videos.length === 0 ? (
                                <div style={{ padding: 14, border: '1px dashed var(--line)', borderRadius: 10, color: 'var(--slate)', fontSize: 12.5, background: '#fcfaf6' }}>
                                  No videos added yet. Upload an MP4/WebM recording or click <b>&ldquo;+ Add video URL / YouTube&rdquo;</b> to embed teachings, documentaries, or tributes about Abune Diskoros.
                                </div>
                              ) : (
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
                                  {videos.map((vid, vIdx) => (
                                    <div
                                      key={vIdx}
                                      style={{
                                        border: '1px solid var(--line)',
                                        borderRadius: 10,
                                        padding: 12,
                                        background: '#fff',
                                      }}
                                    >
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                        <b style={{ fontSize: 12.5, color: 'var(--navy)' }}>Video #{vIdx + 1}</b>
                                        <div style={{ display: 'flex', gap: 4 }}>
                                          <button
                                            type="button"
                                            className="ppm-ib"
                                            disabled={vIdx === 0}
                                            onClick={() => {
                                              if (vIdx === 0) return;
                                              const next = [...videos];
                                              [next[vIdx - 1], next[vIdx]] = [next[vIdx], next[vIdx - 1]];
                                              updateAbuneMedia(s.id, { videos: next });
                                            }}
                                          >
                                            ↑
                                          </button>
                                          <button
                                            type="button"
                                            className="ppm-ib"
                                            disabled={vIdx >= videos.length - 1}
                                            onClick={() => {
                                              if (vIdx >= videos.length - 1) return;
                                              const next = [...videos];
                                              [next[vIdx + 1], next[vIdx]] = [next[vIdx], next[vIdx + 1]];
                                              updateAbuneMedia(s.id, { videos: next });
                                            }}
                                          >
                                            ↓
                                          </button>
                                          <button
                                            type="button"
                                            className="ppm-ib"
                                            style={{ color: 'var(--red)' }}
                                            onClick={() =>
                                              updateAbuneMedia(s.id, { videos: videos.filter((_, xi) => xi !== vIdx) })
                                            }
                                          >
                                            ✕
                                          </button>
                                        </div>
                                      </div>

                                      <label style={{ marginTop: 0, fontSize: 11 }}>Video Title</label>
                                      <input
                                        value={vid.title || ''}
                                        placeholder="e.g. Life & Teachings of Abune Diskoros"
                                        onChange={(e) => {
                                          const next = videos.map((x, xi) => (xi === vIdx ? { ...x, title: e.target.value } : x));
                                          updateAbuneMedia(s.id, { videos: next });
                                        }}
                                        style={{ fontSize: 12 }}
                                      />

                                      <label style={{ marginTop: 6, fontSize: 11 }}>Video File or YouTube URL</label>
                                      <input
                                        value={vid.url || ''}
                                        placeholder="https://youtube.com/... or /api/cms/upload?file=..."
                                        onChange={(e) => {
                                          const next = videos.map((x, xi) => (xi === vIdx ? { ...x, url: e.target.value } : x));
                                          updateAbuneMedia(s.id, { videos: next });
                                        }}
                                        style={{ fontSize: 12 }}
                                      />

                                      <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                                        <label className="ppm-btn o s" style={{ margin: 0, cursor: 'pointer' }}>
                                          {uploadingKey === `${s.id}-abune-video-${vIdx}` ? 'Uploading…' : '⬆ Upload video file'}
                                          <input
                                            type="file"
                                            accept="video/mp4,video/webm,video/quicktime"
                                            style={{ display: 'none' }}
                                            onChange={(e) => handleAbuneVideoUpload(s.id, e.target.files?.[0] || null, vIdx)}
                                          />
                                        </label>
                                        <label className="ppm-btn o s" style={{ margin: 0, cursor: 'pointer' }}>
                                          {uploadingKey === `${s.id}-abune-vposter-${vIdx}` ? 'Uploading…' : '🖼️ Thumbnail'}
                                          <input
                                            type="file"
                                            accept="image/*"
                                            style={{ display: 'none' }}
                                            onChange={(e) => handleAbuneVideoPosterUpload(s.id, e.target.files?.[0] || null, vIdx)}
                                          />
                                        </label>
                                      </div>

                                      <label style={{ marginTop: 6, fontSize: 11 }}>Duration / Year (optional)</label>
                                      <input
                                        value={vid.duration || ''}
                                        placeholder="e.g. 12:40 · 2004 Documentary"
                                        onChange={(e) => {
                                          const next = videos.map((x, xi) => (xi === vIdx ? { ...x, duration: e.target.value } : x));
                                          updateAbuneMedia(s.id, { videos: next });
                                        }}
                                        style={{ fontSize: 12 }}
                                      />

                                      <label style={{ marginTop: 6, fontSize: 11 }}>Description</label>
                                      <textarea
                                        rows={2}
                                        value={vid.description || ''}
                                        placeholder="Describe what this video shares about Abune Diskoros..."
                                        onChange={(e) => {
                                          const next = videos.map((x, xi) => (xi === vIdx ? { ...x, description: e.target.value } : x));
                                          updateAbuneMedia(s.id, { videos: next });
                                        }}
                                        style={{ fontSize: 12 }}
                                      />

                                      {vid.url && !vid.url.includes('youtube.com') && !vid.url.includes('youtu.be') && (
                                        <video
                                          src={resolveMediaUrl(vid.url)}
                                          poster={vid.poster ? resolveMediaUrl(vid.poster) : undefined}
                                          controls
                                          style={{ width: '100%', maxHeight: 150, borderRadius: 8, marginTop: 8, background: '#000' }}
                                        />
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })()}

                      {/* 1. TEXT SECTION */}
                      {s.k === 'text' && (
                        <>
                          {pageSlug === 'about' && s.id === 'lg' && (
                            <div className="ppm-note" style={{ marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                              <span>
                                On the About page, this story automatically truncates after a couple of sentences with a <b>&ldquo;Read more →&rdquo;</b> link to the dedicated Abune Diskoros story, photos &amp; videos page.
                              </span>
                              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                <Link href="/admin/pages/abune-diskoros" className="ppm-btn g s">
                                  Manage Full Story, Photos &amp; Videos →
                                </Link>
                                <Link href="/about/abune-diskoros" target="_blank" className="ppm-btn o s">
                                  Open Live Page ↗
                                </Link>
                              </div>
                            </div>
                          )}
                          <div className="ppm-fg">
                            {s.f?.map((field, fIdx) => {
                              const uploadId = `${s.id}-${fIdx}`;
                              const isUploading = uploadingKey === uploadId;
                              const resolvedUrl = resolveMediaUrl(field.v);
                              const isImagePreview =
                                field.img &&
                                field.v &&
                                (!field.accept || field.accept.includes('image')) &&
                                (field.v.startsWith('/') || field.v.startsWith('http') || field.v.startsWith('data:'));

                              return (
                                <div key={fIdx}>
                                  <label>{field.l}</label>
                                  {field.img ? (
                                    <div>
                                      <label
                                        className="ppm-img-upload"
                                        style={{
                                          cursor: 'pointer',
                                          flexDirection: 'column',
                                          gap: 6,
                                          padding: 12,
                                          minHeight: 84,
                                        }}
                                      >
                                        {isImagePreview && (
                                          // eslint-disable-next-line @next/next/no-img-element
                                          <img
                                            src={resolvedUrl}
                                            alt={field.l}
                                            style={{ maxHeight: 96, maxWidth: '100%', borderRadius: 6, objectFit: 'cover' }}
                                          />
                                        )}
                                        <span style={{ fontSize: 12 }}>
                                          {isUploading
                                            ? '⏳ Uploading…'
                                            : field.v
                                            ? `⬆ Replace · ${field.v.split('/').pop()?.slice(0, 32)}`
                                            : '⬆ Click to upload file'}
                                        </span>
                                        <input
                                          type="file"
                                          accept={field.accept || 'image/*'}
                                          style={{ display: 'none' }}
                                          onChange={(e) =>
                                            handleFieldFileUpload(s.id, fIdx, e.target.files?.[0] || null)
                                          }
                                        />
                                      </label>
                                      <input
                                        type="text"
                                        value={field.v}
                                        placeholder="Uploaded path or image URL"
                                        onChange={(e) => updateTextField(s.id, fIdx, 'v', e.target.value)}
                                        style={{ marginTop: 6, fontSize: 12 }}
                                      />
                                    </div>
                                  ) : field.a ? (
                                    <textarea
                                      rows={3}
                                      value={field.v}
                                      onChange={(e) => updateTextField(s.id, fIdx, 'v', e.target.value)}
                                    />
                                  ) : field.sel ? (
                                    <select
                                      value={field.v}
                                      onChange={(e) => updateTextField(s.id, fIdx, 'v', e.target.value)}
                                    >
                                      {field.sel.map((o) => (
                                        <option key={o} value={o}>
                                          {o}
                                        </option>
                                      ))}
                                    </select>
                                  ) : (
                                    <input
                                      type={field.type || 'text'}
                                      value={field.v}
                                      onChange={(e) => updateTextField(s.id, fIdx, 'v', e.target.value)}
                                    />
                                  )}
                                  {field.am !== undefined && (
                                    <input
                                      className="am"
                                      style={{ marginTop: 6 }}
                                      value={field.am}
                                      placeholder="አማርኛ"
                                      onChange={(e) => updateTextField(s.id, fIdx, 'am', e.target.value)}
                                    />
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Text Sub-table */}
                          {s.sub && (
                            <div style={{ marginTop: 14 }}>
                              <label>{s.sub.l}</label>
                              {s.sub.items.map((row, rIdx) => (
                                <div
                                  key={rIdx}
                                  className="ppm-lr"
                                  style={{
                                    gridTemplateColumns: `repeat(${s.sub?.cols.length || 1}, 1fr) auto`,
                                  }}
                                >
                                  {s.sub?.cols.map((col, cIdx) => (
                                    <div key={cIdx}>
                                      <label style={{ margin: '0 0 2px', fontSize: 10 }}>{col}</label>
                                      <input
                                        value={row[cIdx] || ''}
                                        onChange={(e) => updateSubCell(s.id, rIdx, cIdx, e.target.value)}
                                      />
                                    </div>
                                  ))}
                                  <div className="ac">
                                    <button type="button" className="ppm-ib" onClick={() => moveSubItem(s.id, rIdx, -1)}>
                                      ↑
                                    </button>
                                    <button type="button" className="ppm-ib" onClick={() => moveSubItem(s.id, rIdx, 1)}>
                                      ↓
                                    </button>
                                    <button type="button" className="ppm-ib" onClick={() => removeSubItem(s.id, rIdx)}>
                                      ✕
                                    </button>
                                  </div>
                                </div>
                              ))}
                              <button
                                type="button"
                                className="ppm-btn o s"
                                style={{ marginTop: 8 }}
                                onClick={() => addSubItem(s.id)}
                              >
                                + Add {s.sub.l}
                              </button>
                            </div>
                          )}
                        </>
                      )}

                      {/* 2. LIST SECTION */}
                      {s.k === 'list' && (
                        <>
                          {s.intro && (
                            <div className="ppm-fg">
                              {s.intro.map((f, iIdx) => (
                                <div key={iIdx}>
                                  <label>{f.l}</label>
                                  {f.a ? (
                                    <textarea
                                      rows={3}
                                      value={f.v}
                                      onChange={(e) => updateIntroField(s.id, iIdx, 'v', e.target.value)}
                                    />
                                  ) : (
                                    <input
                                      value={f.v}
                                      onChange={(e) => updateIntroField(s.id, iIdx, 'v', e.target.value)}
                                    />
                                  )}
                                  {f.am !== undefined && (
                                    <input
                                      className="am"
                                      style={{ marginTop: 6 }}
                                      value={f.am}
                                      placeholder="አማርኛ"
                                      onChange={(e) => updateIntroField(s.id, iIdx, 'am', e.target.value)}
                                    />
                                  )}
                                </div>
                              ))}
                            </div>
                          )}

                          <label style={{ marginTop: 14 }}>Items (shown in this order)</label>
                          {s.items?.map((r, rIdx) => (
                            <div
                              key={rIdx}
                              className="ppm-lr"
                              style={{
                                gridTemplateColumns: `repeat(${s.cols?.length || 1}, 1fr) auto`,
                              }}
                            >
                              {s.cols?.map((c, cIdx) => (
                                <div key={cIdx}>
                                  <label style={{ margin: '0 0 2px', fontSize: 10 }}>{c}</label>
                                  <input
                                    value={r[cIdx] || ''}
                                    onChange={(e) => updateListCell(s.id, rIdx, cIdx, e.target.value)}
                                  />
                                </div>
                              ))}
                              <div className="ac">
                                <button type="button" className="ppm-ib" onClick={() => moveListItem(s.id, rIdx, -1)}>
                                  ↑
                                </button>
                                <button type="button" className="ppm-ib" onClick={() => moveListItem(s.id, rIdx, 1)}>
                                  ↓
                                </button>
                                <button type="button" className="ppm-ib" onClick={() => removeListItem(s.id, rIdx)}>
                                  ✕
                                </button>
                              </div>
                            </div>
                          ))}

                          {!s.max || (s.items && s.items.length < s.max) ? (
                            <button
                              type="button"
                              className="ppm-btn o s"
                              style={{ marginTop: 8 }}
                              onClick={() => addListItem(s.id)}
                            >
                              + Add item
                            </button>
                          ) : (
                            <small style={{ color: 'var(--slate)', display: 'block', marginTop: 8 }}>
                              Maximum reached for this layout.
                            </small>
                          )}

                          {s.extra && (
                            <div className="ppm-fg" style={{ marginTop: 12 }}>
                              {s.extra.map((f, eIdx) => (
                                <div key={eIdx}>
                                  <label>{f.l}</label>
                                  <input
                                    value={f.v}
                                    onChange={(e) => updateExtraField(s.id, eIdx, e.target.value)}
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </>
                      )}

                      {/* 3. AUTOMATIC SECTION */}
                      {s.k === 'auto' && <div className="ppm-note">{s.info}</div>}

                      {/* 4. MODULE (TABLE / RECORDS) */}
                      {s.k === 'module' && s.mod && (
                        <>
                          <div className="ppm-note w">
                            Manage live records below. Saving an item updates the backend database and the public page immediately.
                          </div>
                          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                            <button
                              type="button"
                              className="ppm-btn g s"
                              onClick={() => openModuleForm(s.id, -1)}
                            >
                              + Add new
                            </button>
                          </div>
                          <div className="ppm-wrap">
                            <table className="ppm-table">
                              <thead>
                                <tr>
                                  {s.mod.cols.map((col) => (
                                    <th key={col}>{col}</th>
                                  ))}
                                  <th style={{ width: 120 }}>Actions</th>
                                </tr>
                              </thead>
                              <tbody>
                                {s.mod.rows.map((row, rIdx) => (
                                  <tr key={rIdx}>
                                    {row.map((cell, cIdx) => (
                                      <td key={cIdx}>
                                        {SV.includes(cell) ? (
                                          <span
                                            className={`ppm-tag ${cell === 'Published' ? 'ppm-pub' : 'ppm-dr'}`}
                                          >
                                            {cell}
                                          </span>
                                        ) : (
                                          cell
                                        )}
                                      </td>
                                    ))}
                                    <td style={{ whiteSpace: 'nowrap' }}>
                                      <button
                                        type="button"
                                        className="ppm-btn o s"
                                        onClick={() => openModuleForm(s.id, rIdx)}
                                      >
                                        Edit
                                      </button>{' '}
                                      <button
                                        type="button"
                                        className="ppm-btn r s"
                                        onClick={() => deleteModuleRow(s.id, rIdx)}
                                      >
                                        Delete
                                      </button>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </>
                      )}

                      {/* 5. GALLERY MANAGER */}
                      {s.k === 'gallery' && (
                        <div>
                          <div className="ppm-note w">
                            <b>Order matters.</b> The photos below appear on the public Gallery in exactly this order.
                          </div>

                          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginTop: 14 }}>
                            <div>
                              <label style={{ marginTop: 0 }}>Hero collage (top right of page)</label>
                              <div className="ppm-hero3">
                                {heroPhotoIds.map((hid, hIdx) => {
                                  const p = galleryPhotos.find((x) => x.id === hid) || galleryPhotos[0];
                                  return (
                                    <div
                                      key={hIdx}
                                      style={{
                                        background: p?.src
                                          ? `url(${resolveMediaUrl(p.src)}) center/cover`
                                          : `linear-gradient(135deg, ${p?.c || GALLERY_PALETTES[0]})`,
                                      }}
                                    >
                                      {hIdx === 0 ? 'Large' : 'Small'}: {p?.t}
                                    </div>
                                  );
                                })}
                              </div>
                              <button
                                type="button"
                                className="ppm-btn o s"
                                style={{ marginTop: 8 }}
                                onClick={pickHeroCollage}
                              >
                                Change hero photos
                              </button>
                            </div>

                            <div style={{ flex: 1, minWidth: 220 }}>
                              <label style={{ marginTop: 0 }}>Categories (filter chips on the page)</label>
                              <div className="ppm-chips">
                                {galleryCategories.map((cat, catIdx) => (
                                  <span key={cat} className="ppm-chip">
                                    {cat}{' '}
                                    <b
                                      style={{ cursor: 'pointer', marginLeft: 6, color: 'var(--red)' }}
                                      onClick={() => {
                                        setGalleryCategories((prev) => prev.filter((_, i) => i !== catIdx));
                                        markDirty();
                                      }}
                                    >
                                      ✕
                                    </b>
                                  </span>
                                ))}
                                <span className="ppm-chip on" style={{ cursor: 'pointer' }} onClick={addCategory}>
                                  + Add category
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Upload bar & Filters */}
                          <div
                            style={{
                              display: 'flex',
                              gap: 12,
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              marginTop: 18,
                              paddingTop: 14,
                              borderTop: '1px solid var(--line)',
                            }}
                          >
                            <button
                              type="button"
                              className="ppm-btn g"
                              onClick={() => {
                                setGalPending([]);
                                setGalCat(galleryCategories[0] || 'Worship');
                                setGalUploadOpen(true);
                              }}
                            >
                              ⬆ Upload photos
                            </button>
                            <div className="ppm-chips" style={{ flex: 1 }}>
                              {['All', ...galleryCategories].map((cat) => (
                                <span
                                  key={cat}
                                  className={`ppm-chip ${galleryFilter === cat ? 'on' : ''}`}
                                  onClick={() => setGalleryFilter(cat)}
                                >
                                  {cat}
                                </span>
                              ))}
                            </div>
                            <small style={{ color: 'var(--slate)' }}>{galleryPhotos.length} photos</small>
                          </div>

                          {/* Photos Masonry Columns */}
                          <div className="ppm-gal">
                            {galleryPhotos
                              .filter((g) => galleryFilter === 'All' || g.cat === galleryFilter)
                              .map((g, pIdx) => (
                                <div key={g.id} className="ppm-gt">
                                  <div
                                    className="ph"
                                    style={{
                                      height: g.h,
                                      background: g.src
                                        ? `url(${resolveMediaUrl(g.src)}) center/cover`
                                        : `linear-gradient(135deg, ${g.c})`,
                                    }}
                                  >
                                    <span className="nb">#{pIdx + 1}</span>
                                    {g.nw && <span className="nw">NEW</span>}
                                    {!g.src && g.t}
                                  </div>
                                  <div className="ft">
                                    <b>{g.t}</b>
                                    <small>
                                      {g.cat} · {g.alt ? 'alt ✓' : <span style={{ color: 'var(--red)' }}>no alt text</span>}
                                    </small>
                                  </div>
                                  <div className="bt">
                                    <button type="button" className="ppm-ib" title="Move to top" onClick={() => moveGalleryPhoto(pIdx, 'top')}>
                                      ⤒
                                    </button>
                                    <button type="button" className="ppm-ib" title="Move up" onClick={() => moveGalleryPhoto(pIdx, -1)}>
                                      ↑
                                    </button>
                                    <button type="button" className="ppm-ib" title="Move down" onClick={() => moveGalleryPhoto(pIdx, 1)}>
                                      ↓
                                    </button>
                                    <button type="button" className="ppm-ib" title="Move to bottom" onClick={() => moveGalleryPhoto(pIdx, 'bot')}>
                                      ⤓
                                    </button>
                                    <button type="button" className="ppm-ib" onClick={() => editGalleryPhoto(pIdx)}>
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      className="ppm-ib"
                                      style={{ color: 'var(--red)' }}
                                      onClick={() => deleteGalleryPhoto(pIdx)}
                                    >
                                      ✕
                                    </button>
                                  </div>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Controlled Module Item Modal ── */}
      {modModalOpen && (() => {
        const s = pages[pageSlug]?.secs?.find((x) => x.id === modModalSecId);
        if (!s?.mod) return null;
        return (
          <div className="ppm-modal" onClick={() => setModModalOpen(false)}>
            <div className="card" onClick={(e) => e.stopPropagation()}>
              <h3>{modModalRowIdx >= 0 ? 'Edit item' : 'Add new item'}</h3>
              <div className="ppm-fg">
                {s.mod.form.map((f, i) => (
                  <div key={i}>
                    <label>{f.l}</label>
                    {f.img ? (
                      <div>
                        <label className="ppm-img-upload" style={{ cursor: 'pointer' }}>
                          <span>
                            {uploadingKey === `mod-${f.l}`
                              ? '⏳ Uploading…'
                              : modFormValues[f.l]
                              ? `⬆ Replace · ${modFormValues[f.l].split('/').pop()?.slice(0, 26)}`
                              : '⬆ Upload file'}
                          </span>
                          <input
                            type="file"
                            accept={f.accept || 'image/*'}
                            style={{ display: 'none' }}
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setUploadingKey(`mod-${f.l}`);
                              try {
                                const up = await uploadCmsFile(file);
                                setModFormValues((prev) => ({ ...prev, [f.l]: up.url }));
                                showToast(`Uploaded ${up.originalName}`);
                              } catch (err: any) {
                                showToast(err?.message || 'Upload failed');
                              } finally {
                                setUploadingKey(null);
                              }
                            }}
                          />
                        </label>
                      </div>
                    ) : f.a ? (
                      <textarea
                        rows={3}
                        value={modFormValues[f.l] ?? ''}
                        onChange={(e) => setModFormValues((prev) => ({ ...prev, [f.l]: e.target.value }))}
                      />
                    ) : f.sel ? (
                      <select
                        value={modFormValues[f.l] ?? f.sel[0]}
                        onChange={(e) => setModFormValues((prev) => ({ ...prev, [f.l]: e.target.value }))}
                      >
                        {f.sel.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={f.type || 'text'}
                        value={modFormValues[f.l] ?? ''}
                        onChange={(e) => setModFormValues((prev) => ({ ...prev, [f.l]: e.target.value }))}
                      />
                    )}
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 18 }}>
                <button type="button" className="ppm-btn o" onClick={() => setModModalOpen(false)}>
                  Cancel
                </button>
                <button type="button" className="ppm-btn g" disabled={modSaving} onClick={handleSaveModuleItem}>
                  {modSaving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── Controlled Gallery Upload Modal ── */}
      {galUploadOpen && (
        <div className="ppm-modal" onClick={() => setGalUploadOpen(false)}>
          <div className="card" onClick={(e) => e.stopPropagation()}>
            <h3>Upload photos</h3>
            <label className="ppm-img-upload" style={{ height: 80, cursor: 'pointer' }}>
              {uploadingKey === 'gallery-modal'
                ? '⏳ Uploading selected images…'
                : '⬆ Click to choose images (JPG, PNG, WebP)'}
              <input
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={(e) => handleGalleryFileSelect(e.target.files)}
              />
            </label>

            {galPending.length > 0 && (
              <div style={{ marginTop: 12 }}>
                {galPending.map((f, i) => (
                  <div
                    key={i}
                    className="ppm-lr"
                    style={{ gridTemplateColumns: '60px 1fr 1fr auto', marginBottom: 8 }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveMediaUrl(f.src)}
                      alt={f.alt}
                      style={{ width: 60, height: 44, objectFit: 'cover', borderRadius: 6 }}
                    />
                    <input
                      placeholder="Title"
                      value={f.t}
                      onChange={(e) =>
                        setGalPending((prev) => prev.map((x, xi) => (xi === i ? { ...x, t: e.target.value } : x)))
                      }
                    />
                    <input
                      placeholder="Alt text *"
                      value={f.alt}
                      onChange={(e) =>
                        setGalPending((prev) => prev.map((x, xi) => (xi === i ? { ...x, alt: e.target.value } : x)))
                      }
                    />
                    <button
                      type="button"
                      className="ppm-ib"
                      onClick={() => setGalPending((prev) => prev.filter((_, xi) => xi !== i))}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="ppm-fg" style={{ marginTop: 12 }}>
              <div>
                <label>Category</label>
                <select value={galCat} onChange={(e) => setGalCat(e.target.value)}>
                  {galleryCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label>Status</label>
                <select value={galStatus} onChange={(e) => setGalStatus(e.target.value)}>
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                </select>
              </div>
            </div>

            <label style={{ marginTop: 14 }}>Where should these photos appear in the gallery?</label>
            <div className="ppm-pos">
              <label className={`o ${galPos === 'top' ? 'on' : ''}`}>
                <input type="radio" name="pp" checked={galPos === 'top'} onChange={() => setGalPos('top')} />
                <span>
                  <b>Add at the top</b>
                  <br />
                  <small style={{ color: 'var(--slate)' }}>Becomes the first photo(s) on the page</small>
                </span>
              </label>
              <label className={`o ${galPos === 'bot' ? 'on' : ''}`}>
                <input type="radio" name="pp" checked={galPos === 'bot'} onChange={() => setGalPos('bot')} />
                <span>
                  <b>Add at the bottom</b>
                  <br />
                  <small style={{ color: 'var(--slate)' }}>Becomes the last photo(s)</small>
                </span>
              </label>
              <label className={`o ${galPos === 'aft' ? 'on' : ''}`}>
                <input type="radio" name="pp" checked={galPos === 'aft'} onChange={() => setGalPos('aft')} />
                <span style={{ flex: 1 }}>
                  <b>Insert after a specific photo</b>
                  {galPos === 'aft' && (
                    <select
                      style={{ marginTop: 6 }}
                      value={galAfterIdx}
                      onChange={(e) => setGalAfterIdx(+e.target.value)}
                    >
                      {galleryPhotos.map((g, i) => (
                        <option key={g.id} value={i}>
                          #{i + 1} · {g.t}
                        </option>
                      ))}
                    </select>
                  )}
                </span>
              </label>
            </div>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 18 }}>
              <button type="button" className="ppm-btn o" onClick={() => setGalUploadOpen(false)}>
                Cancel
              </button>
              <button type="button" className="ppm-btn g" onClick={handleConfirmGalleryUpload}>
                Add to gallery
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Generic Modal ── */}
      {modalOpen && (
        <div className="ppm-modal" onClick={closeModal}>
          <div className="card" onClick={(e) => e.stopPropagation()}>
            <h3>{modalTitle}</h3>
            <div>{modalContent}</div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 18 }}>
              <button type="button" className="ppm-btn o" onClick={closeModal}>
                Cancel
              </button>
              {modalOkText && (
                <button
                  type="button"
                  className="ppm-btn g"
                  onClick={() => {
                    if (modalOnOk) modalOnOk();
                  }}
                >
                  {modalOkText}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Toast Notification ── */}
      {toastText && <div className="ppm-toast">{toastText}</div>}
    </div>
  );
}
