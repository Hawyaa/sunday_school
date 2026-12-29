'use client';

/**
 * Abune Media – Admin & Super Admin Studio Shell
 *
 * Simple, clear, role-aware dashboard for managing everyday website content,
 * school registrations, notices, and (for Super Admin) staff, roles, and site settings.
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { getSession, clearSession, API } from '@/lib/auth';
import { PublicPageEditor } from '@/components/admin/PublicPageEditor';
import { DashboardOverview, type DashboardNavTarget } from '@/components/admin/DashboardOverview';
import { SimpleContentManager } from '@/components/admin/SimpleContentManager';
import { SimpleGalleryManager } from '@/components/admin/SimpleGalleryManager';
import {
  IconDashboard,
  IconAnnouncement,
  IconEvents,
  IconReports,
  IconMezmur,
  IconTeachings,
  IconGallery,
  IconUsers,
} from '@/components/admin/AdminIcons';
import {
  fetchAdminContactMessages,
  toggleMessageReadStatus,
  deleteContactMessage,
  type ContactMessageRecord,
} from '@/services/contact';
import {
  fetchDashboardStats,
  fetchAdminUsers,
  createAdminUser,
  updateAdminUser,
  deleteAdminUser,
  fetchMembersStats,
  changeAdminPassword,
  type DashboardStats,
  type AdminUserRecord,
  type MemberStats,
} from '@/services/admin';
import { fetchAttendanceSummary, type AttendanceSummaryData } from '@/services/adminContent';
import {
  DEFAULT_CMS_SETTINGS,
  DEFAULT_CMS_ROLES,
  fetchCmsSettings,
  saveCmsSettings,
  fetchCmsRoles,
  createCmsRole,
  updateCmsRole,
  deleteCmsRole,
  fetchCmsAuditLogs,
  uploadCmsFile,
  resolveMediaUrl,
  type CmsSettings,
  type CmsRole,
  type CmsAuditEntry,
} from '@/lib/cmsStore';
import { notifyLogoChanged } from '@/lib/useSiteLogo';
import { formatEthiopianDate } from '@/lib/ethiopianDate';
import { useAppStore } from '@/lib/store';
import '@/app/admin/admin.css';

export type ViewKey =
  | 'ov'
  | 'pov'
  | 'c-ann'
  | 'c-evt'
  | 'c-rep'
  | 'c-tch'
  | 'c-gal'
  | 'c-mez'
  | 'pages'
  | 'reg'
  | 'mem'
  | 'att'
  | 'msg'
  | 'not'
  | 'adm'
  | 'rol'
  | 'aud'
  | 'set'
  | 'myacc';

export type NavIconKey =
  | 'dash'
  | 'ann'
  | 'evt'
  | 'rep'
  | 'tch'
  | 'gal'
  | 'mez'
  | 'pages'
  | 'reg'
  | 'mem'
  | 'att'
  | 'not'
  | 'msg'
  | 'adm'
  | 'rol'
  | 'aud'
  | 'set'
  | 'acc';

export interface NavItem {
  id: string;
  icon: NavIconKey;
  label: string;
  badge?: string;
  superOnly?: boolean;
  href: string;
  slug?: string;
  viewKey?: ViewKey;
}

export interface NavGroup {
  type: 'G';
  title: string;
  superOnly?: boolean;
}

export type NavEntry = NavGroup | (NavItem & { type?: never });

export const NAV_STRUCTURE: NavEntry[] = [
  { type: 'G', title: 'Overview' },
  { id: 'ov', icon: 'dash', label: 'Dashboard', viewKey: 'ov', href: '/admin?view=ov' },

  { type: 'G', title: 'Website Content' },
  { id: 'c-ann', icon: 'ann', label: 'Announcements', viewKey: 'c-ann', href: '/admin?view=c-ann' },
  { id: 'c-evt', icon: 'evt', label: 'Events', viewKey: 'c-evt', href: '/admin?view=c-evt' },
  { id: 'c-rep', icon: 'rep', label: 'Reports', viewKey: 'c-rep', href: '/admin?view=c-rep' },
  { id: 'c-tch', icon: 'tch', label: 'Teachings', viewKey: 'c-tch', href: '/admin?view=c-tch' },
  { id: 'c-gal', icon: 'gal', label: 'Gallery', viewKey: 'c-gal', href: '/admin?view=c-gal' },
  { id: 'c-mez', icon: 'mez', label: 'Mezmur', viewKey: 'c-mez', href: '/admin?view=c-mez' },
  { id: 'pages', icon: 'pages', label: 'Website Pages', viewKey: 'pages', href: '/admin?view=pages' },

  { type: 'G', title: 'School & Community' },
  { id: 'reg', icon: 'reg', label: 'Registrations', viewKey: 'reg', href: '/admin?view=reg' },
  { id: 'mem', icon: 'mem', label: 'Students & Members', viewKey: 'mem', href: '/admin?view=mem' },
  { id: 'att', icon: 'att', label: 'Attendance', viewKey: 'att', href: '/admin?view=att' },
  { id: 'not', icon: 'not', label: 'Student Notices', viewKey: 'not', href: '/admin?view=not' },
  { id: 'msg', icon: 'msg', label: 'Contact Messages', viewKey: 'msg', href: '/admin?view=msg' },

  { type: 'G', title: 'Administration', superOnly: true },
  { id: 'adm', icon: 'adm', label: 'Administrators & Teachers', viewKey: 'adm', superOnly: true, href: '/admin?view=adm' },
  { id: 'rol', icon: 'rol', label: 'Roles & Permissions', viewKey: 'rol', superOnly: true, href: '/admin?view=rol' },
  { id: 'aud', icon: 'aud', label: 'Activity Log', viewKey: 'aud', superOnly: true, href: '/admin?view=aud' },
  { id: 'set', icon: 'set', label: 'Website Settings', viewKey: 'set', superOnly: true, href: '/admin?view=set' },

  { type: 'G', title: 'Account' },
  { id: 'myacc', icon: 'acc', label: 'My Account', viewKey: 'myacc', href: '/admin?view=myacc' },
];

const SUPER_ONLY_VIEWS: ViewKey[] = ['pov', 'adm', 'rol', 'aud', 'set'];

function NavSvgIcon({ kind }: { kind: NavIconKey }) {
  const cls = 'w-[17px] h-[17px] shrink-0';
  switch (kind) {
    case 'dash':
      return <IconDashboard className={cls} />;
    case 'ann':
      return <IconAnnouncement className={cls} />;
    case 'evt':
      return <IconEvents className={cls} />;
    case 'rep':
      return <IconReports className={cls} />;
    case 'tch':
      return <IconTeachings className={cls} />;
    case 'gal':
      return <IconGallery className={cls} />;
    case 'mez':
      return <IconMezmur className={cls} />;
    case 'mem':
    case 'adm':
      return <IconUsers className={cls} />;
    case 'pages':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </svg>
      );
    case 'reg':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
        </svg>
      );
    case 'att':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      );
    case 'not':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      );
    case 'msg':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
          <polyline points="22,6 12,13 2,6" />
        </svg>
      );
    case 'rol':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      );
    case 'aud':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      );
    case 'set':
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      );
    case 'acc':
    default:
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      );
  }
}

export interface AdminDashboardShellProps {
  pageSlug?: string;
}

/* ═══════════════════════════════════════════════════════════════════════════
   Live Registrations Panel — fetches from /api/admin/members
   ══════════════════════════════════════════════════════════════════════════*/
type RegStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

interface RegMember {
  id: string;
  fullName: string;
  christianName: string;
  division: string;
  registrationType: string;
  registrationNumber: string;
  age?: number;
  gender?: string;
  phoneNumber?: string;
  motherName?: string;
  address?: string;
  kebele?: string;
  confessionFather?: string;
  confessionChurch?: string;
  preferredDepartment?: string;
  talentSkills?: string;
  emergencyContactName?: string;
  emergencyRelationship?: string;
  emergencyContactPhone?: string;
  parentName?: string;
  parentConsent?: boolean;
  youthCovenantAccepted?: boolean;
  status: RegStatus;
  adminNotes?: string;
  dateOfBirth?: string | null;
  createdAt: string;
}

function RegistrationsPanel({
  defaultTab = 'PENDING',
  onMemberDeleted,
}: {
  defaultTab?: RegStatus;
  onMemberDeleted?: () => void;
}) {
  const [tab, setTab] = useState<RegStatus>(defaultTab);
  const [members, setMembers] = useState<RegMember[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<RegMember | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMsg, setActionMsg] = useState('');
  const [rejectNotes, setRejectNotes] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<RegMember | null>(null);
  const [counts, setCounts] = useState<Record<RegStatus, number>>({ PENDING: 0, APPROVED: 0, REJECTED: 0 });
  const searchRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setTab(defaultTab);
    setSelected(null);
    setActionMsg('');
    setShowRejectBox(false);
  }, [defaultTab]);

  const fetchMembers = useCallback(async (status: RegStatus, q: string) => {
    setLoading(true);
    setError('');
    try {
      const session = getSession();
      const params = new URLSearchParams({ status, limit: '200' });
      if (q.trim()) params.set('search', q.trim());
      const r = await fetch(`${API}/api/admin/members?${params}`, {
        headers: { Authorization: `Bearer ${session?.accessToken ?? ''}` },
      });
      const json = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(json?.message || 'Failed to load registrations');
      setMembers(Array.isArray(json.data) ? json.data : []);
      setTotal(json.meta?.total ?? json.data?.length ?? 0);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCounts = useCallback(async () => {
    try {
      const session = getSession();
      const r = await fetch(`${API}/api/admin/members/stats`, {
        headers: { Authorization: `Bearer ${session?.accessToken ?? ''}` },
      });
      const json = await r.json().catch(() => ({}));
      if (r.ok && json.data?.byStatus) {
        const s = json.data.byStatus;
        setCounts({ PENDING: s.pending ?? 0, APPROVED: s.approved ?? 0, REJECTED: s.rejected ?? 0 });
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    fetchCounts();
  }, [fetchCounts]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchMembers(tab, search);
    }, search ? 200 : 0);
    return () => window.clearTimeout(timer);
  }, [tab, search, fetchMembers]);

  const visibleMembers = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) =>
      [
        m.fullName,
        m.christianName,
        m.registrationNumber,
        m.phoneNumber,
        m.emergencyContactPhone,
        m.emergencyContactName,
        m.division,
        m.address,
        m.preferredDepartment,
        m.confessionFather,
        m.motherName,
      ]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    );
  }, [members, search]);

  async function handleApprove(member: RegMember) {
    setActionLoading(true);
    setActionMsg('');
    try {
      const session = getSession();
      const r = await fetch(`${API}/api/admin/members/${member.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.accessToken ?? ''}` },
        body: JSON.stringify({ status: 'APPROVED' }),
      });
      const json = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(json?.message || 'Approval failed');
      setActionMsg(`✓ ${member.fullName} approved successfully.`);
      setSelected(null);
      await fetchMembers(tab, search);
      await fetchCounts();
      onMemberDeleted?.();
    } catch (e: unknown) {
      setActionMsg('✗ ' + (e instanceof Error ? e.message : 'Error'));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReject(member: RegMember) {
    if (!showRejectBox) {
      setShowRejectBox(true);
      return;
    }
    setActionLoading(true);
    setActionMsg('');
    try {
      const session = getSession();
      const r = await fetch(`${API}/api/admin/members/${member.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.accessToken ?? ''}` },
        body: JSON.stringify({ status: 'REJECTED', adminNotes: rejectNotes.trim() || undefined }),
      });
      const json = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(json?.message || 'Rejection failed');
      setActionMsg(`✓ ${member.fullName} declined.`);
      setSelected(null);
      setShowRejectBox(false);
      setRejectNotes('');
      await fetchMembers(tab, search);
      await fetchCounts();
      onMemberDeleted?.();
    } catch (e: unknown) {
      setActionMsg('✗ ' + (e instanceof Error ? e.message : 'Error'));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDeleteMember(member: RegMember) {
    setActionLoading(true);
    setActionMsg('');
    try {
      const session = getSession();
      const r = await fetch(`${API}/api/admin/members/${member.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session?.accessToken ?? ''}` },
      });
      const json = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(json?.message || 'Delete failed');
      setActionMsg(`✓ Deleted student record for ${member.fullName}.`);
      setConfirmDelete(null);
      if (selected?.id === member.id) setSelected(null);
      await fetchMembers(tab, search);
      await fetchCounts();
      onMemberDeleted?.();
    } catch (e: unknown) {
      setActionMsg('✗ ' + (e instanceof Error ? e.message : 'Delete failed'));
    } finally {
      setActionLoading(false);
    }
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    fetchMembers(tab, search);
  }

  const TAB_LABELS: { key: RegStatus; label: string }[] = [
    { key: 'PENDING', label: 'Waiting for Review' },
    { key: 'APPROVED', label: 'Approved Students' },
    { key: 'REJECTED', label: 'Declined' },
  ];

  return (
    <div>
      <div className="top-heading">
        <div>
          <h1>{defaultTab === 'APPROVED' ? 'Students & Members' : 'Student Registrations'}</h1>
          <p>
            {defaultTab === 'APPROVED'
              ? 'View all approved Sunday school students and manage their records.'
              : 'Approve new student registrations or review declined applications.'}
          </p>
        </div>
      </div>

      <div className="chips" style={{ marginBottom: 16 }}>
        {TAB_LABELS.map(({ key, label }) => (
          <button
            key={key}
            className={'chip' + (tab === key ? ' on' : '')}
            onClick={() => {
              setTab(key);
              setSelected(null);
              setActionMsg('');
              setShowRejectBox(false);
            }}
          >
            {label} ({counts[key]})
          </button>
        ))}
      </div>

      <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
        <input
          ref={searchRef}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search student name, registration number, or phone…"
          style={{ flex: 1, minWidth: 200 }}
        />
        <button type="submit" className="btn o">
          Search
        </button>
        {search && (
          <button
            type="button"
            className="btn o"
            onClick={() => {
              setSearch('');
              fetchMembers(tab, '');
            }}
          >
            Clear
          </button>
        )}
      </form>

      {actionMsg && (
        <div
          className="note w"
          style={{ marginBottom: 12, color: actionMsg.startsWith('✓') ? 'var(--ok)' : 'var(--red)' }}
        >
          {actionMsg}
        </div>
      )}

      {error && (
        <div className="note w" style={{ marginBottom: 12, color: 'var(--red)' }}>
          {error}
        </div>
      )}

      <div
        className="grid"
        style={{ gridTemplateColumns: selected ? 'minmax(250px, 1fr) minmax(300px, 1.3fr)' : '1fr', gap: 16 }}
      >
        <div className="card" style={{ padding: '4px 14px' }}>
          {loading && <p style={{ color: 'var(--slate)', padding: '16px 0', textAlign: 'center' }}>Loading students…</p>}
          {!loading && visibleMembers.length === 0 && (
            <p style={{ color: 'var(--slate)', padding: '16px 0', textAlign: 'center' }}>
              No {tab.toLowerCase()} records found{search.trim() ? ` matching "${search.trim()}"` : ''}.
            </p>
          )}
          {visibleMembers.map((m) => (
            <div
              key={m.id}
              className="row"
              style={
                selected?.id === m.id
                  ? { background: 'var(--sky)', margin: '0 -14px', padding: '9px 14px', cursor: 'pointer' }
                  : { cursor: 'pointer' }
              }
              onClick={() => {
                setSelected(m);
                setShowRejectBox(false);
                setRejectNotes('');
                setActionMsg('');
              }}
            >
              <div>
                <b>{m.fullName}</b>
                <small>
                  {m.christianName && <> · {m.christianName}</>}
                  {m.division && <> · {m.division}</>}
                  {m.registrationNumber && <> · {m.registrationNumber}</>}
                </small>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span className={m.status === 'APPROVED' ? 'tag pub' : m.status === 'REJECTED' ? 'tag dr' : 'tag un'}>
                  {m.status === 'APPROVED' ? 'Approved' : m.status === 'REJECTED' ? 'Declined' : 'Pending'}
                </span>
                <button
                  type="button"
                  className="btn r s"
                  title={`Delete ${m.fullName}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setConfirmDelete(m);
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
          {!loading && total > members.length && (
            <p style={{ color: 'var(--slate)', fontSize: 12, padding: '8px 0' }}>
              Showing {members.length} of {total}
            </p>
          )}
        </div>

        {selected && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div>
                <h3 style={{ marginBottom: 2 }}>{selected.fullName}</h3>
                <small style={{ color: 'var(--slate)' }}>{selected.registrationNumber}</small>
              </div>
              <button className="btn o s" onClick={() => setSelected(null)}>
                Close
              </button>
            </div>

            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 14 }}>
              {[
                ['Christian name', selected.christianName],
                ['Division', selected.division],
                ['Program', selected.registrationType],
                ['Gender', selected.gender],
                ['Age', selected.age],
                ['Birth date (E.C.)', selected.dateOfBirth ? formatEthiopianDate(selected.dateOfBirth) : undefined],
                ['Phone', selected.phoneNumber],
                ['Mother', selected.motherName],
                ['Address', selected.address],
                ['Kebele', selected.kebele],
                ['Confession father', selected.confessionFather],
                ['Confession church', selected.confessionChurch],
                ['Department', selected.preferredDepartment],
                ['Skills', selected.talentSkills],
                ['Emergency contact', selected.emergencyContactName],
                ['Emergency phone', selected.emergencyContactPhone],
              ]
                .filter(([, v]) => v !== undefined && v !== null && v !== '')
                .map(([label, val]) => (
                  <div key={String(label)}>
                    <small style={{ color: 'var(--slate)', textTransform: 'uppercase', fontSize: 11, fontWeight: 600 }}>
                      {label}
                    </small>
                    <br />
                    <span style={{ fontSize: 14 }}>{String(val)}</span>
                  </div>
                ))}
            </div>

            {selected.adminNotes && (
              <div className="note w" style={{ marginBottom: 12 }}>
                <b>Notes:</b> {selected.adminNotes}
              </div>
            )}

            {selected.status === 'PENDING' && (
              <>
                {showRejectBox && (
                  <div style={{ marginBottom: 10 }}>
                    <label>Reason for declining (optional)</label>
                    <textarea
                      value={rejectNotes}
                      onChange={(e) => setRejectNotes(e.target.value)}
                      rows={3}
                      placeholder="Write a helpful note…"
                    />
                  </div>
                )}
                <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                  <button className="btn g" disabled={actionLoading} onClick={() => handleApprove(selected)}>
                    {actionLoading ? 'Saving…' : 'Approve Student'}
                  </button>
                  <button className="btn r" disabled={actionLoading} onClick={() => handleReject(selected)}>
                    {showRejectBox ? (actionLoading ? 'Saving…' : 'Confirm Decline') : 'Decline'}
                  </button>
                  {showRejectBox && (
                    <button
                      className="btn o"
                      onClick={() => {
                        setShowRejectBox(false);
                        setRejectNotes('');
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </>
            )}

            <div
              style={{
                marginTop: 14,
                paddingTop: 12,
                borderTop: '1px solid var(--line)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <small style={{ color: 'var(--slate)' }}>
                Deleting permanently removes this student and their portal access.
              </small>
              <button
                type="button"
                className="btn r s"
                disabled={actionLoading}
                onClick={() => setConfirmDelete(selected)}
              >
                Delete Student
              </button>
            </div>
          </div>
        )}
      </div>

      {confirmDelete && (
        <div className="modal on" role="dialog" aria-modal="true" onClick={() => !actionLoading && setConfirmDelete(null)}>
          <div className="card" style={{ maxWidth: 440, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ color: 'var(--red)' }}>Delete Student Record?</h3>
            <p style={{ color: 'var(--slate)', marginTop: 8, fontSize: 13.5, lineHeight: 1.55 }}>
              Are you sure you want to permanently delete <b>{confirmDelete.fullName}</b>{' '}
              {confirmDelete.registrationNumber ? `(${confirmDelete.registrationNumber})` : ''}?
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 18 }}>
              <button type="button" className="btn o" disabled={actionLoading} onClick={() => setConfirmDelete(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn r"
                disabled={actionLoading}
                onClick={() => handleDeleteMember(confirmDelete)}
              >
                {actionLoading ? 'Deleting…' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Main AdminDashboardShell
   ══════════════════════════════════════════════════════════════════════════*/
export function AdminDashboardShell({ pageSlug }: AdminDashboardShellProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Session & role
  const [userName, setUserName] = useState<string>('Administrator');
  const [userEmail, setUserEmail] = useState<string>('');
  const [isSuper, setIsSuper] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<ViewKey>('ov');
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Quick-open create modal signals per content section
  const [createSignals, setCreateSignals] = useState<Record<string, number>>({});

  // Global toast notification
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);
  const showToast = useCallback((text: string, isError = false) => {
    setToast({ text, isError });
    window.setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 3600);
  }, []);

  // Confirmation Modal state
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [modalTitle, setModalTitle] = useState<string>('Confirm');
  const [modalPrompt, setModalPrompt] = useState<string>('');
  const [modalOkLabel, setModalOkLabel] = useState<string>('Confirm');
  const [modalAction, setModalAction] = useState<(() => void) | null>(null);

  // Real database stats
  const [stats, setStats] = useState<DashboardStats>({
    announcementsCount: 0,
    eventsCount: 0,
    reportsCount: 0,
    mezmurCount: 0,
    teachingsCount: 0,
    schedulesCount: 0,
    teachersCount: 0,
    galleryPhotosCount: 0,
    unreadMessagesCount: 0,
    recentActivities: [],
  });
  const [memberStats, setMemberStats] = useState<MemberStats>({
    total: 0,
    approved: 0,
    pending: 0,
    rejected: 0,
    divisions: { children: 0, intermediate: 0, youth: 0 },
    types: { shortTerm: 0, longTerm: 0 },
    genders: { male: 0, female: 0 },
  });

  // Real attendance summary
  const [attendanceSummary, setAttendanceSummary] = useState<AttendanceSummaryData | null>(null);

  // Super Admin: Administrators & Teachers
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState<boolean>(false);
  const [showAddAdminModal, setShowAddAdminModal] = useState<boolean>(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminUserRecord | null>(null);
  const [adminFormName, setAdminFormName] = useState<string>('');
  const [adminFormEmail, setAdminFormEmail] = useState<string>('');
  const [adminFormPassword, setAdminFormPassword] = useState<string>('');
  const [adminFormRole, setAdminFormRole] = useState<string>('ADMIN');
  const [adminError, setAdminError] = useState<string>('');
  const [adminSaving, setAdminSaving] = useState<boolean>(false);

  const [attendanceStaff, setAttendanceStaff] = useState<
    Array<{
      id: string;
      name: string;
      role: string;
      email: string;
      authorized: boolean;
      assignedClasses: string;
    }>
  >([]);

  // Contact Messages
  const [contactMessages, setContactMessages] = useState<ContactMessageRecord[]>([]);
  const [messagesFilter, setMessagesFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [unreadMessagesCount, setUnreadMessagesCount] = useState<number>(0);
  const [loadingMessages, setLoadingMessages] = useState<boolean>(false);

  // Roles & Permissions (Super Admin)
  const ROLE_PERM_LABELS = [
    'View',
    'Create',
    'Edit',
    'Delete',
    'Publish',
    'Members',
    'Content',
    'Media',
    'Pages',
    'Messages',
    'Users',
  ];
  const [rolesList, setRolesList] = useState<CmsRole[]>(DEFAULT_CMS_ROLES);
  const [showNewRoleModal, setShowNewRoleModal] = useState<boolean>(false);
  const [newRoleName, setNewRoleName] = useState<string>('');
  const [newRoleDesc, setNewRoleDesc] = useState<string>('');
  const [newRolePerms, setNewRolePerms] = useState<number[]>([1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0]);
  const [roleError, setRoleError] = useState<string>('');
  const [roleSaving, setRoleSaving] = useState<boolean>(false);

  // Platform Settings (Super Admin)
  const [platformSettings, setPlatformSettings] = useState<CmsSettings>(DEFAULT_CMS_SETTINGS);
  const [settingsSaving, setSettingsSaving] = useState<boolean>(false);
  const [settingsMsg, setSettingsMsg] = useState<string>('');
  const [uploadingBrandAsset, setUploadingBrandAsset] = useState<'logo' | 'favicon' | null>(null);

  // Audit Log (Super Admin)
  const [auditLogs, setAuditLogs] = useState<CmsAuditEntry[]>([]);
  const [auditFilter, setAuditFilter] = useState<string>('All');

  // Student Portal Notices
  const [adminNotices, setAdminNotices] = useState<
    Array<{
      id: string;
      title: string;
      content: string;
      category: string;
      priority: string;
      targetDivision?: string | null;
      targetClass?: string | null;
      createdAt: string;
      createdBy?: { name: string } | null;
    }>
  >([]);
  const [loadingNotices, setLoadingNotices] = useState<boolean>(false);
  const [noticeTitle, setNoticeTitle] = useState<string>('');
  const [noticeContent, setNoticeContent] = useState<string>('');
  const [noticeCategory, setNoticeCategory] = useState<string>('General');
  const [noticePriority, setNoticePriority] = useState<string>('NORMAL');
  const [noticeDivision, setNoticeDivision] = useState<string>('ALL');
  const [noticeClass, setNoticeClass] = useState<string>('');
  const [noticeSaving, setNoticeSaving] = useState<boolean>(false);
  const [noticeMsg, setNoticeMsg] = useState<string>('');

  // Quick Top Search
  const [globalSearchOpen, setGlobalSearchOpen] = useState<boolean>(false);
  const [globalMemberHits, setGlobalMemberHits] = useState<RegMember[]>([]);
  const globalSearchWrapRef = useRef<HTMLDivElement>(null);

  // My Account Password Change
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState('');

  const loadAdminData = useCallback(async () => {
    const session = getSession();
    if (!session || session.role !== 'admin' || !session.accessToken) return;
    const isSuperRole = session.user?.backendRole === 'SUPER_ADMIN';

    try {
      const [dashStats, memStats] = await Promise.all([
        fetchDashboardStats().catch(() => null),
        fetchMembersStats().catch(() => null),
      ]);
      if (dashStats) setStats(dashStats);
      if (memStats) setMemberStats(memStats);
    } catch {
      // Ignore stats error gracefully
    }

    if (isSuperRole) {
      try {
        setLoadingAdmins(true);
        const adminsRes = await fetchAdminUsers();
        if (adminsRes?.users) {
          setAdminUsers(adminsRes.users);
          setAttendanceStaff(
            adminsRes.users.map((a) => ({
              id: a.id,
              name: a.name,
              role: a.role === 'SUPER_ADMIN' ? 'Super Admin' : a.role === 'EDITOR' ? 'Teacher / Editor' : 'Website Admin',
              email: a.email,
              authorized: typeof a.canTakeAttendance === 'boolean' ? a.canTakeAttendance : a.isActive,
              assignedClasses:
                a.assignedClasses ||
                (a.role === 'SUPER_ADMIN'
                  ? 'All Divisions & Classes'
                  : a.role === 'ADMIN'
                  ? 'Sunday School & Choir'
                  : 'Assigned Class'),
            }))
          );
        }
      } catch {
        // Ignore if not permitted
      } finally {
        setLoadingAdmins(false);
      }

      fetchCmsRoles().then(setRolesList).catch(() => {});
      fetchCmsSettings().then(setPlatformSettings).catch(() => {});
      fetchCmsAuditLogs().then(setAuditLogs).catch(() => {});
    }
  }, []);

  const loadContactMessages = useCallback(async () => {
    const session = getSession();
    if (!session || session.role !== 'admin' || !session.accessToken) return;
    setLoadingMessages(true);
    try {
      const res = await fetchAdminContactMessages({
        isRead: messagesFilter === 'unread' ? false : messagesFilter === 'read' ? true : undefined,
      });
      setContactMessages(res.messages);
      setUnreadMessagesCount(res.unreadCount);
    } catch {
      // graceful fallback
    } finally {
      setLoadingMessages(false);
    }
  }, [messagesFilter]);

  const loadAdminNotices = useCallback(async () => {
    const session = getSession();
    if (!session || session.role !== 'admin' || !session.accessToken) return;
    setLoadingNotices(true);
    try {
      const r = await fetch(`${API}/api/admin/notices`, {
        headers: { Authorization: `Bearer ${session.accessToken}` },
      });
      const json = await r.json().catch(() => ({}));
      if (r.ok && Array.isArray(json.data)) {
        setAdminNotices(json.data);
      }
    } catch {
      // ignore
    } finally {
      setLoadingNotices(false);
    }
  }, []);

  // Initialize session & role guard
  useEffect(() => {
    const session = getSession();
    if (!session || session.role !== 'admin') {
      router.push('/login?next=/admin');
      return;
    }
    if (session?.user) {
      if (session.user.name) setUserName(session.user.name);
      if (session.user.email) setUserEmail(session.user.email);
      const isSuperUser = session.user.backendRole === 'SUPER_ADMIN';
      setIsSuper(isSuperUser);
      if (!pageSlug) {
        const qv = searchParams ? (searchParams.get('view') as ViewKey) : null;
        if (qv) {
          if (qv === 'pov' || (!isSuperUser && SUPER_ONLY_VIEWS.includes(qv))) {
            setActiveView('ov');
          } else {
            setActiveView(qv);
          }
        } else {
          setActiveView('ov');
        }
      }
    }
  }, [router, pageSlug, searchParams]);

  useEffect(() => {
    if (!isSuper && SUPER_ONLY_VIEWS.includes(activeView)) {
      setActiveView('ov');
    }
  }, [isSuper, activeView]);

  useEffect(() => {
    const session = getSession();
    if (session && session.role === 'admin' && session.accessToken) {
      loadAdminData();
      loadContactMessages();
      if (activeView === 'not') loadAdminNotices();
      if (activeView === 'att') fetchAttendanceSummary().then(setAttendanceSummary).catch(() => {});
    }
  }, [activeView, loadAdminData, loadContactMessages, loadAdminNotices]);

  // Global top search
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setGlobalMemberHits([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      try {
        const session = getSession();
        if (!session?.accessToken) return;
        const r = await fetch(`${API}/api/admin/members?search=${encodeURIComponent(q)}&limit=8`, {
          headers: { Authorization: `Bearer ${session.accessToken}` },
        });
        const json = await r.json().catch(() => ({}));
        if (r.ok && Array.isArray(json.data)) setGlobalMemberHits(json.data);
      } catch {
        // ignore
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (globalSearchWrapRef.current && !globalSearchWrapRef.current.contains(e.target as Node)) {
        setGlobalSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const ask = (title: string, prompt: string, action?: () => void, okLabel = 'Confirm') => {
    setModalTitle(title);
    setModalPrompt(prompt);
    setModalOkLabel(okLabel);
    setModalAction(() => action || null);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setModalAction(null);
  };

  const confirmModal = () => {
    if (modalAction) modalAction();
    closeModal();
  };

  const navigateTo = (view: DashboardNavTarget, openNew = false) => {
    if (!isSuper && SUPER_ONLY_VIEWS.includes(view as ViewKey)) {
      setActiveView('ov');
      showToast('Super Administrator access is required for that section.', true);
      return;
    }
    setActiveView(view as ViewKey);
    setMobileOpen(false);
    if (openNew) {
      if (view === 'adm') {
        setEditingAdmin(null);
        setAdminFormName('');
        setAdminFormEmail('');
        setAdminFormPassword('');
        setAdminFormRole('ADMIN');
        setAdminError('');
        setShowAddAdminModal(true);
      } else {
        setCreateSignals((prev) => ({ ...prev, [view]: (prev[view] || 0) + 1 }));
      }
    }
    if (pageSlug) {
      router.push(`/admin?view=${view}`);
    }
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    clearSession();
    router.push('/login');
  };

  const handlePublishNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeContent.trim()) {
      setNoticeMsg('Please enter both a title and a message.');
      return;
    }
    setNoticeSaving(true);
    setNoticeMsg('');
    try {
      const session = getSession();
      const r = await fetch(`${API}/api/admin/notices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.accessToken ?? ''}`,
        },
        body: JSON.stringify({
          title: noticeTitle.trim(),
          content: noticeContent.trim(),
          category: noticeCategory,
          priority: noticePriority,
          targetDivision: noticeDivision === 'ALL' ? null : noticeDivision,
          targetClass: noticeClass.trim() || null,
        }),
      });
      const json = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(json?.message || 'Failed to send notice');
      setNoticeTitle('');
      setNoticeContent('');
      setNoticeClass('');
      setNoticeDivision('ALL');
      setNoticeMsg('Notice sent to Student Portals!');
      showToast('Student notice sent successfully.');
      await loadAdminNotices();
    } catch (err: any) {
      setNoticeMsg(err?.message || 'Failed to send notice');
    } finally {
      setNoticeSaving(false);
    }
  };

  const handleDeleteNotice = (id: string, title: string) => {
    ask(
      'Delete Student Notice',
      `Are you sure you want to remove "${title}" from Student Portals?`,
      async () => {
        const session = getSession();
        await fetch(`${API}/api/admin/notices/${id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${session?.accessToken ?? ''}` },
        }).catch(() => {});
        setAdminNotices((prev) => prev.filter((n) => n.id !== id));
        showToast('Student notice deleted.');
      },
      'Delete Notice'
    );
  };

  const openAddAdmin = () => {
    setEditingAdmin(null);
    setAdminFormName('');
    setAdminFormEmail('');
    setAdminFormPassword('');
    setAdminFormRole('ADMIN');
    setAdminError('');
    setShowAddAdminModal(true);
  };

  const openEditAdmin = (u: AdminUserRecord) => {
    setEditingAdmin(u);
    setAdminFormName(u.name);
    setAdminFormEmail(u.email);
    setAdminFormPassword('');
    setAdminFormRole(u.role);
    setAdminError('');
    setShowAddAdminModal(true);
  };

  const handleSaveAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminFormName.trim()) {
      setAdminError('Please enter a full name.');
      return;
    }
    if (!editingAdmin && !adminFormEmail.trim()) {
      setAdminError('Please enter an email address.');
      return;
    }
    if (!editingAdmin && adminFormPassword && adminFormPassword.length < 8) {
      setAdminError('Password must be at least 8 characters long.');
      return;
    }
    setAdminSaving(true);
    setAdminError('');
    try {
      if (editingAdmin) {
        await updateAdminUser(editingAdmin.id, {
          name: adminFormName.trim(),
          role: adminFormRole,
        });
        showToast(`Updated ${adminFormName.trim()}'s account.`);
      } else {
        await createAdminUser({
          name: adminFormName.trim(),
          email: adminFormEmail.trim(),
          password: adminFormPassword.trim() || undefined,
          role: adminFormRole,
        });
        showToast(`Added ${adminFormName.trim()} to the team!`);
      }
      setShowAddAdminModal(false);
      setEditingAdmin(null);
      await loadAdminData();
    } catch (err: any) {
      setAdminError(err?.response?.data?.message || err?.message || 'Could not save account');
    } finally {
      setAdminSaving(false);
    }
  };

  const handleToggleAdminActive = (u: AdminUserRecord) => {
    const nextActive = !u.isActive;
    ask(
      nextActive ? 'Reactivate Account' : 'Pause Account',
      nextActive
        ? `Allow ${u.name} to sign back into the dashboard?`
        : `Pause access for ${u.name}? They will not be able to sign in until reactivated.`,
      async () => {
        try {
          await updateAdminUser(u.id, { isActive: nextActive });
          setAdminUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, isActive: nextActive } : x)));
          showToast(nextActive ? `${u.name} is now active.` : `${u.name} has been paused.`);
        } catch (err: any) {
          showToast(err?.response?.data?.message || 'Could not update status', true);
        }
      }
    );
  };

  const handleDeleteAdmin = (id: string, name: string) => {
    ask(
      'Remove Administrator',
      `Are you sure you want to permanently remove "${name}"? This cannot be undone.`,
      async () => {
        try {
          await deleteAdminUser(id);
          setAdminUsers((prev) => prev.filter((a) => a.id !== id));
          showToast(`Removed ${name} from administrators.`);
        } catch (err: any) {
          showToast(err?.response?.data?.message || 'Failed to delete administrator', true);
        }
      },
      'Yes, Remove'
    );
  };

  const toggleAttendancePermission = (id: string) => {
    const target = attendanceStaff.find((s) => s.id === id);
    if (!target) return;
    const nextAuth = !target.authorized;
    ask(
      nextAuth ? 'Allow Attendance Access' : 'Remove Attendance Access',
      nextAuth
        ? `Allow ${target.name} to take student attendance roll calls?`
        : `Remove attendance permission from ${target.name}?`,
      async () => {
        setAttendanceStaff((curr) => curr.map((item) => (item.id === id ? { ...item, authorized: nextAuth } : item)));
        try {
          await updateAdminUser(id, { canTakeAttendance: nextAuth } as any);
          showToast(nextAuth ? `${target.name} can now take attendance.` : `Removed attendance access for ${target.name}.`);
        } catch {
          showToast('Could not update permission on server.', true);
        }
      }
    );
  };

  const handleCreateCustomRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newRoleName.trim();
    if (!trimmed) {
      setRoleError('Please enter a role name.');
      return;
    }
    setRoleSaving(true);
    setRoleError('');
    try {
      const created = await createCmsRole({
        name: trimmed,
        description: newRoleDesc.trim(),
        perms: newRolePerms,
      });
      setRolesList((prev) => [...prev.filter((r) => r.id !== created.id), created]);
      setShowNewRoleModal(false);
      setNewRoleName('');
      setNewRoleDesc('');
      showToast(`Created role "${created.name}".`);
    } catch (err: any) {
      setRoleError(err?.message || 'Failed to add role');
    } finally {
      setRoleSaving(false);
    }
  };

  const handleToggleRolePerm = async (role: CmsRole, pIdx: number) => {
    if (role.locked) return;
    const nextPerms = role.perms.map((v, i) => (i === pIdx ? (v ? 0 : 1) : v));
    setRolesList((prev) => prev.map((r) => (r.id === role.id ? { ...r, perms: nextPerms } : r)));
    await updateCmsRole(role.id, { perms: nextPerms });
    showToast(`Updated permissions for ${role.name}.`);
  };

  const handleDeleteCustomRole = (role: CmsRole) => {
    if (role.locked) return;
    ask('Delete Role', `Delete the custom role "${role.name}"?`, async () => {
      await deleteCmsRole(role.id);
      setRolesList((prev) => prev.filter((r) => r.id !== role.id));
      showToast(`Deleted role "${role.name}".`);
    }, 'Delete Role');
  };

  const handleSavePlatformSettings = async () => {
    setSettingsSaving(true);
    setSettingsMsg('');
    try {
      await saveCmsSettings(platformSettings);
      notifyLogoChanged();
      setSettingsMsg('Settings saved and updated on the public website.');
      showToast('Website settings saved!');
    } catch (err: any) {
      setSettingsMsg(err?.message || 'Failed to save settings');
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleUploadBrandAsset = async (kind: 'logo' | 'favicon', file: File | null) => {
    if (!file) return;
    setUploadingBrandAsset(kind);
    setSettingsMsg('');
    try {
      const up = await uploadCmsFile(file);
      const updated = {
        ...platformSettings,
        ...(kind === 'logo' ? { logoUrl: up.url } : { faviconUrl: up.url }),
      };
      setPlatformSettings(updated);
      await saveCmsSettings(updated);
      notifyLogoChanged();
      showToast(`${kind === 'logo' ? 'Website logo' : 'Favicon'} updated!`);
    } catch (err: any) {
      setSettingsMsg(err?.message || 'Upload failed');
    } finally {
      setUploadingBrandAsset(null);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg('');
    if (!curPw) {
      setPwMsg('Please enter your current password.');
      return;
    }
    if (newPw.length < 8) {
      setPwMsg('New password must be at least 8 characters long.');
      return;
    }
    if (newPw !== confirmPw) {
      setPwMsg('New password and confirmation do not match.');
      return;
    }
    setPwSaving(true);
    try {
      const msg = await changeAdminPassword(curPw, newPw);
      setCurPw('');
      setNewPw('');
      setConfirmPw('');
      setPwMsg('Password updated successfully!');
      showToast(msg);
    } catch (err: any) {
      setPwMsg(err?.response?.data?.message || err?.message || 'Could not update password.');
    } finally {
      setPwSaving(false);
    }
  };

  const isDirectAccessDenied = Boolean(!isSuper && (pageSlug === 'shared' || pageSlug === 'acc'));
  const hasNotifications = memberStats.pending > 0 || unreadMessagesCount > 0;

  return (
    <div className={`admin-layout ${isSuper ? 'super' : ''} ${collapsed ? 'col' : ''}`}>
      {/* Mobile Sidebar Backdrop */}
      <div
        className={`mob-backdrop ${mobileOpen ? 'on' : ''}`}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      {/* ── Single Clean Sidebar ───────────────────────────────────────── */}
      <aside id="side" className={mobileOpen ? 'open' : ''}>
        <Link href="/" className="logo" title="Visit public website">
          <b className="am">አ</b>
          <div>
            <span>Abune Media</span>
            <small>{isSuper ? 'SUPER ADMIN' : 'ADMIN PANEL'}</small>
          </div>
        </Link>

        <div className="badge">{isSuper ? 'Super Admin' : 'Admin'}</div>

        <nav style={{ flex: 1 }}>
          {NAV_STRUCTURE.map((item, idx) => {
            if ('type' in item && item.type === 'G') {
              if (item.superOnly && !isSuper) return null;
              return (
                <div key={`grp-${idx}`} className="grp">
                  {item.title}
                </div>
              );
            }

            const navItem = item as NavItem;
            if (navItem.superOnly && !isSuper) return null;

            const isCurrent = pageSlug
              ? navItem.id === 'pages' || navItem.slug === pageSlug
              : activeView === navItem.viewKey;

            const displayBadge =
              navItem.id === 'msg' && unreadMessagesCount > 0
                ? String(unreadMessagesCount)
                : navItem.id === 'reg' && memberStats.pending > 0
                ? String(memberStats.pending)
                : undefined;

            return (
              <Link
                key={navItem.id}
                href={navItem.href}
                className={`nav-btn ${isCurrent ? 'on' : ''}`}
                title={navItem.label}
                onClick={() => {
                  setMobileOpen(false);
                  if (navItem.viewKey && !pageSlug) {
                    setActiveView(navItem.viewKey);
                  }
                }}
              >
                <u style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  <NavSvgIcon kind={navItem.icon} />
                </u>
                <span>{navItem.label}</span>
                {displayBadge && <i>{displayBadge}</i>}
              </Link>
            );
          })}
        </nav>

        <div style={{ marginTop: 'auto', paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.12)' }}>
          <Link href="/" className="nav-btn" style={{ fontSize: 13, color: '#e3eef8', marginBottom: 4 }} target="_blank">
            <u style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <NavSvgIcon kind="pages" />
            </u>
            <span>View Public Website</span>
            <em>↗</em>
          </Link>
          <button
            type="button"
            className="nav-btn"
            style={{ fontSize: 13, color: '#f8dcdc' }}
            onClick={() => ask('Sign Out', 'Are you sure you want to log out of the dashboard?', handleLogout, 'Sign Out')}
          >
            <u style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg className="w-[17px] h-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </u>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ── Main Content Workspace ─────────────────────────────────────── */}
      <main>
        <header>
          <button
            type="button"
            className="ib mob"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Open menu"
          >
            ☰
          </button>

          <button
            type="button"
            className="ib desk-only"
            onClick={() => setCollapsed(!collapsed)}
            title="Show or hide sidebar labels"
            aria-label="Toggle sidebar collapse"
          >
            {collapsed ? '⇥' : '⇤'}
          </button>

          {/* Simple Quick Find */}
          <div ref={globalSearchWrapRef} style={{ position: 'relative', flex: 1, maxWidth: 360 }}>
            <input
              className="search"
              style={{ width: '100%', maxWidth: '100%' }}
              placeholder="Find a section or student…"
              value={searchQuery}
              onFocus={() => setGlobalSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setGlobalSearchOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setGlobalSearchOpen(false);
              }}
              aria-label="Find a section or student"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setGlobalMemberHits([]);
                }}
                style={{
                  position: 'absolute',
                  right: 8,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 0,
                  background: 'transparent',
                  cursor: 'pointer',
                  color: 'var(--slate)',
                  fontSize: 13,
                }}
                aria-label="Clear search"
              >
                ✕
              </button>
            )}

            {globalSearchOpen && searchQuery.trim().length > 0 && (() => {
              const q = searchQuery.trim().toLowerCase();
              const navMatches = NAV_STRUCTURE.filter(
                (item): item is NavItem =>
                  !('type' in item) && (!item.superOnly || isSuper) && item.label.toLowerCase().includes(q)
              );
              return (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: 0,
                    right: 0,
                    maxHeight: 360,
                    overflowY: 'auto',
                    background: '#fff',
                    border: '1px solid var(--line)',
                    borderRadius: 12,
                    boxShadow: '0 12px 32px rgba(8,32,82,0.16)',
                    zIndex: 60,
                    padding: 8,
                  }}
                >
                  {navMatches.length > 0 && (
                    <div style={{ marginBottom: 6 }}>
                      <small style={{ color: 'var(--slate)', fontWeight: 700, fontSize: 10, padding: '4px 8px', display: 'block', textTransform: 'uppercase' }}>
                        Sections
                      </small>
                      {navMatches.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setGlobalSearchOpen(false);
                            setSearchQuery('');
                            if (m.viewKey) navigateTo(m.viewKey as DashboardNavTarget);
                            else router.push(m.href);
                          }}
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            padding: '8px 10px',
                            borderRadius: 8,
                            border: 0,
                            background: 'transparent',
                            cursor: 'pointer',
                            display: 'flex',
                            gap: 8,
                            alignItems: 'center',
                            fontSize: 13,
                            color: 'var(--navy)',
                          }}
                        >
                          <NavSvgIcon kind={m.icon} />
                          <b>{m.label}</b>
                        </button>
                      ))}
                    </div>
                  )}

                  {globalMemberHits.length > 0 && (
                    <div>
                      <small style={{ color: 'var(--slate)', fontWeight: 700, fontSize: 10, padding: '4px 8px', display: 'block', textTransform: 'uppercase' }}>
                        Students
                      </small>
                      {globalMemberHits.map((mem) => (
                        <button
                          key={mem.id}
                          type="button"
                          onClick={() => {
                            setGlobalSearchOpen(false);
                            setSearchQuery('');
                            navigateTo(mem.status === 'APPROVED' ? 'mem' : 'reg');
                          }}
                          style={{
                            width: '100%',
                            textAlign: 'left',
                            padding: '8px 10px',
                            borderRadius: 8,
                            border: 0,
                            background: 'transparent',
                            cursor: 'pointer',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: 13,
                            color: 'var(--navy)',
                          }}
                        >
                          <span>
                            <b>{mem.fullName}</b>
                            <small style={{ color: 'var(--slate)' }}> · {mem.registrationNumber}</small>
                          </span>
                          <span className={`tag ${mem.status === 'APPROVED' ? 'pub' : mem.status === 'REJECTED' ? 'dr' : 'un'}`}>
                            {mem.status}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {navMatches.length === 0 && globalMemberHits.length === 0 && (
                    <div style={{ padding: 14, textAlign: 'center', color: 'var(--slate)', fontSize: 13 }}>
                      No matching sections or students for “{searchQuery}”.
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          <div className={`hdr-role-badge ${isSuper ? 'super' : 'admin'}`}>
            <span>{isSuper ? 'Super Admin' : 'Admin'}</span>
          </div>

          {/* Live Notifications */}
          <button
            type="button"
            className={`bell ${hasNotifications ? 'has-dot' : ''}`}
            title="Check pending items"
            aria-label="Notifications"
            onClick={() => {
              const lines: string[] = [];
              if (memberStats.pending > 0) {
                lines.push(`${memberStats.pending} student registration${memberStats.pending === 1 ? '' : 's'} waiting for review.`);
              }
              if (unreadMessagesCount > 0) {
                lines.push(`${unreadMessagesCount} unread contact message${unreadMessagesCount === 1 ? '' : 's'}.`);
              }
              ask(
                'Pending Tasks',
                lines.length > 0
                  ? lines.join(' ')
                  : 'All caught up! There are no pending student registrations or unread messages right now.',
                () => {
                  if (memberStats.pending > 0) navigateTo('reg');
                  else if (unreadMessagesCount > 0) navigateTo('msg');
                },
                memberStats.pending > 0 ? 'Review Registrations' : unreadMessagesCount > 0 ? 'Open Messages' : 'OK'
              );
            }}
          >
            <NavSvgIcon kind="not" />
          </button>

          <button
            type="button"
            className="av"
            title={`${userName} (${isSuper ? 'Super Admin' : 'Admin'})`}
            onClick={() => navigateTo('myacc')}
            style={{ border: 0, cursor: 'pointer' }}
          >
            {userName.charAt(0).toUpperCase()}
          </button>
        </header>

        <div className="pad">
          {pageSlug ? (
            isDirectAccessDenied ? (
              <div style={{ padding: '24px 0' }}>
                <div className="card" style={{ padding: 24, borderLeft: '4px solid var(--red)' }}>
                  <h2 style={{ color: 'var(--red)', marginBottom: 8 }}>Super Admin Access Required</h2>
                  <p style={{ marginBottom: 16 }}>
                    Only a Super Admin can edit website-wide header/footer settings or manage page permissions.
                  </p>
                  <Link href="/admin" className="btn o">
                    ← Back to Dashboard
                  </Link>
                </div>
              </div>
            ) : (
              <PublicPageEditor pageSlug={pageSlug} isSuper={isSuper} />
            )
          ) : (
            <>
              {/* 1. UNIFIED SIMPLE DASHBOARD */}
              {(activeView === 'ov' || activeView === 'pov') && (
                <DashboardOverview
                  userName={userName}
                  isSuper={isSuper}
                  stats={stats}
                  memberStats={memberStats}
                  unreadMessagesCount={unreadMessagesCount}
                  auditLogs={auditLogs}
                  onNavigate={navigateTo}
                />
              )}

              {/* 2. EASY CONTENT MANAGERS */}
              {activeView === 'c-ann' && (
                <SimpleContentManager
                  kind="announcements"
                  openCreateSignal={createSignals['c-ann'] || 0}
                  onDataChanged={loadAdminData}
                  onNotify={showToast}
                />
              )}
              {activeView === 'c-evt' && (
                <SimpleContentManager
                  kind="events"
                  openCreateSignal={createSignals['c-evt'] || 0}
                  onDataChanged={loadAdminData}
                  onNotify={showToast}
                />
              )}
              {activeView === 'c-rep' && (
                <SimpleContentManager
                  kind="reports"
                  openCreateSignal={createSignals['c-rep'] || 0}
                  onDataChanged={loadAdminData}
                  onNotify={showToast}
                />
              )}
              {activeView === 'c-tch' && (
                <SimpleContentManager
                  kind="teachings"
                  openCreateSignal={createSignals['c-tch'] || 0}
                  onDataChanged={loadAdminData}
                  onNotify={showToast}
                />
              )}
              {activeView === 'c-mez' && (
                <SimpleContentManager
                  kind="mezmur"
                  openCreateSignal={createSignals['c-mez'] || 0}
                  onDataChanged={loadAdminData}
                  onNotify={showToast}
                />
              )}
              {activeView === 'c-gal' && (
                <SimpleGalleryManager
                  openUploadSignal={createSignals['c-gal'] || 0}
                  onDataChanged={loadAdminData}
                  onNotify={showToast}
                />
              )}

              {/* 3. WEBSITE PAGES HUB (Simple card links to PublicPageEditor) */}
              {activeView === 'pages' && (
                <div>
                  <div className="top-heading">
                    <div>
                      <h1>Website Pages</h1>
                      <p>Choose any public website page to edit its headline, photos, or stories.</p>
                    </div>
                  </div>
                  <div className="simple-pages-grid">
                    {[
                      { slug: 'home', title: 'Home Page', desc: 'Hero banner photos/video, welcome text, and homepage highlights.' },
                      { slug: 'about', title: 'About Us', desc: 'Church mission, parish story, and legacy portrait.' },
                      { slug: 'abune-diskoros', title: 'Abune Diskoros Story', desc: 'Biography text, photo gallery, and video tributes.' },
                      { slug: 'announcements', title: 'Announcements Header', desc: 'Page title, subtitle, and hero photo for Announcements.' },
                      { slug: 'events', title: 'Events Header', desc: 'Banner photo and welcome copy for Events.' },
                      { slug: 'reports', title: 'Reports Header', desc: 'Headline, description, and hero banner for Reports.' },
                      { slug: 'teachings', title: 'Teachings Header', desc: 'Page banner and learning materials text.' },
                      { slug: 'mezmur', title: 'Mezmur Header', desc: 'Sacred hymn archive introduction text.' },
                      { slug: 'gallery', title: 'Gallery Header', desc: 'Photo gallery title and cover banner.' },
                      { slug: 'contact', title: 'Contact Page', desc: 'Parish address, phone numbers, map, and hours.' },
                      ...(isSuper
                        ? [
                            { slug: 'shared', title: 'Header, Footer & Top Bar', desc: 'Navigation menu links, site-wide footer text, and urgent top bar.' },
                          ]
                        : []),
                    ].map((pg) => (
                      <div key={pg.slug} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
                        <div>
                          <h3 style={{ marginBottom: 6 }}>{pg.title}</h3>
                          <p style={{ color: 'var(--slate)', fontSize: 13.5, lineHeight: 1.5 }}>{pg.desc}</p>
                        </div>
                        <Link href={`/admin/pages/${pg.slug}`} className="btn o" style={{ justifyContent: 'center' }}>
                          Edit Page →
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. STUDENT REGISTRATIONS & MEMBERS */}
              {activeView === 'reg' && <RegistrationsPanel defaultTab="PENDING" onMemberDeleted={loadAdminData} />}
              {activeView === 'mem' && <RegistrationsPanel defaultTab="APPROVED" onMemberDeleted={loadAdminData} />}

              {/* 5. ATTENDANCE */}
              {activeView === 'att' && (
                <div>
                  <div className="top-heading">
                    <div>
                      <h1>Attendance</h1>
                      <p>View recent Sunday school &amp; choir roll-call sessions or record today’s attendance.</p>
                    </div>
                    <Link href="/attendance" className="btn g" style={{ textDecoration: 'none' }}>
                      Take Attendance ↗
                    </Link>
                  </div>

                  <div className="grid g3">
                    <div className="card stat w">
                      <small>Recorded Sessions</small>
                      <b>{attendanceSummary?.totalSessions ?? 0}</b>
                    </div>
                    <div className="card stat">
                      <small>Average Attendance</small>
                      <b style={{ color: 'var(--ok)' }}>{Math.round(attendanceSummary?.averageRate ?? 0)}%</b>
                    </div>
                    <div className="card stat">
                      <small>Active Teachers</small>
                      <b>{stats.teachersCount ?? 0}</b>
                    </div>
                  </div>

                  <div className="card wrap" style={{ marginTop: 16 }}>
                    <h3 style={{ marginBottom: 10 }}>Recent Roll Calls</h3>
                    {!attendanceSummary || attendanceSummary.recentSessions.length === 0 ? (
                      <div className="simple-empty-box">
                        No roll-call sessions recorded yet. Click <b>Take Attendance</b> above to record one.
                      </div>
                    ) : (
                      <table>
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Class</th>
                            <th>Type</th>
                            <th>Recorded By</th>
                            <th>Students Marked</th>
                          </tr>
                        </thead>
                        <tbody>
                          {attendanceSummary.recentSessions.map((sess) => (
                            <tr key={sess.id} className="hv">
                              <td><b>{new Date(sess.date).toLocaleDateString()}</b></td>
                              <td>{sess.className}</td>
                              <td>{sess.sessionType}</td>
                              <td>{typeof sess.recordedBy === 'string' ? sess.recordedBy : sess.recordedBy?.name || 'Teacher'}</td>
                              <td>{sess.totalStudents ?? sess._count?.records ?? 0}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              )}

              {/* 6. CONTACT MESSAGES */}
              {activeView === 'msg' && (
                <div>
                  <div className="top-heading">
                    <div>
                      <h1>Contact Messages</h1>
                      <p>Questions and prayer requests sent from the public Contact page.</p>
                    </div>
                  </div>

                  <div className="chips">
                    <button
                      type="button"
                      className={`chip ${messagesFilter === 'all' ? 'on' : ''}`}
                      onClick={() => setMessagesFilter('all')}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      className={`chip ${messagesFilter === 'unread' ? 'on' : ''}`}
                      onClick={() => setMessagesFilter('unread')}
                    >
                      Unread ({unreadMessagesCount})
                    </button>
                    <button
                      type="button"
                      className={`chip ${messagesFilter === 'read' ? 'on' : ''}`}
                      onClick={() => setMessagesFilter('read')}
                    >
                      Resolved
                    </button>
                  </div>

                  <div className="card wrap" style={{ padding: '6px 14px' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>From</th>
                          <th>Topic</th>
                          <th>Message</th>
                          <th>Date</th>
                          <th>Status</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {contactMessages.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--slate)' }}>
                              {loadingMessages ? 'Loading messages…' : 'No contact messages found.'}
                            </td>
                          </tr>
                        ) : (
                          contactMessages.map((msg) => (
                            <tr key={msg.id} className="hv">
                              <td>
                                <b>{msg.fullName}</b>
                                <small style={{ display: 'block', color: 'var(--slate)' }}>{msg.contactInfo}</small>
                              </td>
                              <td>{msg.topic || 'General'}</td>
                              <td style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {msg.message}
                              </td>
                              <td>{new Date(msg.createdAt).toLocaleDateString()}</td>
                              <td>
                                <span className={`tag ${msg.isRead ? 'pub' : 'dr'}`}>
                                  {msg.isRead ? 'Resolved' : 'New'}
                                </span>
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <div className="simple-row-actions">
                                  <button
                                    type="button"
                                    className="btn o s"
                                    onClick={() =>
                                      ask(
                                        `Message from ${msg.fullName}`,
                                        `Contact: ${msg.contactInfo} | Topic: ${msg.topic || 'General'}\n\n${msg.message}`,
                                        () => {
                                          if (!msg.isRead) {
                                            toggleMessageReadStatus(msg.id, true).then(() => loadContactMessages());
                                          }
                                        },
                                        msg.isRead ? 'Close' : 'Mark Resolved'
                                      )
                                    }
                                  >
                                    Read
                                  </button>
                                  <button
                                    type="button"
                                    className="btn o s"
                                    onClick={() =>
                                      toggleMessageReadStatus(msg.id, !msg.isRead).then(() => {
                                        loadContactMessages();
                                        showToast(msg.isRead ? 'Marked as unread.' : 'Message marked resolved.');
                                      })
                                    }
                                  >
                                    {msg.isRead ? 'Mark Unread' : 'Resolve'}
                                  </button>
                                  <button
                                    type="button"
                                    className="btn r s"
                                    onClick={() =>
                                      ask(
                                        'Delete Message',
                                        `Delete the message from ${msg.fullName}?`,
                                        () => {
                                          deleteContactMessage(msg.id).then(() => {
                                            loadContactMessages();
                                            showToast('Message deleted.');
                                          });
                                        },
                                        'Delete'
                                      )
                                    }
                                  >
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 7. STUDENT PORTAL NOTICES */}
              {activeView === 'not' && (
                <div>
                  <div className="top-heading">
                    <div>
                      <h1>Student Notices</h1>
                      <p>Send messages directly to students inside their Student Portal.</p>
                    </div>
                  </div>

                  <div className="grid g2">
                    <div className="card">
                      <h3>Send New Notice</h3>
                      {noticeMsg && (
                        <div className="note w" style={{ marginBottom: 12 }}>
                          {noticeMsg}
                        </div>
                      )}
                      <form onSubmit={handlePublishNotice}>
                        <label>Notice Title *</label>
                        <input
                          required
                          value={noticeTitle}
                          onChange={(e) => setNoticeTitle(e.target.value)}
                          placeholder="e.g. Saturday Choir Practice Time"
                        />

                        <div className="grid g2" style={{ gap: 10 }}>
                          <div>
                            <label>Topic</label>
                            <select value={noticeCategory} onChange={(e) => setNoticeCategory(e.target.value)}>
                              <option value="General">General</option>
                              <option value="Academic">Sunday School</option>
                              <option value="Event">Event</option>
                              <option value="Choir">Choir</option>
                              <option value="Urgent">Urgent</option>
                            </select>
                          </div>
                          <div>
                            <label>Importance</label>
                            <select value={noticePriority} onChange={(e) => setNoticePriority(e.target.value)}>
                              <option value="NORMAL">Normal</option>
                              <option value="HIGH">Important / Urgent</option>
                            </select>
                          </div>
                        </div>

                        <label>Message *</label>
                        <textarea
                          required
                          rows={4}
                          value={noticeContent}
                          onChange={(e) => setNoticeContent(e.target.value)}
                          placeholder="Write your message for students…"
                        />

                        <label>Who should see this?</label>
                        <div className="chips" style={{ marginTop: 6 }}>
                          {[
                            { key: 'ALL', label: 'All Students' },
                            { key: 'CHILDREN', label: 'Children' },
                            { key: 'INTERMEDIATE', label: 'Intermediate' },
                            { key: 'YOUTH', label: 'Youth' },
                          ].map((aud) => (
                            <button
                              key={aud.key}
                              type="button"
                              className={`chip ${noticeDivision === aud.key ? 'on' : ''}`}
                              onClick={() => setNoticeDivision(aud.key)}
                            >
                              {aud.label}
                            </button>
                          ))}
                        </div>

                        <label>Specific Class (optional)</label>
                        <input
                          value={noticeClass}
                          onChange={(e) => setNoticeClass(e.target.value)}
                          placeholder="Leave blank for everyone in the chosen group"
                        />

                        <div style={{ marginTop: 16 }}>
                          <button type="submit" className="btn g" disabled={noticeSaving}>
                            {noticeSaving ? 'Sending…' : 'Send Notice'}
                          </button>
                        </div>
                      </form>
                    </div>

                    <div className="card wrap">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <h3 style={{ margin: 0 }}>Sent Notices ({adminNotices.length})</h3>
                        <button type="button" className="btn o s" onClick={loadAdminNotices}>
                          Refresh
                        </button>
                      </div>
                      <table>
                        <thead>
                          <tr>
                            <th>Notice</th>
                            <th>Audience</th>
                            <th style={{ textAlign: 'right' }}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {loadingNotices ? (
                            <tr>
                              <td colSpan={3} style={{ textAlign: 'center', padding: 20, color: 'var(--slate)' }}>
                                Loading sent notices…
                              </td>
                            </tr>
                          ) : adminNotices.length === 0 ? (
                            <tr>
                              <td colSpan={3} style={{ textAlign: 'center', padding: 20, color: 'var(--slate)' }}>
                                No notices sent yet.
                              </td>
                            </tr>
                          ) : (
                            adminNotices.map((n) => (
                              <tr key={n.id} className="hv">
                                <td>
                                  <b>{n.title}</b>
                                  <small style={{ display: 'block', color: 'var(--slate)' }}>
                                    {n.category} · {new Date(n.createdAt).toLocaleDateString()}
                                  </small>
                                </td>
                                <td>
                                  <span className={`tag ${n.targetDivision ? 'bl' : 'pub'}`}>
                                    {n.targetClass || n.targetDivision || 'All Students'}
                                  </span>
                                </td>
                                <td style={{ textAlign: 'right' }}>
                                  <button
                                    type="button"
                                    className="btn r s"
                                    onClick={() => handleDeleteNotice(n.id, n.title)}
                                  >
                                    Delete
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* 8. SUPER ADMIN: ADMINISTRATORS & TEACHERS */}
              {activeView === 'adm' && isSuper && (
                <div>
                  <div className="top-heading">
                    <div>
                      <h1>Administrators &amp; Teachers</h1>
                      <p>Add or manage staff accounts, assign roles, or pause access.</p>
                    </div>
                    <button type="button" className="btn g" onClick={openAddAdmin}>
                      + Add Staff Member
                    </button>
                  </div>

                  {showAddAdminModal && (
                    <div className="modal on" role="dialog" aria-modal="true" onClick={() => !adminSaving && setShowAddAdminModal(false)}>
                      <div className="card" style={{ maxWidth: 480, width: '100%' }} onClick={(e) => e.stopPropagation()}>
                        <h3>{editingAdmin ? 'Edit Staff Account' : 'Add Staff or Administrator'}</h3>
                        <p className="simple-card-sub">
                          {editingAdmin
                            ? 'Update display name or access role.'
                            : 'Create a login for a new website admin or Sunday school teacher.'}
                        </p>
                        {adminError && (
                          <div className="simple-alert-err" role="alert">
                            {adminError}
                          </div>
                        )}
                        <form onSubmit={handleSaveAdmin}>
                          <label>Full Name *</label>
                          <input
                            required
                            value={adminFormName}
                            onChange={(e) => setAdminFormName(e.target.value)}
                            placeholder="e.g. Yohannes Bekele"
                          />

                          {!editingAdmin && (
                            <>
                              <label>Email Address *</label>
                              <input
                                type="email"
                                required
                                value={adminFormEmail}
                                onChange={(e) => setAdminFormEmail(e.target.value)}
                                placeholder="e.g. yohannes@abunemedia.org"
                              />
                              <label>Initial Password</label>
                              <input
                                type="password"
                                value={adminFormPassword}
                                onChange={(e) => setAdminFormPassword(e.target.value)}
                                placeholder="At least 8 characters"
                              />
                            </>
                          )}

                          <label>Access Role</label>
                          <select value={adminFormRole} onChange={(e) => setAdminFormRole(e.target.value)}>
                            <option value="ADMIN">Website Admin (Manage content &amp; students)</option>
                            <option value="EDITOR">Teacher / Content Editor</option>
                            <option value="SUPER_ADMIN">Super Admin (Full platform control)</option>
                          </select>

                          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 18 }}>
                            <button
                              type="button"
                              className="btn o"
                              disabled={adminSaving}
                              onClick={() => setShowAddAdminModal(false)}
                            >
                              Cancel
                            </button>
                            <button type="submit" className="btn g" disabled={adminSaving}>
                              {adminSaving ? 'Saving…' : editingAdmin ? 'Save Changes' : 'Create Account'}
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}

                  <div className="card wrap" style={{ padding: '6px 14px' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Role</th>
                          <th>Last Sign In</th>
                          <th>Status</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {adminUsers.length > 0 ? (
                          adminUsers.map((a) => (
                            <tr key={a.id} className="hv">
                              <td><b>{a.name}</b></td>
                              <td>{a.email}</td>
                              <td>
                                <span className={`tag ${a.role === 'SUPER_ADMIN' ? 'fe' : 'bl'}`}>
                                  {a.role === 'SUPER_ADMIN' ? 'Super Admin' : a.role === 'EDITOR' ? 'Teacher' : 'Admin'}
                                </span>
                              </td>
                              <td>{a.lastLoginAt ? new Date(a.lastLoginAt).toLocaleDateString() : 'Never'}</td>
                              <td>
                                <span className={`tag ${a.isActive ? 'pub' : 'rd'}`}>
                                  {a.isActive ? 'Active' : 'Paused'}
                                </span>
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                {a.email !== userEmail ? (
                                  <div className="simple-row-actions">
                                    <button type="button" className="btn o s" onClick={() => openEditAdmin(a)}>
                                      Edit Role
                                    </button>
                                    <button type="button" className="btn o s" onClick={() => handleToggleAdminActive(a)}>
                                      {a.isActive ? 'Pause' : 'Activate'}
                                    </button>
                                    <button
                                      type="button"
                                      className="btn r s"
                                      onClick={() => handleDeleteAdmin(a.id, a.name)}
                                    >
                                      Remove
                                    </button>
                                  </div>
                                ) : (
                                  <span style={{ color: 'var(--slate)', fontSize: 12 }}>You (Current Session)</span>
                                )}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--slate)' }}>
                              {loadingAdmins ? 'Loading team accounts…' : 'No administrators found.'}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 9. SUPER ADMIN: ROLES & PERMISSIONS */}
              {activeView === 'rol' && isSuper && (
                <div>
                  <div className="top-heading">
                    <div>
                      <h1>Roles &amp; Permissions</h1>
                      <p>Decide what staff roles and teachers can manage across the platform.</p>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <Link href="/admin/pages/acc" className="btn o" style={{ textDecoration: 'none' }}>
                        Page Access Rules →
                      </Link>
                      <button
                        type="button"
                        className="btn g"
                        onClick={() => {
                          setRoleError('');
                          setNewRoleName('');
                          setNewRoleDesc('');
                          setNewRolePerms([1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0]);
                          setShowNewRoleModal(true);
                        }}
                      >
                        + Add Role
                      </button>
                    </div>
                  </div>

                  {showNewRoleModal && (
                    <div className="modal on" role="dialog" aria-modal="true" onClick={() => setShowNewRoleModal(false)}>
                      <div className="card" style={{ maxWidth: 540, width: '100%' }} onClick={(e) => e.stopPropagation()}>
                        <h3>Add Custom Role</h3>
                        {roleError && <div className="simple-alert-err">{roleError}</div>}
                        <form onSubmit={handleCreateCustomRole}>
                          <label>Role Name *</label>
                          <input
                            required
                            autoFocus
                            placeholder="e.g. Choir Coordinator"
                            value={newRoleName}
                            onChange={(e) => setNewRoleName(e.target.value)}
                          />
                          <label>Short Description</label>
                          <input
                            placeholder="What does this role manage?"
                            value={newRoleDesc}
                            onChange={(e) => setNewRoleDesc(e.target.value)}
                          />
                          <label style={{ marginTop: 14 }}>Allowed Actions</label>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 8, marginTop: 6 }}>
                            {ROLE_PERM_LABELS.map((label, idx) => {
                              const on = newRolePerms[idx] === 1;
                              return (
                                <label
                                  key={label}
                                  className="simple-check-row"
                                  style={{
                                    padding: '8px 10px',
                                    borderRadius: 8,
                                    border: `1px solid ${on ? 'var(--gold)' : 'var(--line)'}`,
                                    background: on ? '#fffaf0' : '#fff',
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={on}
                                    onChange={() =>
                                      setNewRolePerms((prev) => prev.map((v, i) => (i === idx ? (v ? 0 : 1) : v)))
                                    }
                                  />
                                  <span>{label}</span>
                                </label>
                              );
                            })}
                          </div>
                          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 18 }}>
                            <button type="button" className="btn o" onClick={() => setShowNewRoleModal(false)}>
                              Cancel
                            </button>
                            <button type="submit" className="btn g" disabled={roleSaving}>
                              {roleSaving ? 'Adding…' : 'Save Role'}
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}

                  <div className="card wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Role</th>
                          {ROLE_PERM_LABELS.map((p) => (
                            <th key={p} style={{ textAlign: 'center' }}>{p}</th>
                          ))}
                          <th style={{ textAlign: 'right' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rolesList.map((row) => (
                          <tr key={row.id}>
                            <td>
                              <b>{row.name}</b>
                              {row.description && (
                                <small style={{ display: 'block', color: 'var(--slate)', fontSize: 11 }}>
                                  {row.description}
                                </small>
                              )}
                            </td>
                            {ROLE_PERM_LABELS.map((_, pIdx) => {
                              const checked = row.perms[pIdx] === 1;
                              return (
                                <td key={pIdx} style={{ textAlign: 'center' }}>
                                  <span
                                    className={`chk ${checked ? 'on' : ''}`}
                                    style={{ opacity: row.locked ? 0.75 : 1, cursor: row.locked ? 'default' : 'pointer' }}
                                    onClick={() => handleToggleRolePerm(row, pIdx)}
                                  >
                                    {checked ? '✓' : ''}
                                  </span>
                                </td>
                              );
                            })}
                            <td style={{ textAlign: 'right' }}>
                              {!row.locked ? (
                                <button
                                  type="button"
                                  className="btn r s"
                                  onClick={() => handleDeleteCustomRole(row)}
                                >
                                  Delete
                                </button>
                              ) : (
                                <span style={{ color: 'var(--slate)', fontSize: 11 }}>Protected</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Attendance Permissions */}
                  <div className="card wrap" style={{ marginTop: 18 }}>
                    <h3 style={{ marginBottom: 4 }}>Attendance Taking Access</h3>
                    <p className="simple-card-sub">
                      Choose which teachers or staff can open the roll-call workspace.
                    </p>
                    <table>
                      <thead>
                        <tr>
                          <th>Staff Member</th>
                          <th>Role</th>
                          <th>Classes</th>
                          <th>Status</th>
                          <th style={{ textAlign: 'right' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attendanceStaff.map((staff) => (
                          <tr key={staff.id} className="hv">
                            <td><b>{staff.name}</b></td>
                            <td>{staff.role}</td>
                            <td>{staff.assignedClasses}</td>
                            <td>
                              <span className={`tag ${staff.authorized ? 'pub' : 'rd'}`}>
                                {staff.authorized ? 'Allowed' : 'Paused'}
                              </span>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <button
                                type="button"
                                className={`btn ${staff.authorized ? 'o' : 'g'} s`}
                                onClick={() => toggleAttendancePermission(staff.id)}
                              >
                                {staff.authorized ? 'Remove Access' : 'Allow Attendance'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 10. SUPER ADMIN: ACTIVITY LOG */}
              {activeView === 'aud' && isSuper && (
                <div>
                  <div className="top-heading">
                    <div>
                      <h1>Activity Log</h1>
                      <p>History of website edits, permission changes, and settings updates.</p>
                    </div>
                    <button
                      type="button"
                      className="btn o"
                      onClick={() => {
                        const csv = [
                          'When,Who,Action,Target,Details',
                          ...auditLogs.map((l) =>
                            [l.timestamp, l.who, l.action, l.target, l.details]
                              .map((v) => `"${String(v).replace(/"/g, '""')}"`)
                              .join(',')
                          ),
                        ].join('\n');
                        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `activity-log-${new Date().toISOString().slice(0, 10)}.csv`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                    >
                      Download CSV
                    </button>
                  </div>

                  <div className="chips">
                    {['All', 'Content', 'Permissions', 'Settings', 'Accounts'].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        className={`chip ${auditFilter === cat ? 'on' : ''}`}
                        onClick={() => setAuditFilter(cat)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div className="card wrap" style={{ padding: '6px 14px' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>When</th>
                          <th>Who</th>
                          <th>Action</th>
                          <th>Target</th>
                          <th>Details</th>
                        </tr>
                      </thead>
                      <tbody>
                        {auditLogs.length === 0 ? (
                          <tr>
                            <td colSpan={5} style={{ textAlign: 'center', padding: 24, color: 'var(--slate)' }}>
                              No activity recorded yet.
                            </td>
                          </tr>
                        ) : (
                          auditLogs
                            .filter((l) => auditFilter === 'All' || l.category === auditFilter)
                            .map((l) => (
                              <tr key={l.id} className="hv">
                                <td>{new Date(l.timestamp).toLocaleString()}</td>
                                <td><b>{l.who}</b></td>
                                <td>{l.action}</td>
                                <td>{l.target}</td>
                                <td>{l.details}</td>
                              </tr>
                            ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 11. SUPER ADMIN: WEBSITE SETTINGS */}
              {activeView === 'set' && isSuper && (
                <div>
                  <div className="top-heading">
                    <div>
                      <h1>Website Settings</h1>
                      <p>Update your website name, logo, contact information, and site preferences.</p>
                    </div>
                    <button
                      type="button"
                      className="btn g"
                      disabled={settingsSaving}
                      onClick={handleSavePlatformSettings}
                    >
                      {settingsSaving ? 'Saving…' : 'Save Settings'}
                    </button>
                  </div>

                  {settingsMsg && (
                    <div className="note w" style={{ marginBottom: 14 }}>
                      {settingsMsg}
                    </div>
                  )}

                  <div className="grid g2">
                    <div className="card">
                      <h3>Website Identity</h3>
                      <label>Website Name</label>
                      <input
                        value={platformSettings.websiteName}
                        onChange={(e) => setPlatformSettings((s) => ({ ...s, websiteName: e.target.value }))}
                      />
                      <label>Logo</label>
                      <label className="drop" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                        {platformSettings.logoUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={resolveMediaUrl(platformSettings.logoUrl)}
                            alt="Site logo"
                            style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--gold)' }}
                          />
                        )}
                        <span>{uploadingBrandAsset === 'logo' ? 'Uploading logo…' : 'Click to upload logo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => handleUploadBrandAsset('logo', e.target.files?.[0] || null)}
                        />
                      </label>
                      <label>Browser Icon (Favicon)</label>
                      <label className="drop" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                        {platformSettings.faviconUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={resolveMediaUrl(platformSettings.faviconUrl)}
                            alt="Favicon"
                            style={{ width: 28, height: 28, objectFit: 'contain' }}
                          />
                        )}
                        <span>{uploadingBrandAsset === 'favicon' ? 'Uploading icon…' : 'Click to upload icon'}</span>
                        <input
                          type="file"
                          accept="image/*,.ico"
                          style={{ display: 'none' }}
                          onChange={(e) => handleUploadBrandAsset('favicon', e.target.files?.[0] || null)}
                        />
                      </label>
                    </div>

                    <div className="card">
                      <h3>Contact &amp; Social Media</h3>
                      <label>Church Address</label>
                      <input
                        value={platformSettings.address}
                        onChange={(e) => setPlatformSettings((s) => ({ ...s, address: e.target.value }))}
                      />
                      <label>Phone Number</label>
                      <input
                        value={platformSettings.phone}
                        onChange={(e) => setPlatformSettings((s) => ({ ...s, phone: e.target.value }))}
                      />
                      <label>Telegram Link</label>
                      <input
                        value={platformSettings.telegram}
                        onChange={(e) => setPlatformSettings((s) => ({ ...s, telegram: e.target.value }))}
                      />
                      <label>YouTube Link</label>
                      <input
                        value={platformSettings.youtube}
                        onChange={(e) => setPlatformSettings((s) => ({ ...s, youtube: e.target.value }))}
                      />
                      <label>TikTok Link</label>
                      <input
                        value={platformSettings.tiktok}
                        onChange={(e) => setPlatformSettings((s) => ({ ...s, tiktok: e.target.value }))}
                      />
                    </div>

                    <div className="card">
                      <h3>File Upload Limits</h3>
                      <label>Max Image Size (MB)</label>
                      <input
                        type="number"
                        value={platformSettings.maxImageMb}
                        onChange={(e) => setPlatformSettings((s) => ({ ...s, maxImageMb: Number(e.target.value) || 5 }))}
                      />
                      <label>Max Video Size (MB)</label>
                      <input
                        type="number"
                        value={platformSettings.maxVideoMb}
                        onChange={(e) => setPlatformSettings((s) => ({ ...s, maxVideoMb: Number(e.target.value) || 200 }))}
                      />
                    </div>

                    <div className="card">
                      <h3>Website Visibility &amp; Security</h3>
                      <div className="row">
                        <span>
                          Maintenance Mode
                          <small>Temporarily show a maintenance notice to public visitors</small>
                        </span>
                        <span
                          className={`sw ${platformSettings.maintenanceMode ? 'on' : ''}`}
                          onClick={() => setPlatformSettings((s) => ({ ...s, maintenanceMode: !s.maintenanceMode }))}
                          role="switch"
                          aria-checked={platformSettings.maintenanceMode}
                          tabIndex={0}
                        />
                      </div>
                      <div className="row">
                        <span>
                          Require Strong Passwords
                          <small>Require at least 8 characters for staff passwords</small>
                        </span>
                        <span
                          className={`sw ${platformSettings.requireStrongPasswords ? 'on' : ''}`}
                          onClick={() =>
                            setPlatformSettings((s) => ({ ...s, requireStrongPasswords: !s.requireStrongPasswords }))
                          }
                          role="switch"
                          aria-checked={platformSettings.requireStrongPasswords}
                          tabIndex={0}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 12. MY ACCOUNT */}
              {activeView === 'myacc' && (
                <div>
                  <div className="top-heading">
                    <div>
                      <h1>My Account</h1>
                      <p>Your profile details and password settings.</p>
                    </div>
                  </div>

                  <div className="grid g2">
                    <div className="card">
                      <h3>Profile Details</h3>
                      <label>Name</label>
                      <input disabled value={userName} />
                      <label>Email</label>
                      <input disabled value={userEmail} />
                      <label>Account Role</label>
                      <input disabled value={isSuper ? 'Super Admin' : 'Admin'} />
                    </div>

                    <div className="card">
                      <h3>Change Password</h3>
                      {pwMsg && (
                        <div
                          className="note w"
                          style={{
                            marginBottom: 12,
                            color: pwMsg.includes('successfully') ? 'var(--ok)' : 'var(--red)',
                          }}
                        >
                          {pwMsg}
                        </div>
                      )}
                      <form onSubmit={handleChangePassword}>
                        <label>Current Password *</label>
                        <input type="password" required value={curPw} onChange={(e) => setCurPw(e.target.value)} />
                        <label>New Password *</label>
                        <input
                          type="password"
                          required
                          minLength={8}
                          value={newPw}
                          onChange={(e) => setNewPw(e.target.value)}
                          placeholder="At least 8 characters"
                        />
                        <label>Confirm New Password *</label>
                        <input
                          type="password"
                          required
                          value={confirmPw}
                          onChange={(e) => setConfirmPw(e.target.value)}
                        />
                        <div style={{ marginTop: 16 }}>
                          <button type="submit" className="btn g" disabled={pwSaving}>
                            {pwSaving ? 'Updating…' : 'Update Password'}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* ── Clear Confirmation Modal ────────────────────────────────────── */}
      <div className={`modal ${modalOpen ? 'on' : ''}`} role="dialog" aria-modal="true">
        <div className="card">
          <h3>{modalTitle}</h3>
          <p style={{ color: 'var(--slate)', marginBottom: 14, fontSize: 14, lineHeight: 1.55, whiteSpace: 'pre-line' }}>
            {modalPrompt}
          </p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
            <button type="button" className="btn o" onClick={closeModal}>
              Cancel
            </button>
            <button type="button" className="btn g" onClick={confirmModal}>
              {modalOkLabel}
            </button>
          </div>
        </div>
      </div>

      {/* ── Global Feedback Toast ───────────────────────────────────────── */}
      {toast && (
        <div className={`simple-toast ${toast.isError ? 'err' : ''}`} role="status">
          {toast.text}
        </div>
      )}
    </div>
  );
}
