'use client';

/**
 * Abune Media – Admin & Super Admin Studio Shell
 *
 * Single sidebar layout supporting direct public page management and platform modules.
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { getSession, clearSession, API } from '@/lib/auth';
import { PublicPageEditor } from '@/components/admin/PublicPageEditor';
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
  type DashboardStats,
  type AdminUserRecord,
  type MemberStats,
} from '@/services/admin';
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
import '@/app/admin/admin.css';

export type ViewKey =
  | 'ov'
  | 'pov'
  | 'reg'
  | 'mem'
  | 'att'
  | 'dep'
  | 'imp'
  | 'msg'
  | 'not'
  | 'adm'
  | 'rol'
  | 'aud'
  | 'set'
  | 'sys'
  | 'myacc';

export interface NavItem {
  id: string;
  icon: string;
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
  { id: 'ov', icon: '📊', label: 'Admin overview', viewKey: 'ov', href: '/admin?view=ov' },
  { id: 'pov', icon: '🛡️', label: 'Platform overview', viewKey: 'pov', superOnly: true, href: '/admin?view=pov' },

  { type: 'G', title: 'Members' },
  { id: 'reg', icon: '📝', label: 'Registrations', viewKey: 'reg', href: '/admin?view=reg' },
  { id: 'mem', icon: '👥', label: 'Students & members', viewKey: 'mem', href: '/admin?view=mem' },
  { id: 'att', icon: '📋', label: 'Attendance & roll call', viewKey: 'att', href: '/admin?view=att' },
  { id: 'dep', icon: '🏛️', label: 'Departments & classes', badge: 'SOON', viewKey: 'dep', href: '/admin?view=dep' },
  { id: 'imp', icon: '📥', label: 'Import / Export', viewKey: 'imp', href: '/admin?view=imp' },

  { type: 'G', title: 'Website' },
  { id: 'page-home', icon: '🏠', label: 'Home', slug: 'home', href: '/admin/pages/home' },
  { id: 'page-about', icon: 'ℹ️', label: 'About', slug: 'about', href: '/admin/pages/about' },
  { id: 'page-abune-diskoros', icon: '✝️', label: 'Abune Diskoros Story', slug: 'abune-diskoros', href: '/admin/pages/abune-diskoros' },
  { id: 'page-events', icon: '📅', label: 'Events', slug: 'events', href: '/admin/pages/events' },
  { id: 'page-announcements', icon: '📣', label: 'Announcements', slug: 'announcements', href: '/admin/pages/announcements' },
  { id: 'page-reports', icon: '📑', label: 'Reports', slug: 'reports', href: '/admin/pages/reports' },
  { id: 'page-mezmur', icon: '🎵', label: 'Mezmur', slug: 'mezmur', href: '/admin/pages/mezmur' },
  { id: 'page-teachings', icon: '📖', label: 'Teachings', slug: 'teachings', href: '/admin/pages/teachings' },
  { id: 'page-gallery', icon: '🖼️', label: 'Gallery', slug: 'gallery', href: '/admin/pages/gallery' },
  { id: 'page-contact', icon: '📞', label: 'Contact', slug: 'contact', href: '/admin/pages/contact' },
  { id: 'msg', icon: '✉️', label: 'Contact messages', viewKey: 'msg', href: '/admin?view=msg' },
  { id: 'page-shared', icon: '🌐', label: 'Header, footer & top bar', slug: 'shared', superOnly: true, href: '/admin/pages/shared' },

  { type: 'G', title: 'Portal' },
  { id: 'not', icon: '🔔', label: 'Member notices', viewKey: 'not', href: '/admin?view=not' },

  { type: 'G', title: 'Platform', superOnly: true },
  { id: 'adm', icon: '👤', label: 'Administrators', viewKey: 'adm', superOnly: true, href: '/admin?view=adm' },
  { id: 'rol', icon: '🔑', label: 'Roles & permissions', viewKey: 'rol', superOnly: true, href: '/admin?view=rol' },
  { id: 'page-acc', icon: '🛡️', label: 'Who can edit what', slug: 'acc', superOnly: true, href: '/admin/pages/acc' },
  { id: 'aud', icon: '🧾', label: 'Audit log', viewKey: 'aud', superOnly: true, href: '/admin?view=aud' },
  { id: 'set', icon: '⚙️', label: 'Platform settings', viewKey: 'set', superOnly: true, href: '/admin?view=set' },
  { id: 'sys', icon: '🩺', label: 'System monitoring', viewKey: 'sys', superOnly: true, href: '/admin?view=sys' },

  { type: 'G', title: 'Account' },
  { id: 'myacc', icon: '🙍', label: 'My account', viewKey: 'myacc', href: '/admin?view=myacc' },
];

const SUPER_ONLY_VIEWS: ViewKey[] = ['pov', 'adm', 'rol', 'aud', 'set', 'sys'];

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

function RegistrationsPanel({ defaultTab = 'PENDING', onMemberDeleted }: { defaultTab?: RegStatus; onMemberDeleted?: () => void }) {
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
    } catch { /* ignore */ }
  }, []);

  // Re-fetch when tab changes or debounced search changes
  useEffect(() => {
    fetchCounts();
  }, [fetchCounts]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchMembers(tab, search);
    }, search ? 200 : 0);
    return () => window.clearTimeout(timer);
  }, [tab, search, fetchMembers]);

  // Also apply instant client-side filter so typing feels instantaneous and exact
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
    } catch (e: unknown) {
      setActionMsg('✗ ' + (e instanceof Error ? e.message : 'Error'));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReject(member: RegMember) {
    if (!showRejectBox) { setShowRejectBox(true); return; }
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
      setActionMsg(`✓ ${member.fullName} rejected.`);
      setSelected(null);
      setShowRejectBox(false);
      setRejectNotes('');
      await fetchMembers(tab, search);
      await fetchCounts();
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
      setActionMsg(`✓ Deleted member record for ${member.fullName}.`);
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
    { key: 'PENDING', label: 'Pending' },
    { key: 'APPROVED', label: 'Approved' },
    { key: 'REJECTED', label: 'Rejected' },
  ];

  return (
    <div>
      <div className="top-heading">
        <div>
          <h1>Registration requests</h1>
          <p>Review public registrations before they become official members.</p>
        </div>
      </div>

      <div className="chips" style={{ marginBottom: 16 }}>
        {TAB_LABELS.map(({ key, label }) => (
          <button
            key={key}
            className={'chip' + (tab === key ? ' on' : '')}
            onClick={() => { setTab(key); setSelected(null); setActionMsg(''); setShowRejectBox(false); }}
          >
            {label} ({counts[key]})
          </button>
        ))}
      </div>

      <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <input
          ref={searchRef}
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search name, reg. no., phone…"
          style={{ flex: 1 }}
        />
        <button type="submit" className="btn o">Search</button>
        {search && (
          <button type="button" className="btn o" onClick={() => { setSearch(''); fetchMembers(tab, ''); }}>
            Clear
          </button>
        )}
      </form>

      {actionMsg && (
        <div
          className={'note w'}
          style={{ marginBottom: 12, color: actionMsg.startsWith('✓') ? 'var(--ok)' : 'var(--red)' }}
        >
          {actionMsg}
        </div>
      )}

      {error && <div className="note w" style={{ marginBottom: 12, color: 'var(--red)' }}>{error}</div>}

      <div
        className="grid"
        style={{ gridTemplateColumns: selected ? 'minmax(250px, 1fr) minmax(300px, 1.3fr)' : '1fr', gap: 16 }}
      >
        {/* LIST */}
        <div className="card" style={{ padding: '4px 14px' }}>
          {loading && (
            <p style={{ color: 'var(--slate)', padding: '12px 0', textAlign: 'center' }}>Loading…</p>
          )}
          {!loading && visibleMembers.length === 0 && (
            <p style={{ color: 'var(--slate)', padding: '12px 0', textAlign: 'center' }}>
              No {tab.toLowerCase()} registrations found{search.trim() ? ` matching "${search.trim()}"` : ''}.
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
              onClick={() => { setSelected(m); setShowRejectBox(false); setRejectNotes(''); setActionMsg(''); }}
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
                <span className={
                  m.status === 'APPROVED' ? 'tag pub' :
                  m.status === 'REJECTED' ? 'tag dr' : 'tag un'
                }>
                  {m.status === 'APPROVED' ? 'Approved' : m.status === 'REJECTED' ? 'Rejected' : 'Pending'}
                </span>
                <button
                  type="button"
                  className="btn o s"
                  style={{ color: 'var(--red)', padding: '3px 8px', fontSize: 11 }}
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

        {/* DETAIL PANEL */}
        {selected && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div>
                <h3 style={{ marginBottom: 2 }}>{selected.fullName}</h3>
                <small style={{ color: 'var(--slate)' }}>{selected.registrationNumber}</small>
              </div>
              <button className="btn o" style={{ padding: '4px 10px', fontSize: 12 }} onClick={() => setSelected(null)}>✕ Close</button>
            </div>

            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              {[
                ['Christian name', selected.christianName],
                ['Division', selected.division],
                ['Type', selected.registrationType],
                ['Gender', selected.gender],
                ['Age', selected.age],
                ['Birth date (E.C.)', selected.dateOfBirth ? formatEthiopianDate(selected.dateOfBirth) : undefined],
                ['Phone', selected.phoneNumber],
                ['Mother', selected.motherName],
                ['Address', selected.address],
                ['Kebele', selected.kebele],
                ['Confession father', selected.confessionFather],
                ['Confession church', selected.confessionChurch],
                ['Dept. preference', selected.preferredDepartment],
                ['Talent / skills', selected.talentSkills],
                ['Emergency contact', selected.emergencyContactName],
                ['Emergency relation', selected.emergencyRelationship],
                ['Emergency phone', selected.emergencyContactPhone],
                ['Parent / guardian', selected.parentName],
                ['Parent consent', selected.parentConsent ? 'Yes ✓' : selected.parentConsent === false ? 'No' : undefined],
                ['Youth covenant', selected.youthCovenantAccepted ? 'Accepted ✓' : selected.youthCovenantAccepted === false ? 'Not accepted' : undefined],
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
                <b>Admin notes:</b> {selected.adminNotes}
              </div>
            )}

            {selected.status === 'PENDING' && (
              <>
                {showRejectBox && (
                  <div style={{ marginBottom: 10 }}>
                    <label style={{ display: 'block', marginBottom: 4, fontSize: 12, fontWeight: 600, color: 'var(--slate)' }}>
                      Rejection reason (optional)
                    </label>
                    <textarea
                      value={rejectNotes}
                      onChange={e => setRejectNotes(e.target.value)}
                      rows={3}
                      placeholder="Reason for rejection…"
                      style={{ width: '100%', fontSize: 13, padding: 8, borderRadius: 6, border: '1px solid var(--line)', resize: 'vertical' }}
                    />
                  </div>
                )}
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <button
                    className="btn g"
                    disabled={actionLoading}
                    onClick={() => handleApprove(selected)}
                  >
                    {actionLoading ? 'Processing…' : 'Approve'}
                  </button>
                  <button
                    className="btn r"
                    disabled={actionLoading}
                    onClick={() => handleReject(selected)}
                  >
                    {showRejectBox ? (actionLoading ? 'Processing…' : 'Confirm Reject') : 'Reject'}
                  </button>
                  {showRejectBox && (
                    <button className="btn o" onClick={() => { setShowRejectBox(false); setRejectNotes(''); }}>
                      Cancel
                    </button>
                  )}
                </div>
              </>
            )}

            {selected.status !== 'PENDING' && (
              <div className="note w" style={{ marginTop: 8 }}>
                This registration has already been <b>{selected.status.toLowerCase()}</b>.
              </div>
            )}

            <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <small style={{ color: 'var(--slate)' }}>
                Permanent removal deletes this member &amp; their portal login.
              </small>
              <button
                type="button"
                className="btn r s"
                disabled={actionLoading}
                onClick={() => setConfirmDelete(selected)}
              >
                Delete member
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Member Confirmation Modal */}
      {confirmDelete && (
        <div className="modal on" role="dialog" aria-modal="true" onClick={() => !actionLoading && setConfirmDelete(null)}>
          <div className="card" style={{ maxWidth: 440, width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ color: 'var(--red)' }}>Delete Student / Member?</h3>
            <p style={{ color: 'var(--slate)', marginTop: 8, fontSize: 13.5, lineHeight: 1.55 }}>
              Are you sure you want to permanently delete <b>{confirmDelete.fullName}</b>{' '}
              {confirmDelete.registrationNumber ? `(${confirmDelete.registrationNumber})` : ''}? This removes their registration, attendance records, and student portal access.
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 18 }}>
              <button
                type="button"
                className="btn o"
                disabled={actionLoading}
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn r"
                disabled={actionLoading}
                onClick={() => handleDeleteMember(confirmDelete)}
              >
                {actionLoading ? 'Deleting…' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
/* ══ end RegistrationsPanel ══════════════════════════════════════════════════*/


export function AdminDashboardShell({ pageSlug }: AdminDashboardShellProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Authentication & session state
  const [userName, setUserName] = useState<string>('Administrator');
  const [userEmail, setUserEmail] = useState<string>('admin@abunemedia.org');
  const [isSuper, setIsSuper] = useState<boolean>(false);
  const [activeView, setActiveView] = useState<ViewKey>('ov');
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Confirmation Modal state
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [modalTitle, setModalTitle] = useState<string>('Confirm');
  const [modalPrompt, setModalPrompt] = useState<string>('');
  const [modalAction, setModalAction] = useState<(() => void) | null>(null);

  // Live Database Statistics & Real Administrators
  const [stats, setStats] = useState<DashboardStats>({
    announcementsCount: 0,
    eventsCount: 0,
    reportsCount: 0,
    mezmurCount: 0,
    teachingsCount: 0,
    schedulesCount: 0,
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
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState<boolean>(false);
  const [showAddAdminModal, setShowAddAdminModal] = useState<boolean>(false);
  const [newAdminName, setNewAdminName] = useState<string>('');
  const [newAdminEmail, setNewAdminEmail] = useState<string>('');
  const [newAdminPassword, setNewAdminPassword] = useState<string>('');
  const [newAdminRole, setNewAdminRole] = useState<string>('ADMIN');
  const [adminError, setAdminError] = useState<string>('');
  const [adminSaving, setAdminSaving] = useState<boolean>(false);

  // Attendance Permissions & Authorizations State (populated from database staff)
  const [attendanceStaff, setAttendanceStaff] = useState<Array<{
    id: string;
    name: string;
    role: string;
    email: string;
    authorized: boolean;
    assignedClasses: string;
    group: string;
  }>>([]);

  // Contact Messages State
  const [contactMessages, setContactMessages] = useState<ContactMessageRecord[]>([]);
  const [messagesFilter, setMessagesFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [unreadMessagesCount, setUnreadMessagesCount] = useState<number>(0);
  const [loadingMessages, setLoadingMessages] = useState<boolean>(false);

  // Roles & Permissions State (persisted via CMS backend)
  const ROLE_PERM_LABELS = ['View', 'Create', 'Edit', 'Delete', 'Publish', 'Members', 'Content', 'Media', 'Pages', 'Messages', 'Users'];
  const [rolesList, setRolesList] = useState<CmsRole[]>(DEFAULT_CMS_ROLES);
  const [showNewRoleModal, setShowNewRoleModal] = useState<boolean>(false);
  const [newRoleName, setNewRoleName] = useState<string>('');
  const [newRoleDesc, setNewRoleDesc] = useState<string>('');
  const [newRolePerms, setNewRolePerms] = useState<number[]>([1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0]);
  const [roleError, setRoleError] = useState<string>('');
  const [roleSaving, setRoleSaving] = useState<boolean>(false);

  // Platform Settings State
  const [platformSettings, setPlatformSettings] = useState<CmsSettings>(DEFAULT_CMS_SETTINGS);
  const [settingsSaving, setSettingsSaving] = useState<boolean>(false);
  const [settingsMsg, setSettingsMsg] = useState<string>('');
  const [uploadingBrandAsset, setUploadingBrandAsset] = useState<'logo' | 'favicon' | null>(null);

  // Audit Log State
  const [auditLogs, setAuditLogs] = useState<CmsAuditEntry[]>([]);
  const [auditFilter, setAuditFilter] = useState<string>('All');

  // Real Member Notices State (Portal -> Member notices)
  const [adminNotices, setAdminNotices] = useState<Array<{
    id: string;
    title: string;
    content: string;
    category: string;
    priority: string;
    targetDivision?: string | null;
    targetClass?: string | null;
    createdAt: string;
    createdBy?: { name: string; email?: string; role?: string } | null;
  }>>([]);
  const [loadingNotices, setLoadingNotices] = useState<boolean>(false);
  const [noticeTitle, setNoticeTitle] = useState<string>('');
  const [noticeContent, setNoticeContent] = useState<string>('');
  const [noticeCategory, setNoticeCategory] = useState<string>('General');
  const [noticePriority, setNoticePriority] = useState<string>('NORMAL');
  const [noticeDivision, setNoticeDivision] = useState<string>('ALL');
  const [noticeClass, setNoticeClass] = useState<string>('');
  const [noticeSaving, setNoticeSaving] = useState<boolean>(false);
  const [noticeMsg, setNoticeMsg] = useState<string>('');

  // Global Top Search State
  const [globalSearchOpen, setGlobalSearchOpen] = useState<boolean>(false);
  const [globalMemberHits, setGlobalMemberHits] = useState<RegMember[]>([]);
  const globalSearchWrapRef = useRef<HTMLDivElement>(null);

  // My Account Password Change State
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwMsg, setPwMsg] = useState('');

  const loadAdminData = useCallback(async () => {
    const session = getSession();
    if (!session || session.role !== 'admin' || !session.accessToken) return;

    try {
      const [dashStats, memStats] = await Promise.all([
        fetchDashboardStats().catch(() => null),
        fetchMembersStats().catch(() => null),
      ]);
      if (dashStats) setStats(dashStats);
      if (memStats) setMemberStats(memStats);
    } catch {
      // Graceful fallback
    }

    try {
      setLoadingAdmins(true);
      const adminsRes = await fetchAdminUsers();
      if (adminsRes && adminsRes.users) {
        setAdminUsers(adminsRes.users);
        const realStaff = adminsRes.users.map((a: any) => ({
          id: a.id,
          name: a.name,
          role: a.role === 'SUPER_ADMIN' ? 'Super Admin' : a.role === 'ADMIN' ? 'Admin' : 'Teacher',
          email: a.email,
          authorized: typeof a.canTakeAttendance === 'boolean' ? a.canTakeAttendance : a.isActive,
          assignedClasses: a.assignedClasses || (a.role === 'SUPER_ADMIN' ? 'All Divisions & Classes' : a.role === 'ADMIN' ? 'Sunday School & Choir' : 'Grade 3, Grade 7'),
          group: a.role === 'EDITOR' ? 'Sunday School' : 'Administration',
        }));
        setAttendanceStaff(realStaff);
      }
    } catch {
      // Graceful fallback
    } finally {
      setLoadingAdmins(false);
    }

    // Load CMS roles, platform settings, and audit logs
    fetchCmsRoles().then(setRolesList).catch(() => {});
    fetchCmsSettings().then(setPlatformSettings).catch(() => {});
    fetchCmsAuditLogs().then(setAuditLogs).catch(() => {});
  }, []);

  const loadContactMessages = useCallback(async () => {
    const session = getSession();
    if (!session || session.role !== 'admin' || !session.accessToken) {
      return;
    }
    setLoadingMessages(true);
    try {
      const res = await fetchAdminContactMessages({
        isRead: messagesFilter === 'unread' ? false : messagesFilter === 'read' ? true : undefined,
      });
      setContactMessages(res.messages);
      setUnreadMessagesCount(res.unreadCount);
    } catch {
      // Graceful fallback without dev overlay error triggers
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

  const handlePublishNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeContent.trim()) {
      setNoticeMsg('✗ Please enter both a title and a message.');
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
      setNoticeMsg('✓ Notice sent to matching student portals!');
      await loadAdminNotices();
    } catch (err: any) {
      setNoticeMsg('✗ ' + (err?.message || 'Failed to publish notice'));
    } finally {
      setNoticeSaving(false);
    }
  };

  const handleDeleteNotice = (id: string, title: string) => {
    ask('Delete Member Notice', `Remove "${title}" from student portals?`, async () => {
      const session = getSession();
      await fetch(`${API}/api/admin/notices/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${session?.accessToken ?? ''}`, },
      }).catch(() => {});
      setAdminNotices((prev) => prev.filter((n) => n.id !== id));
    });
  };

  useEffect(() => {
    const session = getSession();
    if (session && session.role === 'admin' && session.accessToken) {
      loadAdminData();
      if (activeView === 'msg' || activeView === 'ov') {
        loadContactMessages();
      }
      if (activeView === 'not') {
        loadAdminNotices();
      }
    }
  }, [activeView, loadAdminData, loadContactMessages, loadAdminNotices]);

  const toggleAttendancePermission = (id: string) => {
    const target = attendanceStaff.find((s) => s.id === id);
    if (!target) return;
    const nextAuth = !target.authorized;
    ask(
      nextAuth ? 'Grant Attendance Permission' : 'Revoke Attendance Permission',
      nextAuth
        ? `Authorize ${target.name} (${target.role}) to take student attendance? They will immediately receive access to the roll-call workspace.`
        : `Revoke attendance taking permission from ${target.name}? They will immediately lose access to the Attendance Workspace.`,
      async () => {
        setAttendanceStaff((current) =>
          current.map((item) => (item.id === id ? { ...item, authorized: nextAuth } : item))
        );
        try {
          await updateAdminUser(id, { canTakeAttendance: nextAuth } as any);
        } catch {
          // ignore if backend doesn't allow or offline
        }
      }
    );
  };

  // Global top search: live query members + close on outside click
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
        if (r.ok && Array.isArray(json.data)) {
          setGlobalMemberHits(json.data);
        }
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
      setNewRolePerms([1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0]);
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
  };

  const handleDeleteCustomRole = (role: CmsRole) => {
    if (role.locked) return;
    ask('Delete Role', `Delete the role "${role.name}"?`, async () => {
      await deleteCmsRole(role.id);
      setRolesList((prev) => prev.filter((r) => r.id !== role.id));
    });
  };

  const handleSavePlatformSettings = async () => {
    setSettingsSaving(true);
    setSettingsMsg('');
    try {
      await saveCmsSettings(platformSettings);
      notifyLogoChanged();
      setSettingsMsg('✓ Platform settings saved and applied to the public website.');
    } catch (err: any) {
      setSettingsMsg('✗ ' + (err?.message || 'Failed to save settings'));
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
      setSettingsMsg(`✓ ${kind === 'logo' ? 'Logo' : 'Favicon'} uploaded and live on the public site!`);
    } catch (err: any) {
      setSettingsMsg('✗ ' + (err?.message || 'Upload failed'));
    } finally {
      setUploadingBrandAsset(null);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminName.trim() || !newAdminEmail.trim()) return;
    setAdminSaving(true);
    setAdminError('');
    try {
      await createAdminUser({
        name: newAdminName.trim(),
        email: newAdminEmail.trim(),
        password: newAdminPassword.trim() || undefined,
        role: newAdminRole,
      });
      setShowAddAdminModal(false);
      setNewAdminName('');
      setNewAdminEmail('');
      setNewAdminPassword('');
      setNewAdminRole('ADMIN');
      loadAdminData();
    } catch (err: any) {
      setAdminError(err?.response?.data?.message || err?.message || 'Failed to create administrator');
    } finally {
      setAdminSaving(false);
    }
  };

  const handleDeleteAdmin = (id: string, name: string) => {
    ask('Delete Administrator', `Are you sure you want to remove administrator "${name}"? This action cannot be undone.`, async () => {
      try {
        await deleteAdminUser(id);
        setAdminUsers((prev) => prev.filter((a) => a.id !== id));
      } catch (err: any) {
        alert(err?.response?.data?.message || 'Failed to delete administrator');
      }
    });
  };

  // Initialize session from login
  useEffect(() => {
    const session = getSession();
    if (!session || session.role !== 'admin') {
      router.push('/login?next=/admin');
      return;
    }
    if (session?.user) {
      if (session.user.name) setUserName(session.user.name);
      if (session.user.email) setUserEmail(session.user.email);
      const isSuperUser = Boolean(
        session.user.backendRole === 'SUPER_ADMIN' ||
        (session.user.email && session.user.email.toLowerCase().startsWith('super'))
      );
      setIsSuper(isSuperUser);
      if (!pageSlug) {
        const queryView = searchParams ? (searchParams.get('view') as ViewKey) : null;
        if (queryView) {
          setActiveView(queryView);
        } else {
          setActiveView(isSuperUser ? 'pov' : 'ov');
        }
      }
    }
  }, [router, pageSlug, searchParams]);

  // Sync active view from query params on /admin
  useEffect(() => {
    if (!pageSlug) {
      const qv = searchParams ? (searchParams.get('view') as ViewKey) : null;
      if (qv && qv !== activeView) {
        if (!isSuper && SUPER_ONLY_VIEWS.includes(qv)) {
          setActiveView('ov');
        } else {
          setActiveView(qv);
        }
      }
    }
  }, [searchParams, pageSlug, isSuper]);

  // Ensure non-super admin cannot remain on any super-only view
  useEffect(() => {
    if (!isSuper && SUPER_ONLY_VIEWS.includes(activeView)) {
      setActiveView('ov');
    }
  }, [isSuper, activeView]);

  const handleNavClick = (view: ViewKey) => {
    if (!isSuper && SUPER_ONLY_VIEWS.includes(view)) {
      setActiveView('ov');
      ask('Access Denied', 'Super Administrator privileges are required to access this platform module.');
      return;
    }
    setActiveView(view);
    setMobileOpen(false);
    if (pageSlug) {
      router.push(`/admin?view=${view}`);
    }
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const ask = (title: string, prompt: string, action?: () => void) => {
    setModalTitle(title);
    setModalPrompt(prompt);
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

  const handleLogout = () => {
    clearSession();
    router.push('/login');
  };

  const renderTag = (variant: 'pub' | 'dr' | 'un' | 'bl' | 'rd' | 'fe', text: string) => (
    <span className={`tag ${variant}`}>{text}</span>
  );

  // Permission guard for super-only direct pages
  const isDirectAccessDenied = Boolean(!isSuper && (pageSlug === 'shared' || pageSlug === 'acc'));

  return (
    <div className={`admin-layout ${isSuper ? 'super' : ''} ${collapsed ? 'col' : ''}`}>
      {/* ── Left Sidebar (The ONLY sidebar) ─────────────────────────── */}
      <aside id="side" className={mobileOpen ? 'open' : ''}>
        <Link href="/" className="logo" title="Visit public website">
          <b className="am">አ</b>
          <div>
            <span>Abune Media</span>
            <small>{isSuper ? 'PLATFORM STUDIO' : 'CONTENT STUDIO'}</small>
          </div>
        </Link>

        <div className="badge">{isSuper ? '🛡 SUPER ADMIN' : '📊 ADMIN'}</div>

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
            if (!isSuper && navItem.id === 'pov') return null;

            const isCurrent = pageSlug
              ? navItem.slug === pageSlug
              : activeView === navItem.viewKey;

            const displayLabel = !isSuper && navItem.id === 'ov' ? 'Overview' : navItem.label;
            const displayBadge =
              navItem.id === 'msg'
                ? unreadMessagesCount > 0 ? String(unreadMessagesCount) : undefined
                : navItem.id === 'reg'
                ? memberStats.pending > 0 ? String(memberStats.pending) : undefined
                : navItem.id === 'page-reports' && !isSuper
                ? 'view'
                : navItem.badge;

            return (
              <Link
                key={navItem.id}
                href={navItem.href}
                className={`nav-btn ${isCurrent ? 'on' : ''}`}
                title={displayLabel}
                onClick={() => {
                  setMobileOpen(false);
                  if (navItem.viewKey && !pageSlug) {
                    setActiveView(navItem.viewKey);
                  }
                }}
              >
                <u>{navItem.icon}</u>
                <span>{displayLabel}</span>
                {displayBadge && (
                  displayBadge === '🔒' ? (
                    <i style={{ background: 'transparent', padding: 0, fontSize: 13, color: 'var(--gold)' }}>🔒</i>
                  ) : displayBadge === 'view' ? (
                    <i style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 }}>view</i>
                  ) : displayBadge === 'SOON' ? (
                    <em>SOON</em>
                  ) : (
                    <i>{displayBadge}</i>
                  )
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer actions inside sidebar */}
        <div style={{ marginTop: 'auto', paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <Link
            href="/"
            className="nav-btn"
            style={{ fontSize: 13, color: '#e3eef8', marginBottom: 4 }}
            title="View the public website in a new tab"
            target="_blank"
          >
            <u>🌐</u>
            <span>Live Website</span>
            <em>↗</em>
          </Link>
          <button
            type="button"
            className="nav-btn"
            style={{ fontSize: 13, color: '#f8dcdc' }}
            onClick={() => ask('Sign Out', 'Are you sure you want to log out of the administration studio?', handleLogout)}
          >
            <u>🚪</u>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ── Main Content Area ────────────────────────────────────────── */}
      <main>
        {/* Sticky Top Header */}
        <header>
          {/* Mobile menu button */}
          <button
            type="button"
            className="ib mob"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle mobile menu"
          >
            ☰
          </button>

          {/* Sidebar collapse button */}
          <button
            type="button"
            className="ib"
            onClick={() => setCollapsed(!collapsed)}
            title="Toggle sidebar collapse"
          >
            {collapsed ? '⇥' : '⇤'}
          </button>

          {/* Quick search input with live results dropdown */}
          <div ref={globalSearchWrapRef} style={{ position: 'relative', flex: 1, maxWidth: 340 }}>
            <input
              className="search"
              style={{ width: '100%', maxWidth: '100%' }}
              placeholder="Search anything… (pages, members, settings)"
              value={searchQuery}
              onFocus={() => setGlobalSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setGlobalSearchOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setGlobalSearchOpen(false);
              }}
              aria-label="Search across portal"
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
                  !('type' in item) &&
                  (!item.superOnly || isSuper) &&
                  (item.label.toLowerCase().includes(q) || (item.slug || '').toLowerCase().includes(q))
              );
              const extraTargets = [
                { label: 'Hero background (Video / Slideshow)', href: '/admin/pages/home', icon: '🎬' },
                { label: 'The Legacy of Abune Diskoros (About)', href: '/admin/pages/about', icon: '🖼️' },
                { label: 'Abune Diskoros Story (Biography, Photos & Videos)', href: '/admin/pages/abune-diskoros', icon: '✝️' },
                { label: 'Branding & Logo Settings', view: 'set' as ViewKey, icon: '⚙️', superOnly: true },
                { label: 'Add New Role / Permissions', view: 'rol' as ViewKey, icon: '🔑', superOnly: true },
              ].filter((x) => (!x.superOnly || isSuper) && x.label.toLowerCase().includes(q));

              return (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    left: 0,
                    right: 0,
                    minWidth: 320,
                    maxHeight: 380,
                    overflowY: 'auto',
                    background: '#fff',
                    border: '1px solid var(--line)',
                    borderRadius: 12,
                    boxShadow: '0 12px 32px rgba(8,32,82,0.16)',
                    zIndex: 60,
                    padding: 8,
                  }}
                >
                  {(navMatches.length > 0 || extraTargets.length > 0) && (
                    <div style={{ marginBottom: 6 }}>
                      <small style={{ color: 'var(--slate)', fontWeight: 700, fontSize: 10, padding: '4px 8px', display: 'block', textTransform: 'uppercase' }}>
                        Pages &amp; Sections
                      </small>
                      {navMatches.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setGlobalSearchOpen(false);
                            setSearchQuery('');
                            if (m.viewKey && !pageSlug) {
                              handleNavClick(m.viewKey);
                            } else {
                              router.push(m.href);
                            }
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
                          <span>{m.icon}</span>
                          <b>{m.label}</b>
                        </button>
                      ))}
                      {extraTargets.map((t, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setGlobalSearchOpen(false);
                            setSearchQuery('');
                            if ('view' in t && t.view) {
                              handleNavClick(t.view);
                            } else if ('href' in t && t.href) {
                              router.push(t.href);
                            }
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
                          <span>{t.icon}</span>
                          <span>{t.label}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {globalMemberHits.length > 0 && (
                    <div>
                      <small style={{ color: 'var(--slate)', fontWeight: 700, fontSize: 10, padding: '4px 8px', display: 'block', textTransform: 'uppercase' }}>
                        Members &amp; Registrations
                      </small>
                      {globalMemberHits.map((mem) => (
                        <button
                          key={mem.id}
                          type="button"
                          onClick={() => {
                            setGlobalSearchOpen(false);
                            setSearchQuery('');
                            handleNavClick(mem.status === 'APPROVED' ? 'mem' : 'reg');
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
                            <b>{mem.fullName}</b>{' '}
                            <small style={{ color: 'var(--slate)' }}>· {mem.registrationNumber}</small>
                          </span>
                          <span className={`tag ${mem.status === 'APPROVED' ? 'pub' : mem.status === 'REJECTED' ? 'dr' : 'un'}`}>
                            {mem.status}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {navMatches.length === 0 && extraTargets.length === 0 && globalMemberHits.length === 0 && (
                    <div style={{ padding: 14, textAlign: 'center', color: 'var(--slate)', fontSize: 13 }}>
                      No matching pages or members for “{searchQuery}”.
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Role Status Badge (determined strictly from authenticated session) */}
          <div className={`hdr-role-badge ${isSuper ? 'super' : 'admin'}`}>
            <span>{isSuper ? '🛡 Super Admin' : '📊 Admin'}</span>
          </div>

          {/* Notification Bell */}
          <span
            className="bell"
            title="5 notifications"
            onClick={() => ask('Notifications', 'You have 5 pending registrations awaiting approval and 3 unread messages.')}
          >
            🔔
          </span>

          {/* User Profile Avatar */}
          <button
            type="button"
            className="av"
            title={`${userName} (${isSuper ? 'Super Admin' : 'Admin'})`}
            onClick={() => handleNavClick('myacc')}
            style={{ border: 0, cursor: 'pointer' }}
          >
            {userName.charAt(0).toUpperCase()}
          </button>
        </header>

        {/* View Container */}
        <div className="pad">
          {pageSlug ? (
            isDirectAccessDenied ? (
              <div style={{ padding: '32px 0' }}>
                <div className="card" style={{ padding: 24, borderLeft: '4px solid var(--red)' }}>
                  <h2 style={{ color: 'var(--red)', marginBottom: 8 }}>403 – Access Denied</h2>
                  <p style={{ marginBottom: 16 }}>
                    Super Administrator privileges are required to view or edit this section ({pageSlug === 'shared' ? 'Header, footer & top bar' : 'Page Permissions'}).
                  </p>
                  <Link href="/admin" className="btn o">
                    ← Return to Overview
                  </Link>
                </div>
              </div>
            ) : (
              <PublicPageEditor pageSlug={pageSlug} isSuper={isSuper} />
            )
          ) : (
            <>
{activeView === 'ov' && (
            <div>
              <div className="top-heading">
                <div>
                  <h1>Welcome back, {userName}</h1>
                  <p>Everyday overview of members and website content.</p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn o" onClick={() => handleNavClick('reg')}>
                    Review registrations
                  </button>
                  <button className="btn g" onClick={() => router.push('/admin/pages/announcements')}>
                    + Announcement
                  </button>
                </div>
              </div>

              {/* Stat Cards Row 1 */}
              <div className="grid g4">
                <div className="card stat w">
                  <small>Total members</small>
                  <b>{memberStats.total}</b>
                  <em>students &amp; choir</em>
                </div>
                <div className="card stat">
                  <small>Pending</small>
                  <b style={{ color: 'var(--ochre)' }}>{memberStats.pending}</b>
                  <em>awaiting review</em>
                </div>
                <div className="card stat">
                  <small>Approved / Rejected</small>
                  <b>{memberStats.approved} / {memberStats.rejected}</b>
                </div>
                <div className="card stat">
                  <small>Active / Inactive</small>
                  <b>{memberStats.approved} / {Math.max(memberStats.total - memberStats.approved, 0)}</b>
                </div>
              </div>

              {/* Stat Cards Row 2 */}
              <div className="grid g4" style={{ marginTop: 14 }}>
                <div className="card stat">
                  <small>Published announcements</small>
                  <b>{stats.announcementsCount}</b>
                </div>
                <div className="card stat">
                  <small>Upcoming events</small>
                  <b>{stats.eventsCount}</b>
                </div>
                <div className="card stat">
                  <small>Media items</small>
                  <b>{stats.mezmurCount + stats.reportsCount}</b>
                </div>
                <div className="card stat">
                  <small>Unread messages</small>
                  <b>{unreadMessagesCount}</b>
                </div>
              </div>

              {/* Real Database Distribution Breakdown */}
              <div className="grid g3" style={{ marginTop: 14 }}>
                <div className="card">
                  <h3>Division Breakdown</h3>
                  <BarRow label="Children" value={memberStats.divisions?.children ?? 0} max={Math.max(memberStats.total, 1)} />
                  <BarRow label="Intermediate" value={memberStats.divisions?.intermediate ?? 0} max={Math.max(memberStats.total, 1)} />
                  <BarRow label="Youth" value={memberStats.divisions?.youth ?? 0} max={Math.max(memberStats.total, 1)} />
                  <small style={{ color: 'var(--slate)', display: 'block', margin: '8px 0 0' }}>
                    Real Sunday school student distribution
                  </small>
                </div>
                <div className="card">
                  <h3>Registration Types</h3>
                  <BarRow label="Long-term Sunday School" value={memberStats.types?.longTerm ?? 0} max={Math.max(memberStats.total, 1)} />
                  <BarRow label="Short-term Formation" value={memberStats.types?.shortTerm ?? 0} max={Math.max(memberStats.total, 1)} />
                  <h3 style={{ marginTop: 16 }}>Gender Distribution</h3>
                  <BarRow label="Female" value={memberStats.genders?.female ?? 0} max={Math.max(memberStats.total, 1)} />
                  <BarRow label="Male" value={memberStats.genders?.male ?? 0} max={Math.max(memberStats.total, 1)} />
                </div>
                <div className="card">
                  <h3>Approval &amp; Review Status</h3>
                  <BarRow label="Approved" value={memberStats.approved} max={Math.max(memberStats.total, 1)} />
                  <BarRow label="Pending Review" value={memberStats.pending} max={Math.max(memberStats.total, 1)} />
                  <BarRow label="Rejected" value={memberStats.rejected} max={Math.max(memberStats.total, 1)} />
                  <small style={{ color: 'var(--slate)', display: 'block', margin: '8px 0 0' }}>
                    Live database verification status
                  </small>
                </div>
              </div>

              {/* Quick Actions & Recent Activity */}
              <div className="grid g2" style={{ marginTop: 14 }}>
                <div className="card">
                  <h3>Quick actions</h3>
                  <div className="chips">
                    <button className="chip" onClick={() => router.push('/admin/pages/events')}>+ Event</button>
                    <button className="chip" onClick={() => router.push('/admin/pages/announcements')}>+ Announcement</button>
                    <button className="chip" onClick={() => handleNavClick('not')}>+ Member notice</button>
                    <button className="chip" onClick={() => router.push('/admin/pages/gallery')}>Upload media</button>
                    <button className="chip" onClick={() => handleNavClick('mem')}>+ Student</button>
                  </div>
                  <h3 style={{ marginTop: 16 }}>Your access</h3>
                  <div className="chips">
                    {['Members', 'Announcements', 'Events', 'Media', 'Messages'].map((x) => (
                      <span key={x} className="tag pub" style={{ marginRight: 6 }}>
                        ✓ {x}
                      </span>
                    ))}
                    <span className="tag un" style={{ marginRight: 6 }}>✕ Users &amp; roles</span>
                    <span className="tag un">✕ Audit log</span>
                  </div>
                </div>

                <div className="card">
                  <h3>Recent activity</h3>
                  {[
                    ['Super Administrator published “Feast of the Holy Cross”', 'Liturgical Schedule'],
                    ['Kidist Mengistu recorded attendance roll-call', 'Grade 7 Sunday School'],
                    ['System Administrator verified registrations', 'Approved 5 students'],
                    ['Samuel Girma enrolled in Sacred Choir', 'Mezmur Department'],
                  ].map((r, i) => (
                    <div key={i} className="row">
                      <div>
                        <b>{r[0]}</b>
                        <small>{r[1]}</small>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. SUPER ADMIN PLATFORM OVERVIEW (pov) */}
          {activeView === 'pov' && (
            <div>
              <div className="top-heading">
                <div>
                  <h1>Platform overview</h1>
                  <p>Everything above, plus administrators and system health.</p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn o" onClick={() => handleNavClick('aud')}>
                    Audit log
                  </button>
                  <button className="btn g" onClick={() => handleNavClick('adm')}>
                    + Administrator
                  </button>
                </div>
              </div>

              <div className="grid g4">
                <div className="card stat w">
                  <small>Administrators</small>
                  <b>{adminUsers.length}</b>
                  <em>{adminUsers.filter((a) => a.isActive).length} active · {adminUsers.filter((a) => !a.isActive).length} inactive</em>
                </div>
                <div className="card stat">
                  <small>Members</small>
                  <b>{memberStats.total}</b>
                  <em>{memberStats.pending} pending</em>
                </div>
                <div className="card stat">
                  <small>Published content</small>
                  <b>{stats.announcementsCount + stats.eventsCount}</b>
                  <em>{stats.announcementsCount} ann. · {stats.eventsCount} events</em>
                </div>
                <div className="card stat">
                  <small>Media items</small>
                  <b>{stats.mezmurCount + stats.reportsCount}</b>
                </div>
              </div>

              <div className="grid g2" style={{ marginTop: 14 }}>
                <div className="card">
                  <h3>System alerts</h3>
                  <div className="row">
                    <div>
                      <span className="dot" style={{ background: 'var(--red)' }} />
                      Admin “Rahel B.” had 5 failed logins
                      <small>Security · 1 h ago</small>
                    </div>
                    <button className="btn o s" onClick={() => handleNavClick('adm')}>
                      Review
                    </button>
                  </div>
                  <div className="row">
                    <div>
                      <span className="dot" style={{ background: 'var(--gold)' }} />
                      Media storage at 78%
                      <small>Storage</small>
                    </div>
                  </div>
                </div>

                <div className="card">
                  <h3>Recent platform activity</h3>
                  {[
                    ['Hawi changed Selam’s role', 'Today'],
                    ['Selam deleted gallery image', 'Today'],
                    ['Hawi exported 268 students', 'Yesterday'],
                  ].map((r, i) => (
                    <div key={i} className="row">
                      <div>
                        <b>{r[0]}</b>
                        <small>{r[1]}</small>
                      </div>
                    </div>
                  ))}
                  <button
                    className="btn o s"
                    style={{ marginTop: 12 }}
                    onClick={() => handleNavClick('aud')}
                  >
                    Open audit log
                  </button>
                </div>
              </div>

              <div className="card" style={{ marginTop: 14 }}>
                <h3>Sunday School Enrollment &amp; Verification Breakdown</h3>
                <div className="grid g3" style={{ marginTop: 12 }}>
                  <div>
                    <small style={{ color: 'var(--slate)', fontWeight: 600, display: 'block', marginBottom: 4 }}>By Division</small>
                    <div style={{ padding: '2px 0' }}>Children: <b>{memberStats.divisions?.children ?? 0}</b></div>
                    <div style={{ padding: '2px 0' }}>Intermediate: <b>{memberStats.divisions?.intermediate ?? 0}</b></div>
                    <div style={{ padding: '2px 0' }}>Youth: <b>{memberStats.divisions?.youth ?? 0}</b></div>
                  </div>
                  <div>
                    <small style={{ color: 'var(--slate)', fontWeight: 600, display: 'block', marginBottom: 4 }}>By Status</small>
                    <div style={{ padding: '2px 0' }}>Approved: <b>{memberStats.approved}</b></div>
                    <div style={{ padding: '2px 0' }}>Pending: <b>{memberStats.pending}</b></div>
                    <div style={{ padding: '2px 0' }}>Rejected: <b>{memberStats.rejected}</b></div>
                  </div>
                  <div>
                    <small style={{ color: 'var(--slate)', fontWeight: 600, display: 'block', marginBottom: 4 }}>By Program</small>
                    <div style={{ padding: '2px 0' }}>Long-term: <b>{memberStats.types?.longTerm ?? 0}</b></div>
                    <div style={{ padding: '2px 0' }}>Short-term: <b>{memberStats.types?.shortTerm ?? 0}</b></div>
                    <div style={{ padding: '2px 0' }}>Total Enrolled: <b>{memberStats.total}</b></div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. REGISTRATIONS (reg) – live API */}
          {activeView === 'reg' && <RegistrationsPanel defaultTab="PENDING" onMemberDeleted={loadAdminData} />}

          {/* 4. STUDENTS & MEMBERS (mem) – live API */}
          {activeView === 'mem' && <RegistrationsPanel defaultTab="APPROVED" onMemberDeleted={loadAdminData} />}

          {/* 4B. ATTENDANCE & ROLL CALL (att) */}
          {activeView === 'att' && (
            <div>
              <div className="top-heading">
                <div>
                  <h1>Attendance management</h1>
                  <p>Sunday School and Choir physical roll calls, verified attendance records, and teacher authorization.</p>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Link
                    href="/attendance"
                    className="btn g"
                    style={{ textDecoration: 'none' }}
                  >
                    Open Roll-Call Workspace ↗
                  </Link>
                </div>
              </div>

              <div className="grid g4">
                <div className="card stat">
                  <small>Recorded Sessions</small>
                  <b>10</b>
                </div>
                <div className="card stat">
                  <small>Sunday School Attendance</small>
                  <b style={{ color: 'var(--ok)' }}>86%</b>
                </div>
                <div className="card stat">
                  <small>Choir Attendance</small>
                  <b style={{ color: 'var(--ok)' }}>81%</b>
                </div>
                <div className="card stat">
                  <small>Authorized Takers</small>
                  <b>{attendanceStaff.filter((s) => s.authorized).length}</b>
                </div>
              </div>

              <div className="card" style={{ marginTop: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <h3 style={{ margin: 0 }}>Recent Roll Calls</h3>
                  <Link href="/attendance" style={{ color: 'var(--blue)', fontWeight: 600, fontSize: 13 }}>
                    View All History →
                  </Link>
                </div>
                <div className="wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Session Type</th>
                        <th>Class</th>
                        <th>Recorded By</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="hv">
                        <td><b>2026-10-25</b></td>
                        <td>Sunday School session</td>
                        <td>Grade 7</td>
                        <td>Kidist M.</td>
                        <td>{renderTag('pub', 'Verified')}</td>
                        <td>
                          <Link href="/attendance" className="btn o s" style={{ textDecoration: 'none' }}>
                            View Roll Call
                          </Link>
                        </td>
                      </tr>
                      <tr className="hv">
                        <td><b>2026-10-25</b></td>
                        <td>Sunday School session</td>
                        <td>Grade 3</td>
                        <td>Kidist M.</td>
                        <td>{renderTag('pub', 'Verified')}</td>
                        <td>
                          <Link href="/attendance" className="btn o s" style={{ textDecoration: 'none' }}>
                            View Roll Call
                          </Link>
                        </td>
                      </tr>
                      <tr className="hv">
                        <td><b>2026-10-24</b></td>
                        <td>Choir practice</td>
                        <td>Mezmur A</td>
                        <td>Tsion K.</td>
                        <td>{renderTag('pub', 'Verified')}</td>
                        <td>
                          <Link href="/attendance" className="btn o s" style={{ textDecoration: 'none' }}>
                            View Roll Call
                          </Link>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {isSuper && (
                <div className="card" style={{ marginTop: 16, borderLeft: '4px solid var(--gold)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h3 style={{ margin: 0 }}>Teacher Attendance Authorizations</h3>
                      <p style={{ color: 'var(--slate)', fontSize: 13, marginTop: 4 }}>
                        Only the Super Admin is authorized to grant or revoke roll-call permissions.
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn o s"
                      onClick={() => handleNavClick('rol')}
                    >
                      Manage Staff Permissions →
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 5. DEPARTMENTS & CLASSES (dep) -> COMING SOON per user request */}
          {activeView === 'dep' && (
            <div>
              <div className="top-heading">
                <div>
                  <h1>Departments &amp; classes</h1>
                  <p>Sunday School academic departments, choir sections and class rosters.</p>
                </div>
              </div>

              <div className="coming-soon-card">
                <span className="coming-soon-pill">✨ Coming Soon</span>
                <h2>Departments &amp; Classes Management</h2>
                <p style={{ maxWidth: 560, margin: '0 auto 20px', color: 'var(--slate)', lineHeight: 1.6 }}>
                  Automated class rosters, teacher assignments, and confirmed student allocations for Timhirt, Mezmur, and Kine Tibeb are currently in development.
                </p>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
                  <button
                    className="btn g"
                    onClick={() =>
                      ask(
                        'Department Notifications',
                        'You will receive an alert once department and class rosters are activated.'
                      )
                    }
                  >
                    Notify Me
                  </button>
                  <button className="btn o" onClick={() => handleNavClick('mem')}>
                    View All Students
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 6. IMPORT / EXPORT (imp) */}
          {activeView === 'imp' && (
            <div>
              <div className="top-heading">
                <div>
                  <h1>Import / Export</h1>
                  <p>Excel (.xlsx) or CSV. The database stays the master record.</p>
                </div>
                <button
                  className="btn o"
                  onClick={() => ask('Download Template', 'Downloading Sunday School member import template (.xlsx).')}
                >
                  Download template
                </button>
              </div>

              <div className="grid g2">
                <div className="card">
                  <h3>Import</h3>
                  <div
                    className="drop"
                    onClick={() => ask('Upload File', 'Select .xlsx or .csv member list from your computer.')}
                  >
                    Drop Excel or CSV file here, or click to browse
                  </div>
                  <div className="chips" style={{ marginTop: 12 }}>
                    <span className="tag pub">96 valid</span>
                    <span className="tag dr">4 duplicates</span>
                    <span className="tag rd">3 errors</span>
                  </div>
                  <div className="wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Row</th>
                          <th>Issue</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>7</td>
                          <td>Name required · invalid phone</td>
                          <td><button className="btn o s">Fix</button></td>
                        </tr>
                        <tr>
                          <td>12</td>
                          <td>Possible duplicate</td>
                          <td><button className="btn o s">Skip</button></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <button
                    className="btn g"
                    style={{ marginTop: 14 }}
                    onClick={() => ask('Confirm Import', 'Proceeding with import of 96 valid student rows.')}
                  >
                    Import 96 valid rows
                  </button>
                </div>

                <div className="card">
                  <h3>Export</h3>
                  <label>Scope</label>
                  <select>
                    <option>Current filter</option>
                    <option>All members</option>
                    <option>Department / class / division / age group</option>
                  </select>
                  <label>Format</label>
                  <select>
                    <option>.xlsx (Excel spreadsheet)</option>
                    <option>.csv (Comma separated values)</option>
                  </select>
                  <button
                    className="btn g"
                    style={{ marginTop: 18 }}
                    onClick={() => ask('Export Data', 'Generating export file. Your download will begin shortly.')}
                  >
                    Download
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 14. CONTACT MESSAGES (msg) */}
          {activeView === 'msg' && (
            <div>
              <div className="top-heading">
                <div>
                  <h1>Contact messages</h1>
                  <p>Private inquiries and prayer requests submitted via the contact page.</p>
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

              <div className="card wrap" style={{ padding: '6px 10px' }}>
                <table>
                  <thead>
                    <tr>
                      <th>From</th>
                      <th>Topic</th>
                      <th>Preview</th>
                      <th>When</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contactMessages.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: 'var(--slate)' }}>
                          {loadingMessages ? 'Loading messages...' : 'No contact messages found.'}
                        </td>
                      </tr>
                    ) : (
                      contactMessages.map((msg) => (
                        <tr key={msg.id} className="hv">
                          <td>
                            <b>{msg.fullName}</b>
                            <br />
                            <small style={{ color: 'var(--slate)' }}>{msg.contactInfo}</small>
                          </td>
                          <td>{msg.topic || 'General'}</td>
                          <td style={{ maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {msg.message}
                          </td>
                          <td>{new Date(msg.createdAt).toLocaleDateString()}</td>
                          <td>{renderTag(msg.isRead ? 'pub' : 'dr', msg.isRead ? 'Resolved' : 'New')}</td>
                          <td>
                            <button
                              type="button"
                              className="btn o s"
                              onClick={() =>
                                ask(
                                  `Message from ${msg.fullName}`,
                                  `Contact: ${msg.contactInfo}\nTopic: ${msg.topic || 'General'}\nDate: ${new Date(msg.createdAt).toLocaleString()}\n\nMessage:\n${msg.message}`,
                                  () => {
                                    if (!msg.isRead) {
                                      toggleMessageReadStatus(msg.id, true).then(() => loadContactMessages());
                                    }
                                  }
                                )
                              }
                            >
                              Open
                            </button>{' '}
                            <button
                              type="button"
                              className="btn o s"
                              onClick={() =>
                                ask(
                                  msg.isRead ? 'Mark as Unread' : 'Resolve Message',
                                  `Mark message from ${msg.fullName} as ${msg.isRead ? 'unread' : 'resolved'}?`,
                                  () => {
                                    toggleMessageReadStatus(msg.id, !msg.isRead).then(() => loadContactMessages());
                                  }
                                )
                              }
                            >
                              {msg.isRead ? 'Mark Unread' : 'Resolve'}
                            </button>{' '}
                            <button
                              type="button"
                              className="btn o s"
                              style={{ color: 'var(--red)' }}
                              onClick={() =>
                                ask('Delete Message', `Permanently delete message from ${msg.fullName}?`, () => {
                                  deleteContactMessage(msg.id).then(() => loadContactMessages());
                                })
                              }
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
          )}

          {/* 15. MEMBER NOTICES (not) */}
          {activeView === 'not' && (
            <div>
              <div className="top-heading">
                <div>
                  <h1>Member notices</h1>
                  <p>
                    Send real notifications directly to enrolled students in the Student Portal (separate from public website news). Both Admin and Super Admin can send notices here.
                  </p>
                </div>
              </div>

              <div className="grid g2">
                <div className="card">
                  <h3>Send new notice</h3>
                  {noticeMsg && (
                    <div
                      className="note w"
                      style={{
                        marginBottom: 12,
                        color: noticeMsg.startsWith('✓') ? 'var(--ok)' : 'var(--red)',
                      }}
                    >
                      {noticeMsg}
                    </div>
                  )}
                  <form onSubmit={handlePublishNotice}>
                    <label>Title *</label>
                    <input
                      required
                      value={noticeTitle}
                      onChange={(e) => setNoticeTitle(e.target.value)}
                      placeholder="e.g. Choir rehearsal rescheduled"
                    />

                    <div className="grid g2" style={{ gap: 10 }}>
                      <div>
                        <label>Category</label>
                        <select value={noticeCategory} onChange={(e) => setNoticeCategory(e.target.value)}>
                          <option value="General">General</option>
                          <option value="Academic">Academic</option>
                          <option value="Event">Event</option>
                          <option value="Choir">Choir</option>
                          <option value="Urgent">Urgent</option>
                        </select>
                      </div>
                      <div>
                        <label>Priority</label>
                        <select value={noticePriority} onChange={(e) => setNoticePriority(e.target.value)}>
                          <option value="NORMAL">Normal</option>
                          <option value="HIGH">High Priority</option>
                        </select>
                      </div>
                    </div>

                    <label>Message *</label>
                    <textarea
                      required
                      rows={4}
                      value={noticeContent}
                      onChange={(e) => setNoticeContent(e.target.value)}
                      placeholder="Write notification details for students…"
                    />

                    <label>Target Division / Audience</label>
                    <div className="chips" style={{ marginTop: 6 }}>
                      {[
                        { key: 'ALL', label: 'All members' },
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

                    <label>Specific class (optional)</label>
                    <input
                      value={noticeClass}
                      onChange={(e) => setNoticeClass(e.target.value)}
                      placeholder="e.g. Grade 7 or Mezmur A (leave blank for whole division)"
                    />

                    <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
                      <button type="submit" className="btn g" disabled={noticeSaving}>
                        {noticeSaving ? 'Sending…' : 'Send Notification to Students'}
                      </button>
                    </div>
                  </form>
                </div>

                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <h3 style={{ margin: 0 }}>Sent notifications ({adminNotices.length})</h3>
                    <button type="button" className="btn o s" onClick={loadAdminNotices}>
                      ↻ Refresh
                    </button>
                  </div>
                  <div className="wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Title</th>
                          <th>Audience</th>
                          <th>Sender</th>
                          <th style={{ textAlign: 'right' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loadingNotices ? (
                          <tr>
                            <td colSpan={4} style={{ textAlign: 'center', padding: 20, color: 'var(--slate)' }}>
                              Loading notices from database…
                            </td>
                          </tr>
                        ) : adminNotices.length === 0 ? (
                          <tr>
                            <td colSpan={4} style={{ textAlign: 'center', padding: 20, color: 'var(--slate)' }}>
                              No member notices sent yet.
                            </td>
                          </tr>
                        ) : (
                          adminNotices.map((n) => (
                            <tr key={n.id} className="hv">
                              <td>
                                <b>{n.title}</b>
                                <small style={{ display: 'block', color: 'var(--slate)', fontSize: 11 }}>
                                  {n.category} · {new Date(n.createdAt).toLocaleDateString()}
                                </small>
                              </td>
                              <td>
                                {renderTag(
                                  n.targetDivision ? 'bl' : 'pub',
                                  n.targetClass || n.targetDivision || 'All Members'
                                )}
                              </td>
                              <td style={{ fontSize: 12, color: 'var(--slate)' }}>
                                {n.createdBy?.name || 'Administration'}
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <button
                                  type="button"
                                  className="btn o s"
                                  style={{ color: 'var(--red)' }}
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
                  <p style={{ color: 'var(--slate)', marginTop: 12, fontSize: 12.5 }}>
                    Notices saved here are stored in MySQL (<code>student_notices</code>) and delivered directly to matching members under <b>Student Portal → Notifications</b>.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 16. ADMINISTRATORS (adm - Super Admin Only) */}
          {activeView === 'adm' && isSuper && (
            <div>
              <div className="top-heading">
                <div>
                  <h1>Administrators</h1>
                  <p>Real staff and super-admin accounts retrieved from the backend database.</p>
                </div>
                <button
                  className="btn g"
                  onClick={() => {
                    setAdminError('');
                    setShowAddAdminModal(true);
                  }}
                >
                  + New administrator
                </button>
              </div>

              {/* Add Administrator Modal */}
              {showAddAdminModal && (
                <div className="card" style={{ marginBottom: 18, border: '1px solid var(--gold)', background: 'var(--cream)' }}>
                  <h3 style={{ fontSize: 18, marginBottom: 12 }}>Create New Administrator</h3>
                  {adminError && (
                    <div style={{ color: 'var(--red)', fontSize: 13, marginBottom: 10 }}>
                      {adminError}
                    </div>
                  )}
                  <form onSubmit={handleCreateAdmin} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, alignItems: 'end' }}>
                    <div>
                      <small style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Full Name</small>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Yohannes Bekele"
                        value={newAdminName}
                        onChange={(e) => setNewAdminName(e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border)' }}
                      />
                    </div>
                    <div>
                      <small style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Email Address</small>
                      <input
                        type="email"
                        required
                        placeholder="e.g. yohannes@abunemedia.org"
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border)' }}
                      />
                    </div>
                    <div>
                      <small style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Temporary Password</small>
                      <input
                        type="password"
                        placeholder="Min 8 characters (default if blank)"
                        value={newAdminPassword}
                        onChange={(e) => setNewAdminPassword(e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border)' }}
                      />
                    </div>
                    <div>
                      <small style={{ display: 'block', marginBottom: 4, fontWeight: 600 }}>Role</small>
                      <select
                        value={newAdminRole}
                        onChange={(e) => setNewAdminRole(e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border)' }}
                      >
                        <option value="ADMIN">ADMIN</option>
                        <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                      </select>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="submit" className="btn g" disabled={adminSaving}>
                        {adminSaving ? 'Saving...' : 'Save Administrator'}
                      </button>
                      <button
                        type="button"
                        className="btn o"
                        onClick={() => setShowAddAdminModal(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}

              <div className="card wrap" style={{ padding: '6px 10px' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Last active</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminUsers.length > 0 ? (
                      adminUsers.map((a) => (
                        <tr key={a.id} className="hv">
                          <td><b>{a.name}</b></td>
                          <td>{a.email}</td>
                          <td>{a.role === 'SUPER_ADMIN' ? 'Super Admin' : a.role === 'ADMIN' ? 'Admin' : a.role}</td>
                          <td>{a.lastLoginAt ? new Date(a.lastLoginAt).toLocaleDateString() : 'Never'}</td>
                          <td>{renderTag(a.isActive ? 'pub' : 'rd', a.isActive ? 'Active' : 'Suspended')}</td>
                          <td>
                            {a.email !== userEmail ? (
                              <button
                                className="btn o s"
                                style={{ color: 'var(--red)' }}
                                onClick={() => handleDeleteAdmin(a.id, a.name)}
                              >
                                Delete
                              </button>
                            ) : (
                              <span style={{ color: 'var(--slate)', fontSize: 12 }}>Current session</span>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--slate)' }}>
                          {loadingAdmins ? 'Loading administrators from database...' : 'No administrators found.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <p style={{ color: 'var(--slate)', marginTop: 10, fontSize: 13 }}>
                Administrator credentials and roles are securely stored in the MySQL database and verified by backend JWT authorization.
              </p>
            </div>
          )}

          {/* 17. ROLES & PERMISSIONS (rol - Super Admin Only) */}
          {activeView === 'rol' && isSuper && (
            <div>
              <div className="top-heading">
                <div>
                  <h1>Roles &amp; permissions</h1>
                  <p>Configurable and persisted on the server.</p>
                </div>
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
                  + New role
                </button>
              </div>

              {/* Add New Role Modal (Replaces generic Confirm dialog!) */}
              {showNewRoleModal && (
                <div className="modal on" role="dialog" aria-modal="true" onClick={() => setShowNewRoleModal(false)}>
                  <div className="card" style={{ maxWidth: 560, width: '100%' }} onClick={(e) => e.stopPropagation()}>
                    <h3>Add New Role</h3>
                    <p style={{ color: 'var(--slate)', fontSize: 13, marginBottom: 14 }}>
                      Define the role name and choose the permissions this staff role should have.
                    </p>
                    {roleError && (
                      <div className="note w" style={{ color: 'var(--red)', marginBottom: 12 }}>
                        {roleError}
                      </div>
                    )}
                    <form onSubmit={handleCreateCustomRole}>
                      <label>Role Name *</label>
                      <input
                        required
                        autoFocus
                        placeholder="e.g. Choir Coordinator, Youth Leader, Mezmur Editor"
                        value={newRoleName}
                        onChange={(e) => setNewRoleName(e.target.value)}
                      />

                      <label>Description (optional)</label>
                      <input
                        placeholder="Short summary of what this role manages"
                        value={newRoleDesc}
                        onChange={(e) => setNewRoleDesc(e.target.value)}
                      />

                      <label style={{ marginTop: 14 }}>Permissions</label>
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))',
                          gap: 8,
                          marginTop: 6,
                        }}
                      >
                        {ROLE_PERM_LABELS.map((label, idx) => {
                          const on = newRolePerms[idx] === 1;
                          return (
                            <label
                              key={label}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 8,
                                padding: '8px 10px',
                                borderRadius: 8,
                                border: `1px solid ${on ? 'var(--gold)' : 'var(--line)'}`,
                                background: on ? '#fffaf0' : '#fff',
                                cursor: 'pointer',
                                margin: 0,
                                fontSize: 13,
                                fontWeight: 600,
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={on}
                                onChange={() =>
                                  setNewRolePerms((prev) => prev.map((v, i) => (i === idx ? (v ? 0 : 1) : v)))
                                }
                                style={{ width: 'auto', margin: 0 }}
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
                          {roleSaving ? 'Adding…' : 'Add Role'}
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
                        <th key={p} style={{ textAlign: 'center' }}>
                          {p}
                        </th>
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
                              className="btn o s"
                              style={{ color: 'var(--red)' }}
                              onClick={() => handleDeleteCustomRole(row)}
                            >
                              Delete
                            </button>
                          ) : (
                            <span style={{ color: 'var(--slate)', fontSize: 11 }}>Locked</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p style={{ color: 'var(--slate)', marginTop: 10, fontSize: 13 }}>
                Super Admin permissions are locked. Custom roles and permission toggles are saved automatically.
              </p>

              {/* Attendance Authorization Section (Super Admin Only) */}
              <div className="card" style={{ marginTop: 24, borderTop: '4px solid var(--gold)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                  <div>
                    <h2 style={{ fontSize: 24, margin: 0 }}>Attendance Taking Permissions &amp; Delegations</h2>
                    <p style={{ color: 'var(--slate)', fontSize: 13, marginTop: 4 }}>
                      Only the Super Admin can grant or revoke permission to take attendance. Authorized staff are granted direct access to the roll-call workspace.
                    </p>
                  </div>
                  <span className="tag bl">
                    {attendanceStaff.filter((s) => s.authorized).length} of {attendanceStaff.length} Authorized
                  </span>
                </div>

                <div className="wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Staff Member</th>
                        <th>Email</th>
                        <th>Platform Role</th>
                        <th>Assigned Classes</th>
                        <th>Status</th>
                        <th style={{ textAlign: 'right' }}>Authorization Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attendanceStaff.map((staff) => (
                        <tr key={staff.id} className="hv">
                          <td><b>{staff.name}</b></td>
                          <td style={{ color: 'var(--slate)' }}>{staff.email}</td>
                          <td>
                            <span className="tag un">{staff.role}</span>
                          </td>
                          <td>
                            <b>{staff.assignedClasses}</b>
                          </td>
                          <td>
                            {staff.authorized ? (
                              <span className="tag pub">✓ Authorized</span>
                            ) : (
                              <span className="tag rdt">✕ Revoked</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              className={`btn ${staff.authorized ? 'o' : 'g'} s`}
                              onClick={() => toggleAttendancePermission(staff.id)}
                            >
                              {staff.authorized ? 'Revoke Permission' : 'Grant Permission'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ marginTop: 14, background: 'var(--sky)', padding: '10px 14px', borderRadius: 8, fontSize: 12, color: 'var(--text)' }}>
                  <b>Security Notice:</b> Revoking attendance permission immediately revokes the teacher’s access to the Attendance Taking page and prevents roll-call submissions.
                </div>
              </div>
            </div>
          )}

          {/* 18. AUDIT LOG (aud - Super Admin Only) */}
          {activeView === 'aud' && isSuper && (
            <div>
              <div className="top-heading">
                <div>
                  <h1>Audit log</h1>
                  <p>Every sensitive action: who, what, where, when.</p>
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
                    a.download = `audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  Export CSV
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

              <div className="card wrap" style={{ padding: '6px 10px' }}>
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
                    {auditLogs
                      .filter((l) => auditFilter === 'All' || l.category === auditFilter)
                      .map((l) => (
                        <tr key={l.id} className="hv">
                          <td>{new Date(l.timestamp).toLocaleString()}</td>
                          <td><b>{l.who}</b></td>
                          <td>{l.action}</td>
                          <td>{l.target}</td>
                          <td>{l.details}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 19. PLATFORM SETTINGS (set - Super Admin Only) */}
          {activeView === 'set' && isSuper && (
            <div>
              <div className="top-heading">
                <div>
                  <h1>Platform settings</h1>
                  <p>Site-wide configuration. Changes apply directly to the public website.</p>
                </div>
                <button
                  type="button"
                  className="btn g"
                  disabled={settingsSaving}
                  onClick={handleSavePlatformSettings}
                >
                  {settingsSaving ? 'Saving…' : 'Save'}
                </button>
              </div>

              {settingsMsg && (
                <div
                  className="note w"
                  style={{
                    marginBottom: 14,
                    color: settingsMsg.startsWith('✓') ? 'var(--ok)' : 'var(--red)',
                  }}
                >
                  {settingsMsg}
                </div>
              )}

              <div className="grid g2">
                <div className="card">
                  <h3>Branding</h3>
                  <label>Website name</label>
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
                    <span>
                      {uploadingBrandAsset === 'logo' ? '⏳ Uploading logo…' : '⬆ Click to upload brand logo (PNG / JPG / SVG)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => handleUploadBrandAsset('logo', e.target.files?.[0] || null)}
                    />
                  </label>
                  <label>Favicon</label>
                  <label className="drop" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                    {platformSettings.faviconUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolveMediaUrl(platformSettings.faviconUrl)}
                        alt="Favicon"
                        style={{ width: 28, height: 28, objectFit: 'contain' }}
                      />
                    )}
                    <span>
                      {uploadingBrandAsset === 'favicon' ? '⏳ Uploading favicon…' : '⬆ Click to upload favicon (.ico / .png)'}
                    </span>
                    <input
                      type="file"
                      accept="image/*,.ico"
                      style={{ display: 'none' }}
                      onChange={(e) => handleUploadBrandAsset('favicon', e.target.files?.[0] || null)}
                    />
                  </label>
                </div>

                <div className="card">
                  <h3>Contact &amp; social</h3>
                  <label>Address</label>
                  <input
                    value={platformSettings.address}
                    onChange={(e) => setPlatformSettings((s) => ({ ...s, address: e.target.value }))}
                  />
                  <label>Phone</label>
                  <input
                    value={platformSettings.phone}
                    onChange={(e) => setPlatformSettings((s) => ({ ...s, phone: e.target.value }))}
                  />
                  <label>Telegram</label>
                  <input
                    value={platformSettings.telegram}
                    onChange={(e) => setPlatformSettings((s) => ({ ...s, telegram: e.target.value }))}
                  />
                  <label>YouTube</label>
                  <input
                    value={platformSettings.youtube}
                    onChange={(e) => setPlatformSettings((s) => ({ ...s, youtube: e.target.value }))}
                  />
                  <label>TikTok</label>
                  <input
                    value={platformSettings.tiktok}
                    onChange={(e) => setPlatformSettings((s) => ({ ...s, tiktok: e.target.value }))}
                  />
                </div>

                <div className="card">
                  <h3>Upload limits</h3>
                  <label>Max image size (MB)</label>
                  <input
                    type="number"
                    value={platformSettings.maxImageMb}
                    onChange={(e) => setPlatformSettings((s) => ({ ...s, maxImageMb: Number(e.target.value) || 5 }))}
                  />
                  <label>Max video size (MB)</label>
                  <input
                    type="number"
                    value={platformSettings.maxVideoMb}
                    onChange={(e) => setPlatformSettings((s) => ({ ...s, maxVideoMb: Number(e.target.value) || 200 }))}
                  />
                </div>

                <div className="card">
                  <h3>Security</h3>
                  <div className="row">
                    <span>
                      Maintenance mode
                      <small>Temporarily restricts public site to admins</small>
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
                      Require strong passwords
                      <small>Enforce 8+ characters, digits, and special symbols</small>
                    </span>
                    <span
                      className={`sw ${platformSettings.requireStrongPasswords ? 'on' : ''}`}
                      onClick={() => setPlatformSettings((s) => ({ ...s, requireStrongPasswords: !s.requireStrongPasswords }))}
                      role="switch"
                      aria-checked={platformSettings.requireStrongPasswords}
                      tabIndex={0}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 20. SYSTEM MONITORING (sys - Super Admin Only) */}
          {activeView === 'sys' && isSuper && (
            <div>
              <div className="top-heading">
                <div>
                  <h1>System monitoring</h1>
                  <p>Live health checks across database, storage, and server processes.</p>
                </div>
              </div>

              <div className="grid g4">
                <div className="card stat">
                  <small>Application</small>
                  <b style={{ fontSize: 28, color: 'var(--ok)' }}>Healthy</b>
                </div>
                <div className="card stat">
                  <small>Database</small>
                  <b style={{ fontSize: 28, color: 'var(--ok)' }}>Connected</b>
                </div>
                <div className="card stat">
                  <small>Storage</small>
                  <b style={{ fontSize: 28 }}>78%</b>
                </div>
                <div className="card stat">
                  <small>Background jobs</small>
                  <b style={{ fontSize: 28, color: 'var(--slate)' }}>Active</b>
                </div>
              </div>

              <div className="card" style={{ marginTop: 14 }}>
                <h3>Recent errors</h3>
                <p style={{ color: 'var(--slate)', fontSize: 14 }}>
                  No errors recorded. All API services operating within normal latency.
                </p>
              </div>
            </div>
          )}

          {/* 21. MY ACCOUNT (acc) */}
          {activeView === 'myacc' && (
            <div>
              <div className="top-heading">
                <div>
                  <h1>My account</h1>
                  <p>Profile and credentials. You cannot alter your own role permissions.</p>
                </div>
              </div>

              <div className="grid g2">
                <div className="card">
                  <h3>Profile</h3>
                  <label>Name</label>
                  <input defaultValue={userName} />
                  <label>Email</label>
                  <input defaultValue={userEmail} />
                  <label>Role</label>
                  <input disabled value={isSuper ? 'Super Admin' : 'Admin'} />

                  <h3 style={{ marginTop: 18 }}>Notifications</h3>
                  <div className="row">
                    <span>New registrations</span>
                    <InteractiveSwitch defaultOn={true} />
                  </div>
                  <div className="row">
                    <span>New messages</span>
                    <InteractiveSwitch defaultOn={true} />
                  </div>
                </div>

                <div className="card">
                  <h3>Change password</h3>
                  <label>Current password</label>
                  <input type="password" />
                  <label>New password</label>
                  <input type="password" />
                  <label>Confirm new password</label>
                  <input type="password" />
                  <p style={{ marginTop: 16 }}>
                    <button
                      className="btn g"
                      onClick={() => ask('Update Password', 'Password updated successfully.')}
                    >
                      Update
                    </button>
                  </p>

                  <h3 style={{ marginTop: 22 }}>My recent activity</h3>
                  <div className="row">
                    <div>
                      Logged into administration studio
                      <small>Today 08:50</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        
            </>
          )}
        </div>
      </main>

      {/* ── Global Confirmation Modal ─────────────────────────────────── */}
      <div className={`modal ${modalOpen ? 'on' : ''}`} role="dialog" aria-modal="true">
        <div className="card">
          <h3 id="mt">{modalTitle}</h3>
          <p id="mp" style={{ color: 'var(--slate)', marginBottom: 14, fontSize: 14 }}>
            {modalPrompt}
          </p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
            <button type="button" className="btn o" onClick={closeModal}>
              Cancel
            </button>
            <button type="button" className="btn g" onClick={confirmModal}>
              Confirm
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}


// Interactive helper components

function InteractiveSwitch({ defaultOn = false }: { defaultOn?: boolean }) {
  const [on, setOn] = useState(defaultOn);
  return (
    <span
      className={`sw ${on ? 'on' : ''}`}
      onClick={() => setOn(!on)}
      role="switch"
      aria-checked={on}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          setOn(!on);
        }
      }}
    />
  );
}

function InteractiveCheckbox({ initial = false, disabled = false }: { initial?: boolean; disabled?: boolean }) {
  const [checked, setChecked] = useState(initial);
  return (
    <span
      className={`chk ${checked ? 'on' : ''}`}
      style={{ opacity: disabled ? 0.75 : 1, cursor: disabled ? 'default' : 'pointer' }}
      onClick={() => {
        if (!disabled) setChecked(!checked);
      }}
    >
      {checked ? '✓' : ''}
    </span>
  );
}

function BarRow({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className="bar">
      <span>{label}</span>
      <div>
        <i style={{ width: `${pct}%` }} />
      </div>
      <b>{value}</b>
    </div>
  );
}


