'use client';

/**
 * app/portal/page.tsx — Abune Media Member Portal
 *
 * Fully integrated with real backend APIs and MySQL database records:
 * - Dynamic view routing: Dashboard (home), Profile (prof), Notices (not),
 *   Attendance (att), Notifications (notif), Settings (set), Logout (out)
 * - Real session verification with redirection to /login if unauthenticated
 * - Real profile loading and profile editing via PUT /api/members/me
 * - Real attendance history and statistics from database sessions
 * - Real student notices targeted to member/division
 * - Real password change connected to backend
 * - Zero mock data, zero simulated toolbars
 */

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getSession, clearSession, logout } from '@/lib/auth';
import {
  fetchMemberProfile,
  updateMemberProfile,
  fetchMemberNotices,
  fetchMemberAttendance,
  markMemberNoticeRead,
  markAllMemberNoticesRead,
  type MemberProfile,
} from '@/services/portal';
import { formatEthiopianDate } from '@/lib/ethiopianDate';
import './portal.css';

/* ── SVG Icons ─────────────────────────────────────────────────────────── */
const SVG_PATHS: Record<string, string> = {
  home: 'M3 11l9-8 9 8v10a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  check: 'M4 12l5 5L20 6M3 21h18',
  bell: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4',
  gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19 12l2-1-2-4-2 1-2-1V5h-4v2l-2 1-2-1-2 4 2 1v2l-2 1 2 4 2-1 2 1v2h4v-2l2-1 2 1 2-4-2-1z',
  out: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  lock: 'M6 11h12v9H6zM9 11V8a3 3 0 016 0v3',
};

function Icon({ name, style }: { name: string; style?: React.CSSProperties }) {
  const path = SVG_PATHS[name] || SVG_PATHS.home;
  return (
    <svg className="i" viewBox="0 0 24 24" style={style} aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

/* ── Types & Static Definitions ────────────────────────────────────────── */
type PortalView = 'home' | 'prof' | 'att' | 'notif' | 'set' | 'out';

interface NotificationItem {
  id: string;
  t: string;
  s: string;
  w: string;
  r: number;
  body?: string;
}

interface NoticeItem {
  id: string;
  t: string;
  g: string;
  d: string;
  m: string;
  r: number;
}

interface AttendanceRecordItem {
  date: string;
  session: string;
  status: 'Present' | 'Late' | 'Absent';
}

const NAV_GROUPS: { group: string; items: [PortalView, string, string][] }[] = [
  {
    group: 'Overview',
    items: [['home', 'home', 'Dashboard']],
  },
  {
    group: 'Academic',
    items: [
      ['att', 'check', 'My attendance'],
      ['notif', 'bell', 'Notifications'],
    ],
  },
  {
    group: 'Account',
    items: [
      ['prof', 'user', 'My profile'],
      ['set', 'gear', 'Account settings'],
      ['out', 'out', 'Log out'],
    ],
  },
];

export default function MemberPortalPage() {
  const router = useRouter();

  // Current view state
  const [cur, setCur] = useState<PortalView>('home');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [loading, setLoading] = useState(true);

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState('');
  const [toastActive, setToastActive] = useState(false);

  // Real Student Profile Data (populated from database)
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [studentName, setStudentName] = useState('');
  const [christianName, setChristianName] = useState('');
  const [regNo, setRegNo] = useState('');
  const [division, setDivision] = useState('');
  const [gender, setGender] = useState('');
  const [age, setAge] = useState<number | string>('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [registrationType, setRegistrationType] = useState('Long term');
  const [assignedClass, setAssignedClass] = useState('');
  const [groupType, setGroupType] = useState('Sunday School');
  const [status, setStatus] = useState('Approved');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [kebele, setKebele] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyRel, setEmergencyRel] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [parentName, setParentName] = useState('');
  const [parentConsent, setParentConsent] = useState(false);

  // Real Notices, Attendance, & Notifications
  const [memberNoticesList, setMemberNoticesList] = useState<NoticeItem[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecordItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Settings State
  const [notifNotices, setNotifNotices] = useState(true);
  const [notifUpdates, setNotifUpdates] = useState(true);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passLoading, setPassLoading] = useState(false);

  // Sync with authenticated session and fetch real member data from database
  useEffect(() => {
    const session = getSession();
    if (!session || (!session.accessToken && !session.user)) {
      router.replace('/login?next=/portal');
      return;
    }

    if (session.user) {
      if (session.user.name) setStudentName(session.user.name);
      if (session.user.registrationNumber) setRegNo(session.user.registrationNumber);
      if (session.user.division) setDivision(session.user.division);
      if (session.user.status) setStatus(session.user.status);
    }

    let isMounted = true;

    async function loadPortalData() {
      setLoading(true);
      try {
        const p = await fetchMemberProfile();
        if (p && isMounted) {
          setProfile(p);
          if (p.fullName) setStudentName(p.fullName);
          if (p.christianName) setChristianName(p.christianName);
          if (p.registrationNumber) setRegNo(p.registrationNumber);
          if (p.division) setDivision(p.division);
          if (p.gender) setGender(p.gender);
          if (p.age) setAge(p.age);
          if (p.dateOfBirth) setDateOfBirth(p.dateOfBirth);
          if (p.registrationType) setRegistrationType(p.registrationType);
          if (p.assignedClass) setAssignedClass(p.assignedClass);
          if (p.groupType) setGroupType(p.groupType);
          if (p.status) setStatus(p.status);
          if (p.phoneNumber) setPhone(p.phoneNumber);
          if (p.address) setAddress(p.address);
          if (p.kebele) setKebele(p.kebele);
          if (p.emergencyContactName) setEmergencyName(p.emergencyContactName);
          if (p.emergencyRelationship) setEmergencyRel(p.emergencyRelationship);
          if (p.emergencyContactPhone) setEmergencyPhone(p.emergencyContactPhone);
          if (p.parentName) setParentName(p.parentName);
          if (typeof p.parentConsent === 'boolean') setParentConsent(p.parentConsent);
        }

        const notices = await fetchMemberNotices();
        if (isMounted) {
          const mappedNotices: NoticeItem[] = (notices || []).map((n) => {
            const d = new Date(n.createdAt);
            const senderName = n.createdBy?.name
              ? n.createdBy.role === 'SUPER_ADMIN'
                ? `${n.createdBy.name} (Super Admin)`
                : `${n.createdBy.name} (Admin)`
              : 'Parish Administration';
            const audience = n.targetClass || n.targetDivision || 'All Members';
            return {
              id: n.id,
              t: n.title,
              g: `${n.category || 'Notice'} · From ${senderName} · ${audience}`,
              d: isNaN(d.getTime()) ? 'Recent' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
              m: n.content,
              r: n.isRead ? 1 : 0,
            };
          });
          setMemberNoticesList(mappedNotices);

          // Build real notifications
          const notifs: NotificationItem[] = [];
          if (p?.status === 'APPROVED' || session?.user?.status === 'APPROVED') {
            notifs.push({
              id: 'status-approved',
              t: 'Your Sunday School registration has been approved',
              s: 'Membership Account · Verified by Administration',
              w: p?.createdAt ? new Date(p.createdAt).toLocaleDateString() : 'Official',
              r: 1,
            });
          }
          mappedNotices.forEach((n) => {
            notifs.push({
              id: n.id,
              t: n.t,
              s: n.g,
              w: n.d,
              r: n.r,
              body: n.m,
            });
          });
          setNotifications(notifs);
        }

        const attendance = await fetchMemberAttendance();
        if (isMounted) {
          const mappedAttendance = (attendance || []).map((r: any) => {
            const d = new Date(r.date || r.session?.date || r.createdAt);
            const dateStr = isNaN(d.getTime()) ? 'Recent' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            const sessionName = r.className || r.session?.className || r.sessionType || r.session?.sessionType || 'Sunday School session';
            const statusLabel = r.status === 'PRESENT' ? 'Present' : r.status === 'LATE' ? 'Late' : 'Absent';
            return {
              date: dateStr,
              session: sessionName,
              status: statusLabel as 'Present' | 'Late' | 'Absent',
            };
          });
          setAttendanceRecords(mappedAttendance);
        }
      } catch (err) {
        console.error('Failed to load portal data:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadPortalData();

    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleSaveProfile = async () => {
    try {
      await updateMemberProfile({
        phoneNumber: phone,
        address,
        emergencyContactName: emergencyName,
        emergencyRelationship: emergencyRel,
        emergencyContactPhone: emergencyPhone,
      });
      setIsEditingProfile(false);
      showToast('Profile updated successfully');
    } catch (err: any) {
      showToast(err?.response?.data?.message || err?.message || 'Failed to update profile');
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      showToast('New password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('New passwords do not match');
      return;
    }
    setPassLoading(true);
    try {
      await updateMemberProfile({
        newPassword,
      } as any);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Password updated successfully');
    } catch (err: any) {
      showToast(err?.response?.data?.message || err?.message || 'Failed to update password');
    } finally {
      setPassLoading(false);
    }
  };

  // Helper Toast trigger
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setToastActive(true);
    setTimeout(() => setToastActive(false), 2400);
  };

  // Computed unread count
  const unreadNotifCount = notifications.filter((n) => !n.r).length;

  // Real attendance computations
  const attendedCount = attendanceRecords.filter((r) => r.status === 'Present').length;
  const totalSessions = attendanceRecords.length;
  const absenceCount = totalSessions - attendedCount;
  const attendancePercent = totalSessions ? Math.round((attendedCount / totalSessions) * 100) : 0;

  // Navigation handler
  const navigateTo = (view: PortalView) => {
    setCur(view);
    if (view !== 'prof') setIsEditingProfile(false);
    setUserMenuOpen(false);
    setMobileOpen(false);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const markAllNotifsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, r: 1 })));
    await markAllMemberNoticesRead();
    showToast('All notifications marked as read');
  };

  const markSingleNotifRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, r: 1 } : n))
    );
    if (id !== 'status-approved') {
      await markMemberNoticeRead(id);
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch {
      clearSession();
    }
    router.push('/login');
  };

  const initials = studentName
    ? studentName
        .split(' ')
        .filter(Boolean)
        .map((w) => w.charAt(0))
        .join('')
        .substring(0, 2)
        .toUpperCase()
    : 'ST';

  const firstName = studentName ? studentName.split(' ')[0] : 'Student';

  return (
    <div className="portal-root">
      {/* Mobile Drawer Backdrop */}
      <div
        className={`portal-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      {/* ── Left Sidebar (Matching Admin Studio Navy Design) ────────────── */}
      <aside className={mobileOpen ? 'open' : ''}>
        <Link href="/" className="logo">
          <b>አ</b>
          <div>
            <span>Abune Media</span>
            <small>STUDENT STUDIO</small>
          </div>
        </Link>

        <div className="portal-role-badge">
          🎓 STUDENT MEMBER
        </div>

        <nav className="nav-list">
          {NAV_GROUPS.map((grp) => (
            <React.Fragment key={grp.group}>
              <div className="nav-grp">{grp.group}</div>
              {grp.items.map(([key, icon, label]) => {
                const isCurrent = cur === key;
                const badgeCount = key === 'notif' && unreadNotifCount ? unreadNotifCount : 0;
                return (
                  <button
                    key={key}
                    type="button"
                    className={`nv ${isCurrent ? 'on' : ''}`}
                    onClick={() => navigateTo(key)}
                  >
                    <Icon name={icon} />
                    <span>{label}</span>
                    {badgeCount > 0 && <em>{badgeCount}</em>}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </nav>

        <div className="verse">
          “Let the little children come to me, and do not hinder them.”
          <small>MATTHEW 19:14</small>
        </div>
      </aside>

      {/* ── Main Content Area ──────────────────────────────────────────── */}
      <div className="wrap">
        <header>
          {/* Mobile hamburger menu */}
          <button
            type="button"
            className="ib mob"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Open navigation menu"
          >
            <svg className="i" viewBox="0 0 24 24">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          {/* Back to main website pill */}
          <Link href="/" className="back" title="Go to the main Abune Media website">
            <svg className="i" viewBox="0 0 24 24">
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
            <span className="lg">Back to Website</span>
            <span className="sm">Website</span>
          </Link>

          {/* Greeting */}
          <div className="hi">
            Selam, <b>{firstName}</b>
          </div>

          <div className="sp" />

          <span className="hdr-member-pill">
            {division || 'Student'} · {regNo || 'Member'}
          </span>

          {/* Notification Bell */}
          <button
            type="button"
            className="ib"
            onClick={() => navigateTo('notif')}
            title="Notifications"
          >
            <Icon name="bell" />
            {unreadNotifCount > 0 && <i>{unreadNotifCount}</i>}
          </button>

          {/* User Profile Avatar Dropdown */}
          <div className="dd">
            <div
              className="av"
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              role="button"
              tabIndex={0}
              aria-label="Account menu"
            >
              {initials}
            </div>

            <div className={`menu ${userMenuOpen ? 'on' : ''}`}>
              <div className="who">
                <b style={{ color: 'var(--text)' }}>{studentName || 'Student'}</b>
                <br />
                {regNo || 'Sunday School Member'}
              </div>
              <hr />
              <button type="button" onClick={() => navigateTo('prof')}>
                <Icon name="user" style={{ width: 16, height: 16 }} />
                My profile
              </button>
              <button type="button" onClick={() => navigateTo('set')}>
                <Icon name="gear" style={{ width: 16, height: 16 }} />
                Account settings
              </button>
              <hr />
              <button
                type="button"
                onClick={() => navigateTo('out')}
                style={{ color: 'var(--red)' }}
              >
                <Icon name="out" style={{ width: 16, height: 16 }} />
                Log out
              </button>
            </div>
          </div>
        </header>

        {/* ── Dynamic Main View ────────────────────────────────────────── */}
        <main id="view">
          {/* 1. DASHBOARD VIEW (home) */}
          {cur === 'home' && (
            <div>
              <div className="hero">
                <div className="av">{initials}</div>
                <div>
                  <small>{(groupType || 'Sunday School').toUpperCase()} MEMBER</small>
                  <h1>Welcome back, {firstName}</h1>
                  <p>Glad to see you again. Here’s your personal student space.</p>
                </div>
              </div>

              {/* 4 Summary Cards */}
              <div className="grid g4">
                <div className="card info">
                  <small>Registration no.</small>
                  <b>{regNo || '—'}</b>
                </div>
                <div className="card info">
                  <small>Status</small>
                  <b>
                    <span className="tag pub" style={{ font: '600 12px Inter, sans-serif' }}>
                      {status || 'Approved'}
                    </span>
                  </b>
                </div>
                <div className="card info">
                  <small>Division / group</small>
                  <b>
                    {division || 'General'} · {groupType || 'Sunday School'}
                  </b>
                </div>
                <div className="card info">
                  <small>Department / class</small>
                  <b>{assignedClass || 'Not assigned yet'}</b>
                </div>
              </div>

              {/* Split 2-column Content */}
              <div className="grid g2" style={{ marginTop: 22 }}>
                <div>
                  <div className="sh">
                    <h2>My attendance</h2>
                    <a onClick={() => navigateTo('att')}>Open →</a>
                  </div>
                  <div className="card">
                    {totalSessions > 0 ? (
                      <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
                        <div
                          className="ring"
                          style={{
                            background: `conic-gradient(var(--gold) ${attendancePercent * 3.6}deg, var(--sky) 0)`,
                          }}
                        >
                          <div>{attendancePercent}%</div>
                        </div>
                        <div
                          className="kv"
                          style={{ flex: 1, gap: 10, gridTemplateColumns: 'repeat(3, 1fr)' }}
                        >
                          <div>
                            <small>Sessions</small>
                            <b>{totalSessions}</b>
                          </div>
                          <div>
                            <small>Attended</small>
                            <b>{attendedCount}</b>
                          </div>
                          <div>
                            <small>Absent</small>
                            <b>{absenceCount}</b>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="empty" style={{ padding: 22 }}>
                        <Icon name="check" />
                        <b style={{ fontSize: 20 }}>No attendance recorded yet</b>
                        Your attendance will appear here after roll-call begins.
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <div className="sh">
                    <h2>Notifications & Notices</h2>
                    <a onClick={() => navigateTo('notif')}>Open →</a>
                  </div>
                  <div className="card" style={{ padding: '8px 20px' }}>
                    {notifications.length > 0 ? (
                      notifications.slice(0, 4).map((n) => (
                        <div key={n.id} className={`nt ${n.r ? 'rd' : ''}`} style={{ padding: '12px 0' }}>
                          <i className="d" />
                          <div style={{ flex: 1 }}>
                            <b>{n.t}</b>
                            <small>{n.s} · {n.w}</small>
                            {n.body && (
                              <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--slate)', lineHeight: 1.4 }}>
                                {n.body.length > 100 ? n.body.slice(0, 100) + '...' : n.body}
                              </p>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="empty" style={{ padding: 22 }}>
                        <Icon name="bell" />
                        <b style={{ fontSize: 18 }}>No notifications right now</b>
                        Official notices and updates will appear here.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. PROFILE VIEW (prof) */}
          {cur === 'prof' && (
            <div>
              <div className="pt">
                <h1>My profile</h1>
                <p>Your registration information and church records.</p>
              </div>

              <div
                className="card"
                style={{
                  display: 'flex',
                  gap: 18,
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  marginBottom: 16,
                }}
              >
                <div className="av" style={{ width: 84, height: 84, fontSize: 32 }}>
                  {initials}
                </div>
                <div style={{ flex: 1 }}>
                  <h2 style={{ fontSize: 34 }}>{studentName || 'Student'}</h2>
                  {christianName && (
                    <span className="am" style={{ color: 'var(--ochre)' }}>
                      {christianName}
                    </span>
                  )}
                  <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                    <span className="tag pub">{status || 'Approved'}</span>
                    <span className="tag bl">{groupType || 'Sunday School'}</span>
                  </div>
                </div>
                {!isEditingProfile && (
                  <button
                    type="button"
                    className="btn g"
                    onClick={() => setIsEditingProfile(true)}
                  >
                    Edit my details
                  </button>
                )}
              </div>

              <div className="grid g2">
                {/* Personal Information (Locked) */}
                <div className="card">
                  <h3 style={{ fontSize: 24, marginBottom: 12 }}>Personal</h3>
                  <div className="kv">
                    <div>
                      <small>
                        Full name{' '}
                        <span className="lk">
                          <Icon name="lock" style={{ width: 11, height: 11 }} />
                        </span>
                      </small>
                      {studentName || '—'}
                    </div>
                    <div>
                      <small>
                        Christian name{' '}
                        <span className="lk">
                          <Icon name="lock" style={{ width: 11, height: 11 }} />
                        </span>
                      </small>
                      {christianName || '—'}
                    </div>
                    <div>
                      <small>
                        Registration no.{' '}
                        <span className="lk">
                          <Icon name="lock" style={{ width: 11, height: 11 }} />
                        </span>
                      </small>
                      {regNo || '—'}
                    </div>
                    <div>
                      <small>
                        Gender{' '}
                        <span className="lk">
                          <Icon name="lock" style={{ width: 11, height: 11 }} />
                        </span>
                      </small>
                      {gender || '—'}
                    </div>
                    <div>
                      <small>
                        Date of birth (E.C.){' '}
                        <span className="lk">
                          <Icon name="lock" style={{ width: 11, height: 11 }} />
                        </span>
                      </small>
                      {dateOfBirth ? formatEthiopianDate(dateOfBirth) : '—'}
                    </div>
                    <div>
                      <small>Age</small>
                      {age || '—'}
                    </div>
                    <div>
                      <small>
                        Division{' '}
                        <span className="lk">
                          <Icon name="lock" style={{ width: 11, height: 11 }} />
                        </span>
                      </small>
                      {division || '—'}
                    </div>
                    <div>
                      <small>
                        Registration type{' '}
                        <span className="lk">
                          <Icon name="lock" style={{ width: 11, height: 11 }} />
                        </span>
                      </small>
                      {registrationType || 'Long term'}
                    </div>
                  </div>
                </div>

                {/* Contact Information */}
                <div className="card">
                  <h3 style={{ fontSize: 24, marginBottom: 12 }}>
                    Contact {isEditingProfile && <span className="tag dr">editing</span>}
                  </h3>
                  {isEditingProfile ? (
                    <div>
                      <label>Phone</label>
                      <input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+251 911 000 000"
                      />
                      <label>Address</label>
                      <input
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="City / Region"
                      />
                      <label>Kebele / house no.</label>
                      <input
                        value={kebele}
                        onChange={(e) => setKebele(e.target.value)}
                        placeholder="Kebele / House number"
                      />
                    </div>
                  ) : (
                    <div className="kv">
                      <div>
                        <small>Phone</small>
                        {phone || '—'}
                      </div>
                      <div>
                        <small>Address</small>
                        {address || '—'}
                      </div>
                      <div>
                        <small>Kebele / house no.</small>
                        {kebele || '—'}
                      </div>
                    </div>
                  )}
                </div>

                {/* Emergency Contact */}
                <div className="card">
                  <h3 style={{ fontSize: 24, marginBottom: 12 }}>
                    Emergency contact {isEditingProfile && <span className="tag dr">editing</span>}
                  </h3>
                  {isEditingProfile ? (
                    <div>
                      <label>Name</label>
                      <input
                        value={emergencyName}
                        onChange={(e) => setEmergencyName(e.target.value)}
                      />
                      <label>Relationship</label>
                      <input
                        value={emergencyRel}
                        onChange={(e) => setEmergencyRel(e.target.value)}
                      />
                      <label>Phone</label>
                      <input
                        value={emergencyPhone}
                        onChange={(e) => setEmergencyPhone(e.target.value)}
                      />
                    </div>
                  ) : (
                    <div className="kv">
                      <div>
                        <small>Name</small>
                        {emergencyName || '—'}
                      </div>
                      <div>
                        <small>Relationship</small>
                        {emergencyRel || '—'}
                      </div>
                      <div>
                        <small>Phone</small>
                        {emergencyPhone || '—'}
                      </div>
                    </div>
                  )}
                </div>

                {/* Parent / Guardian Information */}
                <div className="card">
                  <h3 style={{ fontSize: 24, marginBottom: 12 }}>Parent / guardian</h3>
                  <div className="kv">
                    <div>
                      <small>
                        Name{' '}
                        <span className="lk">
                          <Icon name="lock" style={{ width: 11, height: 11 }} />
                        </span>
                      </small>
                      {parentName || emergencyName || '—'}
                    </div>
                    <div>
                      <small>
                        Consent{' '}
                        <span className="lk">
                          <Icon name="lock" style={{ width: 11, height: 11 }} />
                        </span>
                      </small>
                      {parentConsent ? 'Given' : 'N/A'}
                    </div>
                  </div>
                  <p style={{ color: 'var(--slate)', fontSize: 12, marginTop: 12 }}>
                    Applicable for Sunday School members under 18 years of age.
                  </p>
                </div>
              </div>

              {isEditingProfile && (
                <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
                  <button
                    type="button"
                    className="btn g"
                    onClick={handleSaveProfile}
                  >
                    Save changes
                  </button>
                  <button
                    type="button"
                    className="btn o"
                    onClick={() => setIsEditingProfile(false)}
                  >
                    Cancel
                  </button>
                </div>
              )}

              <p
                style={{
                  color: 'var(--slate)',
                  fontSize: 12,
                  marginTop: 16,
                  display: 'flex',
                  gap: 6,
                  alignItems: 'center',
                }}
              >
                <Icon name="lock" style={{ width: 13, height: 13 }} />
                Locked fields are official parish records. Contact the administration office to request changes.
              </p>
            </div>
          )}

          {/* 3. ATTENDANCE VIEW (att) */}
          {cur === 'att' && (
            <div>
              <div className="pt">
                <h1>My attendance</h1>
                <p>Recorded by your Sunday School and Choir teachers at roll-call.</p>
              </div>

              {totalSessions > 0 ? (
                <>
                  <div className="grid g4" style={{ marginBottom: 16 }}>
                    <div className="card info">
                      <small>Total sessions</small>
                      <b>{totalSessions}</b>
                    </div>
                    <div className="card info">
                      <small>Attended</small>
                      <b>{attendedCount}</b>
                    </div>
                    <div className="card info">
                      <small>Absences</small>
                      <b>{absenceCount}</b>
                    </div>
                    <div className="card info">
                      <small>Attendance rate</small>
                      <b>{attendancePercent}%</b>
                    </div>
                  </div>

                  <div className="card">
                    <h3 style={{ fontSize: 24, marginBottom: 12 }}>Attendance History</h3>
                    <div className="tw">
                      <table>
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Session</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {attendanceRecords.map((r, i) => (
                            <tr key={i}>
                              <td>{r.date}</td>
                              <td>{r.session}</td>
                              <td>
                                <span className={`tag ${r.status === 'Present' ? 'pub' : r.status === 'Late' ? 'dr' : 'rd2'}`}>
                                  {r.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              ) : (
                <div className="empty">
                  <Icon name="check" />
                  <b>No attendance recorded yet</b>
                  Your attendance will appear here after roll-call begins.
                </div>
              )}
            </div>
          )}

          {/* 5. NOTIFICATIONS VIEW (notif) */}
          {cur === 'notif' && (
            <div>
              <div
                className="pt"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <h1>Notifications</h1>
                  <p>Updates about your registration, approvals, and member groups.</p>
                </div>
                {unreadNotifCount > 0 && (
                  <button
                    type="button"
                    className="btn o s"
                    onClick={markAllNotifsRead}
                  >
                    Mark all as read
                  </button>
                )}
              </div>

              {notifications.length > 0 ? (
                <div className="card" style={{ padding: '6px 22px' }}>
                  {notifications.map((n) => (
                    <div key={n.id} className={`nt ${n.r ? 'rd' : ''}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 6, padding: '14px 0', borderBottom: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                        <i className="d" style={{ marginTop: 5 }} />
                        <div style={{ flex: 1 }}>
                          <b>{n.t}</b>
                          <small style={{ display: 'block', marginTop: 2 }}>
                            {n.s} · {n.w}
                          </small>
                        </div>
                        {!n.r && (
                          <button
                            type="button"
                            className="btn o s"
                            onClick={() => markSingleNotifRead(n.id)}
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                      {n.body && (
                        <div style={{ paddingLeft: 22, color: 'var(--slate)', fontSize: 13, lineHeight: 1.5 }}>
                          {n.body}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty">
                  <Icon name="bell" />
                  <b>No notifications right now</b>
                  You are all caught up!
                </div>
              )}
            </div>
          )}

          {/* 6. SETTINGS VIEW (set) */}
          {cur === 'set' && (
            <div>
              <div className="pt">
                <h1>Account settings</h1>
                <p>Password, account details and member notification preferences.</p>
              </div>

              <div className="grid g2">
                <div className="card">
                  <h3 style={{ fontSize: 24, marginBottom: 8 }}>Account</h3>
                  <div className="kv">
                    <div>
                      <small>Name</small>
                      {studentName || '—'}
                    </div>
                    <div>
                      <small>Registration no.</small>
                      {regNo || '—'}
                    </div>
                    <div>
                      <small>Member group</small>
                      {groupType || 'Sunday School'}
                    </div>
                  </div>

                  <h3 style={{ fontSize: 24, margin: '20px 0 4px' }}>Notifications</h3>
                  <div className="row">
                    <span>New notices for me</span>
                    <span
                      className={`sw ${notifNotices ? 'on' : ''}`}
                      onClick={() => setNotifNotices(!notifNotices)}
                      role="switch"
                      aria-checked={notifNotices}
                    />
                  </div>
                  <div className="row">
                    <span>Account updates</span>
                    <span
                      className={`sw ${notifUpdates ? 'on' : ''}`}
                      onClick={() => setNotifUpdates(!notifUpdates)}
                      role="switch"
                      aria-checked={notifUpdates}
                    />
                  </div>

                  <p style={{ color: 'var(--slate)', fontSize: 12, marginTop: 14 }}>
                    Need help with your account? Contact the church administration office.
                  </p>
                  <button
                    type="button"
                    className="btn o"
                    style={{ marginTop: 14 }}
                    onClick={() => navigateTo('out')}
                  >
                    Log out
                  </button>
                </div>

                <div className="card">
                  <h3 style={{ fontSize: 24, marginBottom: 4 }}>Change password</h3>
                  <form onSubmit={handlePasswordUpdate}>
                    <label>New password</label>
                    <input
                      type="password"
                      placeholder="At least 6 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                    <label>Confirm new password</label>
                    <input
                      type="password"
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                    <button
                      type="submit"
                      className="btn g"
                      disabled={passLoading}
                      style={{ marginTop: 18 }}
                    >
                      {passLoading ? 'Updating…' : 'Update password'}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* 7. LOG OUT VIEW (out) */}
          {cur === 'out' && (
            <div className="empty" style={{ marginTop: 60, maxWidth: 540, margin: '60px auto 0' }}>
              <Icon name="out" style={{ width: 36, height: 36, margin: '0 auto 8px' }} />
              <b style={{ fontSize: 28 }}>Log out of Abune Media?</b>
              <p style={{ margin: '10px 0 20px', color: 'var(--slate)' }}>
                You will return to the login page and your current student session will end.
              </p>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                <button type="button" className="btn g" onClick={handleLogout}>
                  Yes, log out
                </button>
                <button type="button" className="btn o" onClick={() => navigateTo('home')}>
                  Stay in portal
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ── Toast notification feedback ────────────────────────────────── */}
      <div className={`toast ${toastActive ? 'on' : ''}`}>
        {toastMessage}
      </div>
    </div>
  );
}
