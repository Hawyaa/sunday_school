'use client';

import { API, getSession, refreshSession } from '@/lib/auth';

export type ContentKind = 'announcements' | 'events' | 'reports' | 'teachings' | 'mezmur';

export interface AdminContentRecord {
  id: string;
  title: string;
  summary?: string | null;
  content?: string | null;
  description?: string | null;
  category?: string | null;
  imageUrl?: string | null;
  fileUrl?: string | null;
  mediaUrl?: string | null;
  audioUrl?: string | null;
  location?: string | null;
  author?: string | null;
  originalTitle?: string | null;
  artistChoir?: string | null;
  lyrics?: string | null;
  startDate?: string | null;
  reportDate?: string | null;
  publishedAt?: string | null;
  isPinned?: boolean;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AdminGalleryPhoto {
  id: string;
  albumId: string;
  title?: string | null;
  caption?: string | null;
  imageUrl: string;
  sortOrder: number;
  createdAt?: string;
}

export interface AdminGalleryAlbum {
  id: string;
  title: string;
  description?: string | null;
  coverImageUrl?: string | null;
  isPublished: boolean;
  createdAt?: string;
  photos?: AdminGalleryPhoto[];
  _count?: { photos: number };
}

async function authFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const session = getSession();
  const build = (token?: string): RequestInit => {
    const headers: Record<string, string> = {
      ...(init.headers as Record<string, string> | undefined),
    };
    if (init.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    if (token) headers.Authorization = `Bearer ${token}`;
    return { ...init, headers, cache: 'no-store' };
  };

  let res = await fetch(`${API}${path}`, build(session?.accessToken));
  if (res.status === 401) {
    const refreshed = await refreshSession();
    if (refreshed?.accessToken) {
      res = await fetch(`${API}${path}`, build(refreshed.accessToken));
    }
  }
  return res;
}

async function parseJsonOrThrow<T>(res: Response, fallbackMsg: string): Promise<T> {
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const firstDetail = Array.isArray(json?.errors) && json.errors[0]?.message
      ? ` (${json.errors[0].message})`
      : '';
    throw new Error((json?.message || fallbackMsg) + firstDetail);
  }
  return json?.data as T;
}

export async function listAdminContent(kind: ContentKind): Promise<AdminContentRecord[]> {
  const res = await authFetch(`/api/admin/${kind}?limit=50`);
  const data = await parseJsonOrThrow<AdminContentRecord[]>(res, `Could not load ${kind}`);
  return Array.isArray(data) ? data : [];
}

export async function createAdminContent(
  kind: ContentKind,
  payload: Record<string, unknown>
): Promise<AdminContentRecord> {
  const res = await authFetch(`/api/admin/${kind}`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<AdminContentRecord>(res, `Could not create item`);
}

export async function updateAdminContent(
  kind: ContentKind,
  id: string,
  payload: Record<string, unknown>
): Promise<AdminContentRecord> {
  const res = await authFetch(`/api/admin/${kind}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<AdminContentRecord>(res, `Could not update item`);
}

export async function togglePublishAnnouncementApi(
  id: string,
  isPublished: boolean
): Promise<AdminContentRecord> {
  const res = await authFetch(`/api/admin/announcements/${id}/publish`, {
    method: 'PATCH',
    body: JSON.stringify({ isPublished }),
  });
  return parseJsonOrThrow<AdminContentRecord>(res, 'Could not change publish status');
}

export async function togglePinAnnouncementApi(id: string): Promise<AdminContentRecord> {
  const res = await authFetch(`/api/admin/announcements/${id}/pin`, {
    method: 'PATCH',
  });
  return parseJsonOrThrow<AdminContentRecord>(res, 'Could not change pin status');
}

export async function deleteAdminContent(kind: ContentKind, id: string): Promise<void> {
  const res = await authFetch(`/api/admin/${kind}/${id}`, {
    method: 'DELETE',
  });
  await parseJsonOrThrow<unknown>(res, `Could not delete item`);
}

/* ── Gallery Albums & Photos API ─────────────────────────────────────────── */

export async function listAdminGalleryAlbums(): Promise<AdminGalleryAlbum[]> {
  const res = await authFetch('/api/admin/gallery/albums?limit=50');
  const data = await parseJsonOrThrow<AdminGalleryAlbum[]>(res, 'Could not load gallery albums');
  return Array.isArray(data) ? data : [];
}

export async function getPublicGalleryAlbumWithPhotos(albumId: string): Promise<AdminGalleryAlbum | null> {
  const res = await authFetch(`/api/gallery/albums/${albumId}`);
  if (!res.ok) return null;
  const json = await res.json().catch(() => ({}));
  return json?.data ?? null;
}

export async function createAdminGalleryAlbum(payload: {
  title: string;
  description?: string;
  coverImageUrl?: string;
  isPublished?: boolean;
}): Promise<AdminGalleryAlbum> {
  const res = await authFetch('/api/admin/gallery/albums', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<AdminGalleryAlbum>(res, 'Could not create gallery album');
}

export async function updateAdminGalleryAlbum(
  id: string,
  payload: Partial<{ title: string; description: string; coverImageUrl: string; isPublished: boolean }>
): Promise<AdminGalleryAlbum> {
  const res = await authFetch(`/api/admin/gallery/albums/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<AdminGalleryAlbum>(res, 'Could not update gallery album');
}

export async function addPhotoToAdminAlbum(
  albumId: string,
  payload: { title?: string; caption?: string; imageUrl: string; sortOrder?: number }
): Promise<AdminGalleryPhoto> {
  const res = await authFetch(`/api/admin/gallery/albums/${albumId}/photos`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<AdminGalleryPhoto>(res, 'Could not add photo');
}

export async function updateAdminGalleryPhoto(
  photoId: string,
  payload: { title?: string; caption?: string; imageUrl?: string; sortOrder?: number }
): Promise<AdminGalleryPhoto> {
  const res = await authFetch(`/api/admin/gallery/photos/${photoId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<AdminGalleryPhoto>(res, 'Could not update photo');
}

export async function deleteAdminGalleryPhoto(photoId: string): Promise<void> {
  const res = await authFetch(`/api/admin/gallery/photos/${photoId}`, {
    method: 'DELETE',
  });
  await parseJsonOrThrow<unknown>(res, 'Could not delete photo');
}

/* ── Attendance Summary API (for Overview / Attendance Tab) ──────────────── */

export interface AttendanceSummaryData {
  totalSessions: number;
  averageRate: number;
  recentSessions: Array<{
    id: string;
    date: string;
    sessionType: string;
    className: string;
    recordedBy?: string | { name: string };
    totalStudents?: number;
    _count?: { records: number };
    status?: string;
  }>;
}

export async function fetchAttendanceSummary(): Promise<AttendanceSummaryData | null> {
  try {
    const [statsRes, sessRes] = await Promise.all([
      authFetch('/api/attendance/stats'),
      authFetch('/api/attendance/sessions?limit=5'),
    ]);
    if (!statsRes.ok && !sessRes.ok) return null;
    const statsJson = statsRes.ok ? await statsRes.json().catch(() => ({})) : {};
    const sessJson = sessRes.ok ? await sessRes.json().catch(() => ({})) : {};
    const st = statsJson?.data || {};
    const sessions = Array.isArray(sessJson?.data) ? sessJson.data : [];
    return {
      totalSessions: st.totalSessions ?? sessions.length ?? 0,
      averageRate: st.overallRate ?? st.overallAttendanceRate ?? st.averageRate ?? 0,
      recentSessions: sessions,
    };
  } catch {
    return null;
  }
}
