'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import {
  fetchAdminCmsPages,
  saveCmsPage,
  uploadCmsFile,
  resolveMediaUrl,
  mergePageWithDefaults,
} from '@/lib/cmsStore';
import {
  listAdminGalleryAlbums,
  createAdminGalleryAlbum,
  addPhotoToAdminAlbum,
  deleteAdminGalleryPhoto,
  getPublicGalleryAlbumWithPhotos,
} from '@/services/adminContent';

interface GalleryItem {
  id: string | number;
  t: string;
  cat: string;
  alt: string;
  src: string;
  st?: string;
  backendPhotoId?: string;
}

const DEFAULT_CATEGORIES = ['Worship', 'Celebrations', 'Youth', 'Community'];
const CAT_AM: Record<string, string> = {
  All: 'ሁሉም',
  Worship: 'አምልኮ',
  Celebrations: 'በዓላት',
  Youth: 'ወጣቶች',
  Community: 'ማኅበረሰብ',
};

const STARTER_PHOTOS: GalleryItem[] = [
  { id: 1, t: 'Holy Scripture & Cross', cat: 'Worship', alt: 'Holy Scripture & Sacred Cross Ceremony', src: '/images/gallery/gallery-worship-1.jpg', st: 'Published' },
  { id: 2, t: 'Clergy Procession', cat: 'Celebrations', alt: 'Clergy Procession with Traditional Umbrellas', src: '/images/gallery/gallery-celebration-1.jpg', st: 'Published' },
  { id: 3, t: 'Sunday School Choir', cat: 'Youth', alt: 'Sunday School Students & Sacred Choir', src: '/images/gallery/gallery-youth-1.jpg', st: 'Published' },
  { id: 4, t: 'Congregation Worship', cat: 'Community', alt: 'Congregation Worship & Prayers', src: '/images/gallery/gallery-community-1.jpg', st: 'Published' },
  { id: 5, t: 'Church Dome Sunset', cat: 'Celebrations', alt: 'Church Dome Sunset & Golden Cross', src: '/images/gallery/gallery-architecture-1.jpg', st: 'Published' },
  { id: 6, t: 'Altar Service', cat: 'Worship', alt: 'Altar Service & Divine Liturgy', src: '/images/gallery/gallery-worship-2.jpg', st: 'Published' },
];

interface SimpleGalleryManagerProps {
  openUploadSignal?: number;
  onDataChanged?: () => void;
  onNotify?: (message: string, isError?: boolean) => void;
}

export function SimpleGalleryManager({
  openUploadSignal = 0,
  onDataChanged,
  onNotify,
}: SimpleGalleryManagerProps) {
  const { locale } = useAppStore();
  const isAm = locale === 'am';

  const [photos, setPhotos] = useState<GalleryItem[]>(STARTER_PHOTOS);
  const [catFilter, setCatFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [photoTitle, setPhotoTitle] = useState('');
  const [photoCategory, setPhotoCategory] = useState('Worship');
  const [photoSrc, setPhotoSrc] = useState('');
  const [photoPublished, setPhotoPublished] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [formErr, setFormErr] = useState('');

  const [deleteIdx, setDeleteIdx] = useState<number | null>(null);

  const loadGallery = useCallback(async () => {
    setLoading(true);
    try {
      const cms = await fetchAdminCmsPages();
      const galPage = (cms.draftPages.gallery ?? cms.publishedPages.gallery) as any;
      if (Array.isArray(galPage?.galleryPhotos) && galPage.galleryPhotos.length > 0) {
        setPhotos(galPage.galleryPhotos);
        setLoading(false);
        return;
      }

      const albums = await listAdminGalleryAlbums().catch(() => []);
      if (albums.length > 0) {
        const loaded: GalleryItem[] = [];
        for (const alb of albums) {
          const detail = await getPublicGalleryAlbumWithPhotos(alb.id);
          const list = detail?.photos || [];
          for (const ph of list) {
            loaded.push({
              id: ph.id,
              backendPhotoId: ph.id,
              t: ph.title || alb.title,
              cat: alb.title.includes('Youth')
                ? 'Youth'
                : alb.title.includes('Celebration')
                ? 'Celebrations'
                : alb.title.includes('Community')
                ? 'Community'
                : 'Worship',
              alt: ph.caption || ph.title || 'Gallery Photo',
              src: ph.imageUrl,
              st: alb.isPublished ? 'Published' : 'Draft',
            });
          }
        }
        if (loaded.length > 0) setPhotos(loaded);
      }
    } catch {
      // Keep starter list
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  const openAddModal = useCallback(() => {
    setEditIndex(null);
    setPhotoTitle('');
    setPhotoCategory('Worship');
    setPhotoSrc('');
    setPhotoPublished(true);
    setFormErr('');
    setModalOpen(true);
  }, []);

  useEffect(() => {
    if (openUploadSignal > 0) {
      openAddModal();
    }
  }, [openUploadSignal, openAddModal]);

  const openEditModal = (idx: number) => {
    const p = photos[idx];
    setEditIndex(idx);
    setPhotoTitle(p.t || '');
    setPhotoCategory(p.cat || 'Worship');
    setPhotoSrc(p.src || '');
    setPhotoPublished(p.st !== 'Draft');
    setFormErr('');
    setModalOpen(true);
  };

  const persistGalleryToCms = async (nextPhotos: GalleryItem[]) => {
    const cms = await fetchAdminCmsPages();
    const basePage = mergePageWithDefaults('gallery', cms.draftPages.gallery ?? cms.publishedPages.gallery ?? null);
    await saveCmsPage(
      'gallery',
      {
        ...basePage,
        galleryPhotos: nextPhotos,
        galleryCategories: DEFAULT_CATEGORIES,
      } as any,
      cms.visibleSections,
      true
    );
  };

  const handleUploadImage = async (file: File | null) => {
    if (!file) return;
    setUploading(true);
    setFormErr('');
    try {
      const up = await uploadCmsFile(file);
      setPhotoSrc(up.url);
      if (!photoTitle.trim()) {
        setPhotoTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
      }
      onNotify?.(
        isAm ? `«${uploadedName(up.originalName)}» ለማስቀመጥ ተዘጋጅቷል።` : `Uploaded "${uploadedName(up.originalName)}" ready to save.`
      );
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : isAm ? 'ፎቶውን መጫን አልተቻለም።' : 'Photo upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSavePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoTitle.trim()) {
      setFormErr(isAm ? 'እባክዎ ለፎቶው አጭር ርእስ ያስገቡ።' : 'Please enter a short photo title or caption.');
      return;
    }
    if (!photoSrc.trim()) {
      setFormErr(isAm ? 'እባክዎ ፎቶ ይጫኑ ወይም የምስል ሊንክ ያስገቡ።' : 'Please upload a photo or paste an image link.');
      return;
    }

    setSaving(true);
    setFormErr('');
    try {
      let nextPhotos: GalleryItem[];
      if (editIndex !== null && photos[editIndex]) {
        nextPhotos = photos.map((p, i) =>
          i === editIndex
            ? {
                ...p,
                t: photoTitle.trim(),
                alt: photoTitle.trim(),
                cat: photoCategory,
                src: photoSrc.trim(),
                st: photoPublished ? 'Published' : 'Draft',
              }
            : p
        );
      } else {
        const newItem: GalleryItem = {
          id: `gal-${Date.now()}`,
          t: photoTitle.trim(),
          alt: photoTitle.trim(),
          cat: photoCategory,
          src: photoSrc.trim(),
          st: photoPublished ? 'Published' : 'Draft',
        };
        nextPhotos = [newItem, ...photos];

        try {
          const albums = await listAdminGalleryAlbums();
          let album = albums.find((a) => a.title.toLowerCase().includes(photoCategory.toLowerCase())) || albums[0];
          if (!album) {
            album = await createAdminGalleryAlbum({
              title: photoCategory,
              description: `${photoCategory} photos`,
              isPublished: true,
            });
          }
          if (album?.id) {
            const added = await addPhotoToAdminAlbum(album.id, {
              title: newItem.t,
              caption: newItem.alt,
              imageUrl: newItem.src,
            });
            newItem.backendPhotoId = added.id;
          }
        } catch {
          // CMS persistence still succeeds
        }
      }

      await persistGalleryToCms(nextPhotos);
      setPhotos(nextPhotos);
      setModalOpen(false);
      onDataChanged?.();
      onNotify?.(
        editIndex !== null
          ? isAm
            ? 'ፎቶው ተሻሽሎ ታትሟል።'
            : 'Photo updated and published.'
          : isAm
          ? 'ፎቶው ወደ ማዕከለ ስዕሉ ተጨምሯል!'
          : 'Photo added to website gallery!'
      );
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : isAm ? 'ማዕከለ ስዕሉን ማስቀመጥ አልተቻለም።' : 'Could not save gallery changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (idx: number) => {
    const target = photos[idx];
    const nextStatus = target.st === 'Draft' ? 'Published' : 'Draft';
    const nextPhotos = photos.map((p, i) => (i === idx ? { ...p, st: nextStatus } : p));
    setPhotos(nextPhotos);
    try {
      await persistGalleryToCms(nextPhotos);
      onNotify?.(
        nextStatus === 'Published'
          ? isAm
            ? `«${target.t}» አሁን በማዕከለ ስዕሉ ውስጥ ይታያል።`
            : `"${target.t}" is now visible in the gallery.`
          : isAm
          ? `«${target.t}» ከጎብኚዎች ተደብቋል።`
          : `"${target.t}" is now hidden from visitors.`
      );
    } catch {
      onNotify?.(isAm ? 'በአካባቢ ተቀምጧል፣ ከሰርቨር ጋር ማመሳሰል አልተቻለም።' : 'Saved locally, but could not sync with server.', true);
    }
  };

  const handleDeletePhoto = async () => {
    if (deleteIdx === null || !photos[deleteIdx]) return;
    const target = photos[deleteIdx];
    const nextPhotos = photos.filter((_, i) => i !== deleteIdx);
    setSaving(true);
    try {
      if (target.backendPhotoId) {
        await deleteAdminGalleryPhoto(target.backendPhotoId).catch(() => {});
      }
      await persistGalleryToCms(nextPhotos);
      setPhotos(nextPhotos);
      setDeleteIdx(null);
      onDataChanged?.();
      onNotify?.(isAm ? `«${target.t}» ከማዕከለ ስዕሉ ተወግዷል።` : `Removed "${target.t}" from gallery.`);
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : isAm ? 'ፎቶውን መሰረዝ አልተቻለም።' : 'Could not delete photo.', true);
    } finally {
      setSaving(false);
    }
  };

  const visiblePhotos = catFilter === 'All' ? photos : photos.filter((p) => p.cat === catFilter);

  return (
    <div className={isAm ? 'am' : ''}>
      <div className="top-heading">
        <div>
          <h1>{isAm ? 'ማዕከለ ስዕል (ፎቶዎች)' : 'Photo Gallery'}</h1>
          <p>
            {isAm
              ? 'በሕዝብ ማዕከለ ስዕል ገጽ ላይ የሚታዩ የቤተክርስቲያን ፎቶዎችን ይጫኑ፣ ያደራጁ፣ ይደብቁ ወይም ይሰርዙ።'
              : 'Upload, organize, show, or remove church photos visible on the public Gallery page.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link href="/admin/pages/gallery" className="btn o" style={{ textDecoration: 'none' }}>
            {isAm ? 'የገጽ ራስጌን አስተካክል' : 'Edit Page Header'}
          </Link>
          <button type="button" className="btn g" onClick={openAddModal}>
            {isAm ? '+ ፎቶ ጫን' : '+ Upload Photo'}
          </button>
        </div>
      </div>

      {/* Category Filter */}
      <div className="card" style={{ marginBottom: 14, padding: '12px 16px' }}>
        <div className="chips" style={{ marginBottom: 0 }}>
          {['All', ...DEFAULT_CATEGORIES].map((c) => (
            <button
              key={c}
              type="button"
              className={`chip ${catFilter === c ? 'on' : ''}`}
              onClick={() => setCatFilter(c)}
            >
              {isAm ? CAT_AM[c] || c : c} ({c === 'All' ? photos.length : photos.filter((p) => p.cat === c).length})
            </button>
          ))}
        </div>
      </div>

      {/* Photo Grid */}
      {loading ? (
        <div className="card simple-empty-box">{isAm ? 'ፎቶዎች በመጫን ላይ ናቸው…' : 'Loading gallery photos…'}</div>
      ) : visiblePhotos.length === 0 ? (
        <div className="card simple-empty-box">
          <p style={{ marginBottom: 12 }}>
            {isAm ? 'በዚህ ምድብ ውስጥ እስካሁን ፎቶ የለም።' : 'No photos in this category yet.'}
          </p>
          <button type="button" className="btn g" onClick={openAddModal}>
            {isAm ? '+ ፎቶ ጫን' : '+ Upload Photo'}
          </button>
        </div>
      ) : (
        <div className="simple-gallery-grid">
          {visiblePhotos.map((photo) => {
            const realIdx = photos.indexOf(photo);
            const isHidden = photo.st === 'Draft';
            return (
              <div key={photo.id} className="card simple-gallery-card">
                <div className="simple-gallery-thumb">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={resolveMediaUrl(photo.src)} alt={photo.alt || photo.t} />
                  <span className={`tag ${isHidden ? 'dr' : 'pub'}`} style={{ position: 'absolute', top: 10, left: 10 }}>
                    {isHidden ? (isAm ? 'ተደብቋል' : 'Hidden') : isAm ? 'በድረ-ገጹ ላይ' : 'Live'}
                  </span>
                </div>
                <div style={{ paddingTop: 12 }}>
                  <b style={{ display: 'block', fontSize: 15, color: 'var(--navy)' }}>{photo.t}</b>
                  <small style={{ color: 'var(--slate)' }}>{isAm ? CAT_AM[photo.cat] || photo.cat : photo.cat}</small>
                </div>
                <div className="simple-row-actions" style={{ marginTop: 12 }}>
                  <button type="button" className="btn o s" onClick={() => handleToggleVisibility(realIdx)}>
                    {isHidden ? (isAm ? 'አትም' : 'Publish') : isAm ? 'ደብቅ' : 'Hide'}
                  </button>
                  <button type="button" className="btn o s" onClick={() => openEditModal(realIdx)}>
                    {isAm ? 'አስተካክል' : 'Edit'}
                  </button>
                  <button type="button" className="btn r s" onClick={() => setDeleteIdx(realIdx)}>
                    {isAm ? 'ሰርዝ' : 'Delete'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload / Edit Modal */}
      {modalOpen && (
        <div className="modal on" role="dialog" aria-modal="true" onClick={() => !saving && setModalOpen(false)}>
          <div className="card" style={{ maxWidth: 480, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <h3>
              {editIndex !== null
                ? isAm
                  ? 'ፎቶ አስተካክል'
                  : 'Edit Photo'
                : isAm
                ? 'አዲስ ፎቶ ጫን'
                : 'Upload New Photo'}
            </h3>
            <p className="simple-card-sub">
              {isAm
                ? 'ከኮምፒውተርዎ ወይም ከስልክዎ ምስል ይምረጡ እና አጭር ርእስ ያስገቡ።'
                : 'Choose an image from your computer or phone and add a clear title.'}
            </p>

            {formErr && (
              <div className="simple-alert-err" role="alert">
                {formErr}
              </div>
            )}

            <form onSubmit={handleSavePhoto}>
              <label>{isAm ? 'የፎቶ ፋይል *' : 'Photo File *'}</label>
              <label className="drop" style={{ display: 'block', cursor: 'pointer', marginBottom: 8 }}>
                {photoSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolveMediaUrl(photoSrc)}
                    alt="Preview"
                    style={{ maxHeight: 140, borderRadius: 8, margin: '0 auto 8px', display: 'block' }}
                  />
                ) : null}
                <span>
                  {uploading
                    ? isAm
                      ? 'ፎቶው በመጫን ላይ ነው…'
                      : 'Uploading photo…'
                    : isAm
                    ? 'ፎቶ ለመምረጥ እዚህ ይጫኑ (JPG ወይም PNG)'
                    : 'Click to choose a photo (JPG or PNG)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => handleUploadImage(e.target.files?.[0] || null)}
                />
              </label>

              <label>{isAm ? 'የፎቶ ርእስ / መግለጫ *' : 'Photo Title / Caption *'}</label>
              <input
                required
                value={photoTitle}
                onChange={(e) => setPhotoTitle(e.target.value)}
                placeholder={isAm ? 'ምሳሌ፡ የመስቀል በዓል መዘምራን' : 'e.g. Meskel Celebration Choir'}
              />

              <label>{isAm ? 'ምድብ' : 'Category'}</label>
              <select value={photoCategory} onChange={(e) => setPhotoCategory(e.target.value)}>
                {DEFAULT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {isAm ? CAT_AM[c] || c : c}
                  </option>
                ))}
              </select>

              <label className="simple-check-row" style={{ marginTop: 14 }}>
                <input
                  type="checkbox"
                  checked={photoPublished}
                  onChange={(e) => setPhotoPublished(e.target.checked)}
                />
                <span>
                  <b>{isAm ? 'ወዲያውኑ በድረ-ገጹ ላይ አሳይ' : 'Show on website right away'}</b>
                  <small>
                    {isAm
                      ? 'እንደ ረቂቅ ለማቆየት ምልክቱን ያንሱ።'
                      : 'Uncheck to keep this photo saved privately as a draft.'}
                  </small>
                </span>
              </label>

              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 18 }}>
                <button type="button" className="btn o" onClick={() => setModalOpen(false)} disabled={saving}>
                  {isAm ? 'ተመለስ' : 'Cancel'}
                </button>
                <button type="submit" className="btn g" disabled={saving || uploading}>
                  {saving
                    ? isAm
                      ? 'በማስቀመጥ ላይ…'
                      : 'Saving…'
                    : editIndex !== null
                    ? isAm
                      ? 'ፎቶ አስቀምጥ'
                      : 'Save Photo'
                    : isAm
                    ? 'ወደ ማዕከለ ስዕል ጨምር'
                    : 'Add to Gallery'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteIdx !== null && photos[deleteIdx] && (
        <div className="modal on" role="dialog" aria-modal="true" onClick={() => !saving && setDeleteIdx(null)}>
          <div className="card" style={{ maxWidth: 440, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ color: 'var(--red)' }}>{isAm ? 'ፎቶው ይሰረዝ?' : 'Delete Photo?'}</h3>
            <p style={{ color: 'var(--slate)', marginTop: 8, fontSize: 14 }}>
              {isAm ? (
                <>
                  <b>«{photos[deleteIdx].t}»</b>ን ከሕዝብ ማዕከለ ስዕል ላይ ለማስወገድ እርግጠኛ ነዎት?
                </>
              ) : (
                <>
                  Are you sure you want to remove <b>“{photos[deleteIdx].t}”</b> from the public gallery?
                </>
              )}
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 18 }}>
              <button type="button" className="btn o" onClick={() => setDeleteIdx(null)} disabled={saving}>
                {isAm ? 'ተመለስ' : 'Cancel'}
              </button>
              <button type="button" className="btn r" onClick={handleDeletePhoto} disabled={saving}>
                {saving ? (isAm ? 'በመሰረዝ ላይ…' : 'Deleting…') : isAm ? 'አዎ፣ ሰርዝ' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function uploadedName(name: string): string {
  return name.length > 32 ? `${name.slice(0, 28)}…` : name;
}
