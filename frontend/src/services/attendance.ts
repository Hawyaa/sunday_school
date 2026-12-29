import { apiClient } from '@/lib/api';

export type AttendanceDivision = 'CHILDREN' | 'INTERMEDIATE' | 'YOUTH';

export interface RosterStudent {
  id: string;
  fullName: string;
  christianName: string;
  registrationNumber: string;
  division: string;
  assignedClass: string | null;
  phoneNumber?: string | null;
  photoUrl?: string | null;
}

export interface AttendanceRecordPayload {
  memberId: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  minutesLate?: number;
  remarks?: string;
}

export interface RecordSessionPayload {
  sessionType: 'SUNDAY_SERVICE' | 'SATURDAY_CLASS' | 'WEEKDAY_PRAYER' | 'SPECIAL_EVENT';
  date: string;
  academicYear: string;
  className: string;
  notes?: string;
  records: AttendanceRecordPayload[];
}

export interface AttendanceSessionSummary {
  id: string;
  date: string;
  sessionType: string;
  className: string;
  academicYear?: string;
  recordedBy: string;
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  attendanceRate: number;
  status?: string;
  notes?: string | null;
}

export interface AttendanceRecordItem {
  id: string;
  memberId: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  minutesLate?: number | null;
  remarks?: string | null;
  member: {
    id: string;
    registrationNumber: string;
    fullName: string;
    christianName?: string;
    division: string;
  };
}

export interface AttendanceAuditItem {
  id: string;
  memberId?: string | null;
  previousStatus: string;
  newStatus: string;
  reason: string;
  timestamp: string;
  changedBy?: { id: string; name: string; email?: string };
  member?: { fullName: string; registrationNumber: string } | null;
}

export interface AttendanceSessionDetail {
  id: string;
  date: string;
  sessionType: string;
  className: string;
  academicYear?: string;
  status?: string;
  notes?: string | null;
  recordedBy?: { id: string; name: string; email?: string; role?: string };
  records: AttendanceRecordItem[];
  auditLogs?: AttendanceAuditItem[];
}

export interface AttendanceStats {
  totalSessions: number;
  totalRecords: number;
  presentRecords: number;
  absentRecords: number;
  overallRate: number;
  classBreakdown: Array<{
    className: string;
    sessionsCount: number;
    totalRecords: number;
    presentRecords: number;
    rate: number;
  }>;
}

export async function fetchAttendanceRoster(params?: {
  className?: string;
  division?: string;
}): Promise<RosterStudent[]> {
  const query = new URLSearchParams();
  if (params?.className) query.set('className', params.className);
  if (params?.division) query.set('division', params.division);

  const qs = query.toString() ? `?${query.toString()}` : '';
  const res = await apiClient.get<{ success: boolean; data: RosterStudent[] }>(
    `/attendance/roster${qs}`
  );
  return res.data?.data ?? [];
}

export async function fetchAttendanceSessions(params?: {
  className?: string;
  sessionType?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}): Promise<{ sessions: AttendanceSessionSummary[]; total: number }> {
  const query = new URLSearchParams();
  if (params?.className) query.set('className', params.className);
  if (params?.sessionType) query.set('sessionType', params.sessionType);
  if (params?.startDate) query.set('startDate', params.startDate);
  if (params?.endDate) query.set('endDate', params.endDate);
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));

  const qs = query.toString() ? `?${query.toString()}` : '';
  const res = await apiClient.get<{
    success: boolean;
    data: AttendanceSessionSummary[];
    pagination?: { total: number };
  }>(`/attendance/sessions${qs}`);

  return {
    sessions: res.data?.data ?? [],
    total: res.data?.pagination?.total ?? res.data?.data?.length ?? 0,
  };
}

export async function fetchAttendanceSessionById(sessionId: string): Promise<AttendanceSessionDetail> {
  const res = await apiClient.get<{ success: boolean; data: AttendanceSessionDetail }>(
    `/attendance/sessions/${sessionId}`
  );
  return res.data.data;
}

export async function recordAttendanceSession(
  payload: RecordSessionPayload
): Promise<unknown> {
  const res = await apiClient.post('/attendance/sessions', payload);
  return res.data.data;
}

export async function correctAttendanceRecord(
  sessionId: string,
  data: {
    memberId: string;
    newStatus: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
    reason: string;
  }
): Promise<void> {
  await apiClient.post(`/attendance/sessions/${sessionId}/correct`, data);
}

export async function fetchAttendanceStats(): Promise<AttendanceStats | null> {
  const res = await apiClient.get<{ success: boolean; data: AttendanceStats }>(
    '/attendance/stats'
  );
  return res.data?.data ?? null;
}
