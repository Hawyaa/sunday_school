/**
 * src/lib/auth.ts
 * Tiny auth layer for the portal.
 * Talks to backend:
 *   POST /api/auth/login          -> admin / teacher login (email + password)
 *   POST /api/registration/login  -> student / member login (name | reg. number | phone + password)
 *   POST /api/auth/refresh        -> new access token
 *   POST /api/auth/logout         -> revoke refresh token
 */

export type Role = 'admin' | 'member' | 'teacher';

export interface Session {
  role: Role;
  accessToken: string;
  refreshToken?: string;
  user: {
    name: string;
    email?: string;
    backendRole?: string;
    registrationNumber?: string;
    division?: string;
    status?: 'PENDING' | 'APPROVED' | 'REJECTED';
    canTakeAttendance?: boolean;
    assignedClasses?: string[];
  };
}

/**
 * Determine the exact destination URL based on user role and attendance permissions:
 * - Super Admin -> /admin
 * - Admin -> /admin
 * - Authorized Attendance Taker (Teacher / Staff with attendance permission) -> /attendance
 * - Student / Member -> /portal
 */
export function getLoginRedirectUrl(session: Session | null): string {
  if (!session) return '/login';
  const role = session.user.backendRole;

  // Super Admin & standard Admin go to the Admin Studio
  if (role === 'SUPER_ADMIN' || role === 'ADMIN') {
    return '/admin';
  }

  // Teacher or user with attendance permission goes directly to attendance taking
  if (session.role === 'teacher' || role === 'TEACHER' || session.user.canTakeAttendance) {
    return '/attendance';
  }

  // Registered Sunday School students / members go to student portal
  return '/portal';
}

const KEY = 'abune_session';
const RAW_API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000/api';
// Normalize so API base does not double the /api prefix if path already has /api
export const API = RAW_API.replace(/\/api\/?$/, '');

/* ── session storage (per-tab isolated browser storage) ─────────────────── */

const SESSION_EVENT = 'abune_session_changed';

function purgeLegacyLocalAuth() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem('abune_access_token');
    localStorage.removeItem('abune_admin_user');
  } catch {
    // ignore
  }
}

export function getSession(): Session | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function getAuthToken(): string {
  return getSession()?.accessToken || '';
}

export function saveSession(s: Session) {
  if (typeof window === 'undefined') return;
  purgeLegacyLocalAuth();
  sessionStorage.setItem(KEY, JSON.stringify(s));
  if (s.accessToken) {
    sessionStorage.setItem('abune_access_token', s.accessToken);
  }
  if (s.user) {
    sessionStorage.setItem('abune_admin_user', JSON.stringify(s.user));
  }
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function clearSession() {
  if (typeof window === 'undefined') return;
  purgeLegacyLocalAuth();
  sessionStorage.removeItem(KEY);
  sessionStorage.removeItem('abune_access_token');
  sessionStorage.removeItem('abune_admin_user');
  window.dispatchEvent(new Event(SESSION_EVENT));
}

let pendingRefresh: Promise<Session | null> | null = null;

/** Refresh expired admin access token using single-flight deduplication */
export async function refreshSession(): Promise<Session | null> {
  if (typeof window === 'undefined') return null;
  if (pendingRefresh) return pendingRefresh;

  const current = getSession();
  if (!current?.refreshToken || current.role === 'member') {
    return null;
  }

  pendingRefresh = (async () => {
    try {
      const res = await fetch(`${API}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      });
      if (!res.ok) return null;
      const json = await res.json().catch(() => ({}));
      const d = json?.data ?? json;
      if (!d?.accessToken) return null;
      const updated: Session = {
        ...current,
        accessToken: d.accessToken,
        refreshToken: d.refreshToken || current.refreshToken,
      };
      saveSession(updated);
      return updated;
    } catch {
      return null;
    } finally {
      pendingRefresh = null;
    }
  })();

  return pendingRefresh;
}

/* ── helpers ────────────────────────────────────────────────────────────── */

async function post(path: string, body: unknown) {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the server. Please check your connection and try again.');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.errors?.[0]?.message || json?.message || 'Login failed. Please try again.');
  }
  return json;
}

/* ── logins ─────────────────────────────────────────────────────────────── */

export async function loginAdmin(email: string, password: string): Promise<Session> {
  const json = await post('/api/auth/login', { email, password });
  const d = json.data ?? {};
  const admin = d.admin ?? {};
  const isAttendanceTaker = (admin.role === 'EDITOR' || admin.role === 'TEACHER') && admin.canTakeAttendance;
  const session: Session = {
    role: isAttendanceTaker ? 'teacher' : 'admin',
    accessToken: d.accessToken,
    refreshToken: d.refreshToken,
    user: {
      name: admin.name ?? email,
      email: admin.email ?? email,
      backendRole: admin.role,
      canTakeAttendance: admin.canTakeAttendance,
      assignedClasses: admin.assignedClasses,
    },
  };
  saveSession(session);
  return session;
}

export async function loginMember(name: string, password: string): Promise<Session> {
  const json = await post('/api/registration/login', { name, password });
  const d = json.data ?? json;
  const m = d.member ?? {};

  // Frontend status guard — backend also enforces this, but check here too
  // so we can show a helpful message even if the backend response slips through.
  const memberStatus: string | undefined = m.status;
  if (memberStatus && memberStatus !== 'APPROVED') {
    if (memberStatus === 'PENDING') {
      throw new Error(
        'Your registration is awaiting administrative approval. Please check back later.'
      );
    }
    throw new Error(
      'Your registration was not approved. Please contact the administration.'
    );
  }

  const session: Session = {
    role: 'member',
    accessToken: d.accessToken ?? d.token ?? '',
    refreshToken: d.refreshToken,
    user: {
      name: m.fullName ?? name,
      registrationNumber: m.registrationNumber,
      division: m.division,
      status: m.status,
    },
  };
  saveSession(session);
  return session;
}

export async function logout(): Promise<void> {
  const session = getSession();
  if (session?.refreshToken) {
    await post('/api/auth/logout', { refreshToken: session.refreshToken }).catch(() => {});
  }
  clearSession();
}
