import { apiClient } from '@/lib/api';

export interface MemberProfile {
  id: string;
  registrationNumber: string;
  registrationType?: string;
  fullName: string;
  christianName: string;
  gender: string;
  age: number;
  dateOfBirth?: string | null;
  division: string;
  groupType?: string | null;
  assignedClass?: string | null;
  preferredDepartment?: string | null;
  talentSkills?: string | null;
  schoolOrOccupation?: string | null;
  phoneNumber?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  emergencyRelationship?: string | null;
  parentName?: string | null;
  parentConsent?: boolean;
  confessionFather?: string | null;
  confessionChurch?: string | null;
  confessionAddress?: string | null;
  address?: string | null;
  kebele?: string | null;
  houseNumber?: string | null;
  status: string;
  photoUrl?: string | null;
  createdAt: string;
  stats?: {
    totalSessions: number;
    presentCount: number;
    lateCount: number;
    absentCount: number;
    excusedCount: number;
    attendanceRate: number;
  };
}

export interface StudentNotice {
  id: string;
  title: string;
  content: string;
  category: string;
  priority: string;
  targetDivision?: string | null;
  targetClass?: string | null;
  isRead?: boolean;
  createdAt: string;
  createdBy?: {
    id: string;
    name: string;
    role?: string;
  } | null;
}

export async function markMemberNoticeRead(noticeId: string): Promise<void> {
  try {
    await apiClient.patch(`/portal/notices/${noticeId}/read`);
  } catch {
    // ignore
  }
}

export async function markAllMemberNoticesRead(): Promise<void> {
  try {
    await apiClient.patch('/portal/notices/read-all');
  } catch {
    // ignore
  }
}

export interface MemberAttendanceItem {
  id: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  minutesLate?: number;
  remarks?: string;
  createdAt: string;
  session: {
    id: string;
    date: string;
    sessionType: string;
    className: string;
    academicYear: string;
  };
}

export async function fetchMemberProfile(): Promise<MemberProfile | null> {
  try {
    const res = await apiClient.get<{ success: boolean; data: MemberProfile }>('/members/me');
    return res.data?.data ?? null;
  } catch {
    return null;
  }
}

export async function updateMemberProfile(data: {
  phoneNumber?: string;
  address?: string;
  kebele?: string;
  houseNumber?: string;
  schoolOrOccupation?: string;
  confessionFather?: string;
  confessionChurch?: string;
  preferredDepartment?: string;
  talentSkills?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyRelationship?: string;
  newPassword?: string;
}): Promise<MemberProfile | null> {
  const res = await apiClient.put<{ success: boolean; data: MemberProfile }>('/members/me', data);
  return res.data?.data ?? null;
}

export async function fetchMemberNotices(): Promise<StudentNotice[]> {
  try {
    const res = await apiClient.get<{ success: boolean; data: StudentNotice[] }>('/portal/notices');
    return res.data?.data ?? [];
  } catch {
    return [];
  }
}

export async function fetchMemberAttendance(): Promise<MemberAttendanceItem[]> {
  try {
    const res = await apiClient.get<any>('/portal/attendance');
    const d = res.data?.data;
    if (Array.isArray(d)) return d;
    if (Array.isArray(d?.records)) return d.records;
    return [];
  } catch {
    return [];
  }
}
