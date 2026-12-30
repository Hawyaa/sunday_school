'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import {
  listAdminContent,
  createAdminContent,
  updateAdminContent,
  deleteAdminContent,
  togglePublishAnnouncementApi,
  togglePinAnnouncementApi,
  type ContentKind,
  type AdminContentRecord,
} from '@/services/adminContent';
import { uploadCmsFile, resolveMediaUrl } from '@/lib/cmsStore';
import { broadcastStoreUpdate } from '@/lib/contentStore';

interface ContentMetaConfig {
  title: string;
  titleAm: string;
  singular: string;
  singularAm: string;
  subtitle: string;
  subtitleAm: string;
  addLabel: string;
  addLabelAm: string;
  pageHref: string;
  categories: string[];
}

const META: Record<ContentKind, ContentMetaConfig> = {
  announcements: {
    title: 'Announcements',
    titleAm: 'ማስታወቂያዎች',
    singular: 'Announcement',
    singularAm: 'ማስታወቂያ',
    subtitle: 'Create, edit, publish, or hide church news and notices shown to visitors.',
    subtitleAm: 'ለጎብኚዎች የሚታዩ የቤተክርስቲያን ዜናዎችንና ማስታወቂያዎችን ይፍጠሩ፣ ያስተካክሉ፣ ያትሙ ወይም ይደብቁ።',
    addLabel: '+ Add Announcement',
    addLabelAm: '+ ማስታወቂያ ጨምር',
    pageHref: '/admin/pages/announcements',
    categories: ['Church', 'Culture', 'Education', 'Community', 'Topics', 'Conference'],
  },
  events: {
    title: 'Events',
    titleAm: 'መርሐ ግብሮች',
    singular: 'Event',
    singularAm: 'መርሐ ግብር',
    subtitle: 'Manage upcoming church feasts, youth gatherings, and Sunday school events.',
    subtitleAm: 'መጪ የቤተክርስቲያን በዓላትን፣ የወጣቶች ጉባኤያትንና የሰንበት ትምህርት ቤት መርሐ ግብሮችን ያስተዳድሩ።',
    addLabel: '+ Add Event',
    addLabelAm: '+ መርሐ ግብር ጨምር',
    pageHref: '/admin/pages/events',
    categories: ['Church Programs', 'Feast Celebration', 'Teaching', 'Community Service', 'Church Building'],
  },
  reports: {
    title: 'Reports',
    titleAm: 'ሪፖርቶች',
    singular: 'Report',
    singularAm: 'ሪፖርት',
    subtitle: 'Upload and manage official parish and annual reports.',
    subtitleAm: 'ይፋዊ የቤተክርስቲያንና ዓመታዊ ሪፖርቶችን ይጫኑና ያስተዳድሩ።',
    addLabel: '+ Add Report',
    addLabelAm: '+ ሪፖርት ጨምር',
    pageHref: '/admin/pages/reports',
    categories: ['Annual Report', 'Financial', 'Administrative', 'Academic', 'Community'],
  },
  teachings: {
    title: 'Teachings',
    titleAm: 'ትምህርቶች',
    singular: 'Teaching',
    singularAm: 'ትምህርት',
    subtitle: 'Publish Orthodox teachings, sermons, study guides, and lesson materials.',
    subtitleAm: 'የኦርቶዶክስ ትምህርቶችን፣ ስብከቶችን፣ የጥናት መመሪያዎችንና የትምህርት መጻሕፍትን ያትሙ።',
    addLabel: '+ Add Teaching',
    addLabelAm: '+ ትምህርት ጨምር',
    pageHref: '/admin/pages/teachings',
    categories: ['Dogma', 'Patristics', 'Bible Study', 'Youth', 'Liturgy'],
  },
  mezmur: {
    title: 'Mezmur (Hymns)',
    titleAm: 'መዝሙራት',
    singular: 'Mezmur',
    singularAm: 'መዝሙር',
    subtitle: 'Manage sacred hymns, lyrics, choir credits, and audio recordings.',
    subtitleAm: 'ቅዱሳት መዝሙራትን፣ ግጥሞችን፣ የመዘምራን መረጃና የድምፅ ፋይሎችን ያስተዳድሩ።',
    addLabel: '+ Add Mezmur',
    addLabelAm: '+ መዝሙር ጨምር',
    pageHref: '/admin/pages/mezmur',
    categories: ['Feast Days', 'Gubae', 'Saint Mary', 'St. Tekle Haymanot', 'General'],
  },
};

const CATEGORY_AM: Record<string, string> = {
  Church: 'ቤተ ክርስቲያን',
  Culture: 'ባህልና ትውፊት',
  Education: 'ትምህርት',
  Community: 'ማኅበረሰብ',
  Topics: 'ርዕሰ ጉዳዮች',
  Conference: 'ጉባኤ',
  'Church Programs': 'የቤተ ክርስቲያን መርሐ ግብሮች',
  'Feast Celebration': 'የበዓል አከባበር',
  Teaching: 'ትምህርት',
  'Community Service': 'የማኅበረሰብ አገልግሎት',
  'Church Building': 'የቤተ ክርስቲያን ግንባታ',
  'Annual Report': 'ዓመታዊ ሪፖርት',
  Financial: 'የፋይናንስ',
  Administrative: 'አስተዳደራዊ',
  Academic: 'ትምህርታዊ',
  Dogma: 'ዶግማ',
  Patristics: 'የአበው ትምህርት',
  'Bible Study': 'የመጽሐፍ ቅዱስ ጥናት',
  Youth: 'ወጣቶች',
  Liturgy: 'ቅዳሴና ሥርዓት',
  'Feast Days': 'የበዓላት ቀናት',
  Gubae: 'ጉባኤ',
  'Saint Mary': 'ቅድስት ድንግል ማርያም',
  'St. Tekle Haymanot': 'ቅዱስ ተክለ ሃይማኖት',
  General: 'አጠቃላይ',
  Mezmur: 'መዝሙር',
};

interface FormValues {
  title: string;
  category: string;
  summary: string;
  body: string;
  location: string;
  author: string;
  originalTitle: string;
  artistChoir: string;
  date: string;
  mediaUrl: string;
  isPinned: boolean;
  isPublished: boolean;
}

const EMPTY_FORM = (kind: ContentKind): FormValues => ({
  title: '',
  category: META[kind].categories[0],
  summary: '',
  body: '',
  location: 'Debre Dioskoros Church',
  author: '',
  originalTitle: '',
  artistChoir: 'Abune Diskoros Choir',
  date: new Date().toISOString().slice(0, 10),
  mediaUrl: '',
  isPinned: false,
  isPublished: true,
});

interface SimpleContentManagerProps {
  kind: ContentKind;
  openCreateSignal?: number;
  onDataChanged?: () => void;
  onNotify?: (message: string, isError?: boolean) => void;
}

export function SimpleContentManager({
  kind,
  openCreateSignal = 0,
  onDataChanged,
  onNotify,
}: SimpleContentManagerProps) {
  const { locale } = useAppStore();
  const isAm = locale === 'am';
  const cfg = META[kind];
  const singularLabel = isAm ? cfg.singularAm : cfg.singular;
  const titleLabel = isAm ? cfg.titleAm : cfg.title;

  const [items, setItems] = useState<AdminContentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminContentRecord | null>(null);
  const [form, setForm] = useState<FormValues>(() => EMPTY_FORM(kind));
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminContentRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadItems = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listAdminContent(kind);
      setItems(list);
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : isAm ? 'መረጃውን መጫን አልተቻለም' : `Could not load ${kind}`,
        true
      );
    } finally {
      setLoading(false);
    }
  }, [kind, onNotify, isAm]);

  useEffect(() => {
    loadItems();
    setSearch('');
    setStatusFilter('all');
    setFormOpen(false);
  }, [loadItems]);

  const openNewForm = useCallback(() => {
    setEditingItem(null);
    setForm(EMPTY_FORM(kind));
    setFormError('');
    setFormOpen(true);
  }, [kind]);

  useEffect(() => {
    if (openCreateSignal > 0) {
      openNewForm();
    }
  }, [openCreateSignal, openNewForm]);

  const openEditForm = (item: AdminContentRecord) => {
    setEditingItem(item);
    setFormError('');
    const rawDate = item.startDate || item.reportDate || item.publishedAt || item.createdAt || '';
    setForm({
      title: item.title || '',
      category: item.category || cfg.categories[0],
      summary: item.summary || '',
      body: item.content || item.description || item.lyrics || '',
      location: item.location || 'Debre Dioskoros Church',
      author: item.author || '',
      originalTitle: item.originalTitle || '',
      artistChoir: item.artistChoir || 'Abune Diskoros Choir',
      date: rawDate ? String(rawDate).slice(0, 10) : new Date().toISOString().slice(0, 10),
      mediaUrl: item.imageUrl || item.fileUrl || item.mediaUrl || item.audioUrl || '',
      isPinned: Boolean(item.isPinned),
      isPublished: Boolean(item.isPublished),
    });
    setFormOpen(true);
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter === 'published' && !item.isPublished) return false;
      if (statusFilter === 'draft' && item.isPublished) return false;
      if (!q) return true;
      return [
        item.title,
        item.category,
        item.summary,
        item.location,
        item.author,
        item.artistChoir,
        item.originalTitle,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [items, search, statusFilter]);

  const handleFileUpload = async (file: File | null) => {
    if (!file) return;
    setUploadingFile(true);
    setFormError('');
    try {
      const uploaded = await uploadCmsFile(file);
      setForm((prev) => ({ ...prev, mediaUrl: uploaded.url }));
      onNotify?.(
        isAm ? `ፋይል "${uploaded.originalName}" በተሳካ ሁኔታ ተጭኗል።` : `Uploaded "${uploaded.originalName}" successfully.`
      );
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : isAm ? 'ፋይሉን መጫን አልተቻለም። እባክዎ እንደገና ይሞክሩ።' : 'File upload failed. Please try again.'
      );
    } finally {
      setUploadingFile(false);
    }
  };

  const validateAndBuildPayload = (): Record<string, unknown> | null => {
    const title = form.title.trim();
    const body = form.body.trim() || form.summary.trim();

    if (title.length < 3) {
      setFormError(
        isAm ? 'እባክዎ ርእስ ያስገቡ (ቢያንስ 3 ፊደላት)።' : `Please enter a ${cfg.singular.toLowerCase()} title (at least 3 characters).`
      );
      return null;
    }

    if (kind === 'announcements') {
      if (body.length < 5) {
        setFormError(isAm ? 'እባክዎ የማስታወቂያውን መልእክት ይጻፉ (ቢያንስ 5 ፊደላት)።' : 'Please write a short announcement message (at least 5 characters).');
        return null;
      }
      return {
        title,
        summary: form.summary.trim() || body.slice(0, 140),
        content: body,
        category: form.category || 'Church',
        imageUrl: form.mediaUrl.trim() || null,
        isPinned: form.isPinned,
        isPublished: form.isPublished,
      };
    }

    if (kind === 'events') {
      if (body.length < 5) {
        setFormError(isAm ? 'እባክዎ የመርሐ ግብሩን ዝርዝር ይጻፉ (ቢያንስ 5 ፊደላት)።' : 'Please add an event description (at least 5 characters).');
        return null;
      }
      if (form.location.trim().length < 2) {
        setFormError(isAm ? 'እባክዎ መርሐ ግብሩ የሚካሄድበትን ቦታ ያስገቡ።' : 'Please enter where the event takes place.');
        return null;
      }
      const isoDate = form.date ? new Date(`${form.date}T09:00:00.000Z`).toISOString() : new Date().toISOString();
      return {
        title,
        description: body,
        location: form.location.trim(),
        startDate: isoDate,
        category: form.category || 'Church Programs',
        imageUrl: form.mediaUrl.trim() || null,
        isPublished: form.isPublished,
      };
    }

    if (kind === 'reports') {
      if (body.length < 5) {
        setFormError(isAm ? 'እባክዎ የሪፖርቱን አጭር ማብራሪያ ያስገቡ (ቢያንስ 5 ፊደላት)።' : 'Please include a brief summary of what this report covers (at least 5 characters).');
        return null;
      }
      const isoDate = form.date ? new Date(`${form.date}T00:00:00.000Z`).toISOString() : new Date().toISOString();
      return {
        title,
        summary: form.summary.trim() || body.slice(0, 140),
        content: body,
        category: form.category || 'Administrative',
        fileUrl: form.mediaUrl.trim() || null,
        reportDate: isoDate,
        isPublished: form.isPublished,
      };
    }

    if (kind === 'teachings') {
      if (body.length < 10) {
        setFormError(isAm ? 'እባክዎ የትምህርቱን ማብራሪያ ይጻፉ (ቢያንስ 10 ፊደላት)።' : 'Please enter teaching notes or description (at least 10 characters).');
        return null;
      }
      return {
        title,
        content: body,
        author: form.author.trim() || 'Abune Diskoros Clergy',
        category: form.category || 'Dogma',
        mediaUrl: form.mediaUrl.trim() || null,
        isPublished: form.isPublished,
      };
    }

    if (body.length < 5) {
      setFormError(isAm ? 'እባክዎ የመዝሙሩን ግጥም ያስገቡ (ቢያንስ 5 ፊደላት)።' : 'Please enter the hymn lyrics (at least 5 characters).');
      return null;
    }
    return {
      title,
      originalTitle: form.originalTitle.trim() || title,
      lyrics: body,
      category: form.category || 'Mezmur',
      artistChoir: form.artistChoir.trim() || 'Abune Diskoros Choir',
      audioUrl: form.mediaUrl.trim() || null,
      isPublished: form.isPublished,
    };
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const payload = validateAndBuildPayload();
    if (!payload) return;

    setSaving(true);
    try {
      if (editingItem) {
        const updated = await updateAdminContent(kind, editingItem.id, payload);
        setItems((prev) => prev.map((it) => (it.id === editingItem.id ? updated : it)));
        onNotify?.(isAm ? `${singularLabel} በተሳካ ሁኔታ ተሻሽሏል።` : `${cfg.singular} updated successfully.`);
      } else {
        const created = await createAdminContent(kind, payload);
        setItems((prev) => [created, ...prev]);
        onNotify?.(
          form.isPublished
            ? isAm
              ? `${singularLabel} ተፈጥሮ በድረ-ገጹ ላይ ታትሟል!`
              : `${cfg.singular} created and published to the website!`
            : isAm
            ? `${singularLabel} እንደ ረቂቅ ተቀምጧል።`
            : `${cfg.singular} saved as a draft.`
        );
      }
      broadcastStoreUpdate(kind);
      onDataChanged?.();
      setFormOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : isAm ? `${singularLabel} ማስቀመጥ አልተቻለም።` : `Could not save ${cfg.singular.toLowerCase()}.`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (item: AdminContentRecord) => {
    const nextPub = !item.isPublished;
    try {
      const updated =
        kind === 'announcements'
          ? await togglePublishAnnouncementApi(item.id, nextPub)
          : await updateAdminContent(kind, item.id, { isPublished: nextPub });
      setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, ...updated, isPublished: nextPub } : it)));
      broadcastStoreUpdate(kind);
      onDataChanged?.();
      onNotify?.(
        nextPub
          ? isAm
            ? `«${item.title}» አሁን በድረ-ገጹ ላይ ይታያል።`
            : `"${item.title}" is now visible on the website.`
          : isAm
          ? `«${item.title}» ከድረ-ገጹ ላይ ተደብቋል።`
          : `"${item.title}" has been unpublished and hidden from visitors.`
      );
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : isAm ? 'ሁኔታውን መቀየር አልተቻለም።' : 'Could not change status.', true);
    }
  };

  const handleTogglePin = async (item: AdminContentRecord) => {
    if (kind !== 'announcements') return;
    try {
      const updated = await togglePinAnnouncementApi(item.id);
      setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, isPinned: updated.isPinned } : it)));
      onNotify?.(
        updated.isPinned
          ? isAm
            ? `«${item.title}» ከላይ ተሰክቷል።`
            : `"${item.title}" pinned to the top.`
          : isAm
          ? `«${item.title}» መሰካቱ ተነስቷል።`
          : `"${item.title}" unpinned.`
      );
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : isAm ? 'ሁኔታውን መቀየር አልተቻለም።' : 'Could not update pin status.', true);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminContent(kind, deleteTarget.id);
      setItems((prev) => prev.filter((it) => it.id !== deleteTarget.id));
      broadcastStoreUpdate(kind);
      onDataChanged?.();
      onNotify?.(isAm ? `«${deleteTarget.title}» ተሰርዟል።` : `"${deleteTarget.title}" was deleted.`);
      setDeleteTarget(null);
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : isAm ? 'መሰረዝ አልተቻለም።' : 'Could not delete item.', true);
    } finally {
      setDeleting(false);
    }
  };

  const publishedCount = items.filter((i) => i.isPublished).length;
  const draftCount = items.length - publishedCount;

  return (
    <div className={isAm ? 'am' : ''}>
      <div className="top-heading">
        <div>
          <h1>{titleLabel}</h1>
          <p>{isAm ? cfg.subtitleAm : cfg.subtitle}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link href={cfg.pageHref} className="btn o" style={{ textDecoration: 'none' }}>
            {isAm ? 'የገጽ ራስጌን አስተካክል' : 'Edit Page Header'}
          </Link>
          <button type="button" className="btn g" onClick={openNewForm}>
            {isAm ? cfg.addLabelAm : cfg.addLabel}
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="card" style={{ marginBottom: 14, padding: '12px 16px' }}>
        <div className="simple-filter-bar">
          <div className="chips" style={{ marginBottom: 0 }}>
            <button
              type="button"
              className={`chip ${statusFilter === 'all' ? 'on' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              {isAm ? `ሁሉም (${items.length})` : `All (${items.length})`}
            </button>
            <button
              type="button"
              className={`chip ${statusFilter === 'published' ? 'on' : ''}`}
              onClick={() => setStatusFilter('published')}
            >
              {isAm ? `የታተሙ (${publishedCount})` : `Published (${publishedCount})`}
            </button>
            <button
              type="button"
              className={`chip ${statusFilter === 'draft' ? 'on' : ''}`}
              onClick={() => setStatusFilter('draft')}
            >
              {isAm ? `የተደበቁ / ረቂቅ (${draftCount})` : `Hidden / Drafts (${draftCount})`}
            </button>
          </div>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAm ? `${titleLabel} ውስጥ ፈልግ…` : `Search ${cfg.title.toLowerCase()}…`}
            style={{ maxWidth: 280 }}
            aria-label={isAm ? `${titleLabel} ውስጥ ፈልግ` : `Search ${cfg.title}`}
          />
        </div>
      </div>

      {/* Items List */}
      <div className="card wrap" style={{ padding: '6px 14px' }}>
        {loading ? (
          <div className="simple-empty-box">
            {isAm ? `${titleLabel} በመጫን ላይ ናቸው…` : `Loading ${cfg.title.toLowerCase()}…`}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="simple-empty-box">
            <p style={{ marginBottom: 12 }}>
              {search || statusFilter !== 'all'
                ? isAm
                  ? 'ከፍለጋዎ ጋር የሚመሳሰል ውጤት አልተገኘም።'
                  : `No ${cfg.title.toLowerCase()} match your search.`
                : isAm
                ? `እስካሁን የተጨመረ ${singularLabel} የለም።`
                : `No ${cfg.title.toLowerCase()} added yet.`}
            </p>
            <button type="button" className="btn g" onClick={openNewForm}>
              {isAm ? cfg.addLabelAm : cfg.addLabel}
            </button>
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>{isAm ? 'ርእስ እና ዝርዝር' : 'Title & Details'}</th>
                <th>{isAm ? 'ምድብ' : 'Category'}</th>
                <th>{isAm ? 'ሁኔታ' : 'Status'}</th>
                <th style={{ textAlign: 'right' }}>{isAm ? 'እርምጃዎች' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => {
                const rawDate = item.startDate || item.reportDate || item.publishedAt || item.createdAt;
                const dateLabel = rawDate
                  ? new Date(rawDate).toLocaleDateString(isAm ? 'am-ET' : undefined, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : '';
                return (
                  <tr key={item.id} className="hv">
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {(kind === 'announcements' || kind === 'events') && item.imageUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={resolveMediaUrl(item.imageUrl)}
                            alt=""
                            style={{
                              width: 44,
                              height: 36,
                              borderRadius: 6,
                              objectFit: 'cover',
                              border: '1px solid var(--line)',
                              flexShrink: 0,
                            }}
                          />
                        )}
                        <div>
                          <b>{item.title}</b>
                          {item.isPinned && (
                            <span className="tag bl" style={{ marginLeft: 6 }}>
                              {isAm ? 'የተሰካ' : 'Pinned'}
                            </span>
                          )}
                          <small style={{ display: 'block', color: 'var(--slate)' }}>
                            {dateLabel}
                            {item.location ? ` · ${item.location}` : ''}
                            {item.author ? ` · ${item.author}` : ''}
                            {item.artistChoir ? ` · ${item.artistChoir}` : ''}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="tag un">
                        {isAm ? CATEGORY_AM[item.category || ''] || item.category || 'አጠቃላይ' : item.category || 'General'}
                      </span>
                    </td>
                    <td>
                      <span className={`tag ${item.isPublished ? 'pub' : 'dr'}`}>
                        {item.isPublished
                          ? isAm
                            ? 'በድረ-ገጹ ላይ ይታያል'
                            : 'Live on website'
                          : isAm
                          ? 'ተደብቋል (ረቂቅ)'
                          : 'Hidden (Draft)'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="simple-row-actions">
                        <button type="button" className="btn o s" onClick={() => handleTogglePublish(item)}>
                          {item.isPublished
                            ? isAm
                              ? 'ደብቅ'
                              : 'Unpublish'
                            : isAm
                            ? 'አትም'
                            : 'Publish'}
                        </button>
                        {kind === 'announcements' && (
                          <button type="button" className="btn o s" onClick={() => handleTogglePin(item)}>
                            {item.isPinned ? (isAm ? 'ንቀል' : 'Unpin') : isAm ? 'ስካ' : 'Pin'}
                          </button>
                        )}
                        <button type="button" className="btn o s" onClick={() => openEditForm(item)}>
                          {isAm ? 'አስተካክል' : 'Edit'}
                        </button>
                        <button type="button" className="btn r s" onClick={() => setDeleteTarget(item)}>
                          {isAm ? 'ሰርዝ' : 'Delete'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Add / Edit Friendly Modal */}
      {formOpen && (
        <div
          className="modal on"
          role="dialog"
          aria-modal="true"
          aria-label={
            editingItem
              ? isAm
                ? `${singularLabel} አስተካክል`
                : `Edit ${cfg.singular}`
              : isAm
              ? `አዲስ ${singularLabel} ጨምር`
              : `Add ${cfg.singular}`
          }
          onClick={() => !saving && setFormOpen(false)}
        >
          <div
            className="card"
            style={{ maxWidth: 580, width: '100%', maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3>
              {editingItem
                ? isAm
                  ? `${singularLabel} አስተካክል`
                  : `Edit ${cfg.singular}`
                : isAm
                ? `አዲስ ${singularLabel} ጨምር`
                : `Add New ${cfg.singular}`}
            </h3>
            <p className="simple-card-sub">
              {isAm
                ? 'ከዚህ በታች ያሉትን መረጃዎች በቀላሉ ይሙሉ። በ * ምልክት የተደረጉት አስፈላጊ ናቸው።'
                : 'Fill in the details below in plain text. Required fields are marked with *.'}
            </p>

            {formError && (
              <div className="simple-alert-err" role="alert">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave}>
              <label>{isAm ? 'ርእስ *' : 'Title *'}</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder={isAm ? `የ${singularLabel} ርእስ ያስገቡ` : `Enter ${cfg.singular.toLowerCase()} title`}
              />

              {kind === 'mezmur' && (
                <>
                  <label>{isAm ? 'ተለዋጭ / የግዕዝ ርእስ (አማራጭ)' : 'Amharic Title (optional)'}</label>
                  <input
                    value={form.originalTitle}
                    onChange={(e) => setForm((p) => ({ ...p, originalTitle: e.target.value }))}
                    placeholder="ምሳሌ፡ እልል በሉ"
                  />
                </>
              )}

              <div className="grid g2" style={{ gap: 12 }}>
                <div>
                  <label>{isAm ? 'ምድብ' : 'Category'}</label>
                  <select value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}>
                    {cfg.categories.map((c) => (
                      <option key={c} value={c}>
                        {isAm ? CATEGORY_AM[c] || c : c}
                      </option>
                    ))}
                  </select>
                </div>

                {(kind === 'events' || kind === 'reports') && (
                  <div>
                    <label>
                      {kind === 'events'
                        ? isAm
                          ? 'የመርሐ ግብሩ ቀን *'
                          : 'Event Date *'
                        : isAm
                        ? 'የሪፖርቱ ቀን *'
                        : 'Report Date *'}
                    </label>
                    <input
                      type="date"
                      value={form.date}
                      onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                    />
                  </div>
                )}

                {kind === 'teachings' && (
                  <div>
                    <label>{isAm ? 'መምህር / አዘጋጅ' : 'Speaker / Teacher'}</label>
                    <input
                      value={form.author}
                      onChange={(e) => setForm((p) => ({ ...p, author: e.target.value }))}
                      placeholder={isAm ? 'ምሳሌ፡ አባ ሚካኤል' : 'e.g. Abba Mikael'}
                    />
                  </div>
                )}

                {kind === 'mezmur' && (
                  <div>
                    <label>{isAm ? 'ዘማሪ / መዘምራን' : 'Choir / Singer'}</label>
                    <input
                      value={form.artistChoir}
                      onChange={(e) => setForm((p) => ({ ...p, artistChoir: e.target.value }))}
                      placeholder={isAm ? 'ምሳሌ፡ የአቡነ ዲዮስቆሮስ መዘምራን' : 'e.g. Abune Diskoros Choir'}
                    />
                  </div>
                )}
              </div>

              {kind === 'events' && (
                <>
                  <label>{isAm ? 'ቦታ *' : 'Location *'}</label>
                  <input
                    required
                    value={form.location}
                    onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                    placeholder={isAm ? 'ምሳሌ፡ ዋናው ቤተ መቅደስ አዳራሽ' : 'e.g. Main Sanctuary Hall'}
                  />
                </>
              )}

              {(kind === 'announcements' || kind === 'reports') && (
                <>
                  <label>{isAm ? 'አጭር ማጠቃለያ (አማራጭ)' : 'Short Summary (optional)'}</label>
                  <input
                    value={form.summary}
                    onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
                    placeholder={isAm ? 'በዝርዝሩ ላይ የሚታይ አጭር ዓረፍተ ነገር' : 'One sentence preview shown on the list page'}
                  />
                </>
              )}

              <label>
                {kind === 'mezmur'
                  ? isAm
                    ? 'ሙሉ ግጥም *'
                    : 'Full Lyrics *'
                  : kind === 'events'
                  ? isAm
                    ? 'የመርሐ ግብሩ ዝርዝር *'
                    : 'Event Details *'
                  : isAm
                  ? 'ሙሉ መልእክት / ማብራሪያ *'
                  : 'Full Description / Message *'}
              </label>
              <textarea
                required
                rows={4}
                value={form.body}
                onChange={(e) => setForm((p) => ({ ...p, body: e.target.value }))}
                placeholder={
                  kind === 'mezmur'
                    ? isAm
                      ? 'የመዝሙሩን ግጥም እዚህ ያስገቡ…'
                      : 'Paste or type the hymn lyrics here…'
                    : isAm
                    ? 'ዝርዝር መረጃውን ለምእመናን በግልጽ ይጻፉ…'
                    : 'Write the details clearly for parish members…'
                }
              />

              <label>
                {kind === 'reports'
                  ? isAm
                    ? 'PDF ሰነድ ወይም ሊንክ (አማራጭ)'
                    : 'PDF Document or Link (optional)'
                  : kind === 'mezmur'
                  ? isAm
                    ? 'የድምፅ ፋይል ወይም ሊንክ (አማራጭ)'
                    : 'Audio Recording File or Link (optional)'
                  : kind === 'teachings'
                  ? isAm
                    ? 'ቪዲዮ / PDF / ድምፅ ሊንክ ወይም ፋይል (አማራጭ)'
                    : 'Video / PDF / Audio Link or Upload (optional)'
                  : isAm
                  ? 'የሽፋን ፎቶ (አማራጭ)'
                  : 'Cover Photo (optional)'}
              </label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  value={form.mediaUrl}
                  onChange={(e) => setForm((p) => ({ ...p, mediaUrl: e.target.value }))}
                  placeholder={isAm ? 'ሊንክ ይለጥፉ ወይም ከጎን ባለው ቁልፍ ፋይል ይጫኑ →' : 'Paste link or upload a file using the button →'}
                  style={{ flex: 1, minWidth: 180 }}
                />
                <label className="btn o" style={{ margin: 0, textTransform: 'none', letterSpacing: 0, cursor: 'pointer' }}>
                  {uploadingFile ? (isAm ? 'በመጫን ላይ…' : 'Uploading…') : isAm ? 'ፋይል ጫን' : 'Upload File'}
                  <input
                    type="file"
                    accept={
                      kind === 'reports'
                        ? '.pdf,application/pdf,image/*'
                        : kind === 'mezmur'
                        ? 'audio/*,.mp3,.wav,.m4a'
                        : kind === 'teachings'
                        ? '.pdf,video/*,audio/*,image/*'
                        : 'image/*'
                    }
                    style={{ display: 'none' }}
                    onChange={(e) => handleFileUpload(e.target.files?.[0] || null)}
                  />
                </label>
              </div>

              <div className="simple-form-switches">
                <label className="simple-check-row">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) => setForm((p) => ({ ...p, isPublished: e.target.checked }))}
                  />
                  <span>
                    <b>{isAm ? 'ወዲያውኑ አትም' : 'Publish right away'}</b>
                    <small>
                      {isAm
                        ? 'ይህ ከተመረጠ ጎብኚዎች በድረ-ገጹ ላይ ወዲያውኑ ማየት ይችላሉ።'
                        : 'When checked, visitors will see this on the public website immediately.'}
                    </small>
                  </span>
                </label>

                {kind === 'announcements' && (
                  <label className="simple-check-row">
                    <input
                      type="checkbox"
                      checked={form.isPinned}
                      onChange={(e) => setForm((p) => ({ ...p, isPinned: e.target.checked }))}
                    />
                    <span>
                      <b>{isAm ? 'ከላይ ስካ' : 'Pin to top'}</b>
                      <small>
                        {isAm ? 'ይህን ማስታወቂያ ከሌሎች በላይ ቅድሚያ ሰጥቶ ያሳያል።' : 'Highlight this announcement above regular updates.'}
                      </small>
                    </span>
                  </label>
                )}
              </div>

              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 18 }}>
                <button type="button" className="btn o" disabled={saving} onClick={() => setFormOpen(false)}>
                  {isAm ? 'ሰርዝ' : 'Cancel'}
                </button>
                <button type="submit" className="btn g" disabled={saving || uploadingFile}>
                  {saving
                    ? isAm
                      ? 'በማስቀመጥ ላይ…'
                      : 'Saving…'
                    : editingItem
                    ? isAm
                      ? 'ለውጦችን አስቀምጥ'
                      : 'Save Changes'
                    : isAm
                    ? `${singularLabel} አስቀምጥ`
                    : `Save ${cfg.singular}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div
          className="modal on"
          role="dialog"
          aria-modal="true"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div className="card" style={{ maxWidth: 440, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ color: 'var(--red)' }}>{isAm ? `${singularLabel} ይሰረዝ?` : `Delete ${cfg.singular}?`}</h3>
            <p style={{ color: 'var(--slate)', marginTop: 8, fontSize: 14, lineHeight: 1.55 }}>
              {isAm ? (
                <>
                  <b>«{deleteTarget.title}»</b>ን እስከመጨረሻው ለመሰረዝ እርግጠኛ ነዎት? ከድረ-ገጹ ላይ ይጠፋል።
                </>
              ) : (
                <>
                  Are you sure you want to permanently remove <b>“{deleteTarget.title}”</b>? Visitors will no longer see it on the website.
                </>
              )}
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 18 }}>
              <button type="button" className="btn o" disabled={deleting} onClick={() => setDeleteTarget(null)}>
                {isAm ? 'ተመለስ' : 'Cancel'}
              </button>
              <button type="button" className="btn r" disabled={deleting} onClick={handleConfirmDelete}>
                {deleting ? (isAm ? 'በመሰረዝ ላይ…' : 'Deleting…') : isAm ? 'አዎ፣ ሰርዝ' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
