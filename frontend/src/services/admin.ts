import { apiClient } from '@/lib/api';

export interface DashboardActivityItem {
  id: string;
  type: 'announcement' | 'event' | 'report' | 'member' | 'message';
  action: string;
  title: string;
  timestamp: string;
}

export interface DashboardStats {
  announcementsCount: number;
  eventsCount: number;
  reportsCount: number;
  mezmurCount: number;
  teachingsCount: number;
  schedulesCount: number;
  teachersCount?: number;
  activeAdminsCount?: number;
  galleryPhotosCount?: number;
  unreadMessagesCount?: number;
  recentActivities?: DashboardActivityItem[];
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  canTakeAttendance?: boolean;
  assignedClasses?: string | null;
  lastLoginAt?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface MemberStats {
  total: number;
  approved: number;
  pending: number;
  rejected: number;
  divisions: {
    children: number;
    intermediate: number;
    youth: number;
  };
  types: {
    shortTerm: number;
    longTerm: number;
  };
  genders: {
    male: number;
    female: number;
  };
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const res = await apiClient.get('/admin/dashboard/stats');
  return res.data?.data || {
    announcementsCount: 0,
    eventsCount: 0,
    reportsCount: 0,
    mezmurCount: 0,
    teachingsCount: 0,
    schedulesCount: 0,
    teachersCount: 0,
    activeAdminsCount: 0,
    galleryPhotosCount: 0,
    unreadMessagesCount: 0,
    recentActivities: [],
  };
}

export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<string> {
  const res = await apiClient.post('/admin/change-password', {
    currentPassword,
    newPassword,
  });
  return res.data?.message || 'Password updated successfully';
}

export async function fetchAdminUsers(): Promise<{ users: AdminUserRecord[]; total: number }> {
  const res = await apiClient.get('/admin/users', {
    params: { limit: 100 },
  });
  return {
    users: res.data?.data || [],
    total: res.data?.meta?.total || (res.data?.data || []).length,
  };
}

export async function createAdminUser(data: {
  name: string;
  email: string;
  password?: string;
  role?: string;
}): Promise<AdminUserRecord> {
  const payload = {
    name: data.name,
    email: data.email,
    password: data.password || 'TemporaryPass123!',
    role: data.role || 'ADMIN',
  };
  const res = await apiClient.post('/admin/users', payload);
  return res.data?.data;
}

export async function updateAdminUser(
  id: string,
  data: { name?: string; role?: string; isActive?: boolean }
): Promise<AdminUserRecord> {
  const res = await apiClient.put(`/admin/users/${id}`, data);
  return res.data?.data;
}

export async function deleteAdminUser(id: string): Promise<void> {
  await apiClient.delete(`/admin/users/${id}`);
}

export async function fetchMembersStats(): Promise<MemberStats> {
  const res = await apiClient.get('/admin/members/stats');
  const d = res.data?.data;
  return {
    total: d?.total ?? 0,
    approved: d?.byStatus?.approved ?? 0,
    pending: d?.byStatus?.pending ?? 0,
    rejected: d?.byStatus?.rejected ?? 0,
    divisions: {
      children: d?.byDivision?.children ?? 0,
      intermediate: d?.byDivision?.intermediate ?? 0,
      youth: d?.byDivision?.youth ?? 0,
    },
    types: {
      shortTerm: d?.byType?.shortTerm ?? 0,
      longTerm: d?.byType?.longTerm ?? 0,
    },
    genders: {
      male: d?.byGender?.male ?? 0,
      female: d?.byGender?.female ?? 0,
    },
  };
}
