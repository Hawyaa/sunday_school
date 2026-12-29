'use client';

/**
 * app/attendance/page.tsx — Abune Media Attendance Workspace
 *
 * Accessible to:
 *   - Teachers authorized to take attendance (canTakeAttendance: true)
 *   - Administrators (ADMIN)
 *   - Super Administrators (SUPER_ADMIN)
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getSession, clearSession } from '@/lib/auth';
import {
  fetchAttendanceRoster,
  fetchAttendanceSessions,
  fetchAttendanceSessionById,
  fetchAttendanceStats,
  recordAttendanceSession,
  correctAttendanceRecord,
  type AttendanceDivision,
  type AttendanceSessionSummary,
  type AttendanceSessionDetail,
  type AttendanceStats,
} from '@/services/attendance';
import './attendance.css';

interface StudentRecord {
  id: string;
  regNo: string;
  name: string;
}

const CLASS_ROSTER: Record<string, { g: string; d: string }> = {
  'Grade 3': { g: 'Sunday School', d: 'Timhirt' },
  'Grade 7': { g: 'Sunday School', d: 'Timhirt' },
  'Mezmur A': { g: 'Choir', d: 'Mezmur' },
};

function mapSessionTypeToApi(
  uiType: string
): 'SUNDAY_SERVICE' | 'SATURDAY_CLASS' | 'WEEKDAY_PRAYER' | 'SPECIAL_EVENT' {
  if (uiType === 'Choir practice' || uiType === 'Choir service') return 'SATURDAY_CLASS';
  if (uiType === 'Weekday prayer') return 'WEEKDAY_PRAYER';
  if (uiType === 'Special lesson') return 'SPECIAL_EVENT';
  return 'SUNDAY_SERVICE';
}

function formatSessionTypeLabel(apiType: string): string {
  switch (apiType) {
    case 'SUNDAY_SERVICE':
      return 'Sunday School session';
    case 'SATURDAY_CLASS':
      return 'Choir practice';
    case 'WEEKDAY_PRAYER':
      return 'Weekday prayer';
    case 'SPECIAL_EVENT':
      return 'Special lesson';
    default:
      return apiType;
  }
}

function apiErrorMessage(error: unknown): string {
  const responseMessage = (error as { response?: { data?: { message?: string } } })?.response?.data
    ?.message;
  return (
    responseMessage ||
    (error instanceof Error ? error.message : 'Attendance request failed. Please try again.')
  );
}

export default function AttendancePage() {
  const router = useRouter();

  // Navigation and layout
  const [activeTab, setActiveTab] = useState<'take' | 'hist' | 'rep'>('take');
  const [mobileOpen, setMobileOpen] = useState(false);

  // Authenticated user scope (real session from sessionStorage)
  const [roleScope, setRoleScope] = useState<'t' | 'a' | 's'>('t');
  const [userName, setUserName] = useState('Staff Member');
  const [assignedClasses, setAssignedClasses] = useState<string[]>([]);
  const [authReady, setAuthReady] = useState(false);

  // Roll call taking state
  const [selectedGroup, setSelectedGroup] = useState('Sunday School');
  const [selectedClass, setSelectedClass] = useState('Grade 7');
  const [selectedDivision, setSelectedDivision] = useState<AttendanceDivision>('YOUTH');
  const [sessionType, setSessionType] = useState('Sunday School session');
  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [listLoaded, setListLoaded] = useState(false);
  const [roster, setRoster] = useState<StudentRecord[]>([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [marks, setMarks] = useState<Record<string, 'P' | 'A'>>({});
  const [searchFilter, setSearchFilter] = useState('');
  const [currentFocusId, setCurrentFocusId] = useState<string | null>(null);

  // History & analytics state from real API
  const [sessions, setSessions] = useState<AttendanceSessionSummary[]>([]);
  const [stats, setStats] = useState<AttendanceStats | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [sessionDetail, setSessionDetail] = useState<AttendanceSessionDetail | null>(null);
  const [historyFrom, setHistoryFrom] = useState('');
  const [historyTo, setHistoryTo] = useState('');
  const [historyType, setHistoryType] = useState('all');
  const [historyClass, setHistoryClass] = useState('all');
  const [isEditingCorrection, setIsEditingCorrection] = useState(false);

  // Modal & Toast state
  const [toastMessage, setToastMessage] = useState('');
  const [toastActive, setToastActive] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalPrompt, setModalPrompt] = useState('');
  const [modalReasonInput, setModalReasonInput] = useState('');
  const [modalAction, setModalAction] = useState<(() => Promise<void> | void) | null>(null);
  const [correctionTarget, setCorrectionTarget] = useState<{
    student: StudentRecord;
    currentStatus: 'P' | 'A';
  } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setToastActive(true);
    window.setTimeout(() => setToastActive(false), 2600);
  }, []);

  const handleApiError = useCallback(
    (error: unknown) => {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 401) {
        clearSession();
        router.replace('/login?next=/attendance');
        return;
      }
      showToast(apiErrorMessage(error));
    },
    [router, showToast]
  );

  const loadSessions = useCallback(
    async (filters: {
      startDate?: string;
      endDate?: string;
      className?: string;
      sessionType?: string;
    } = {}) => {
      try {
        const res = await fetchAttendanceSessions({ ...filters, limit: 50 });
        setSessions(res.sessions);
      } catch (error) {
        handleApiError(error);
      }
    },
    [handleApiError]
  );

  const loadStats = useCallback(async () => {
    try {
      const s = await fetchAttendanceStats();
      if (s) setStats(s);
    } catch (error) {
      handleApiError(error);
    }
  }, [handleApiError]);

  // Verify per-tab sessionStorage session (allows Super Admin, Admin, and authorized Teachers)
  useEffect(() => {
    const session = getSession();
    if (!session?.accessToken || session.role === 'member') {
      router.replace('/login?next=/attendance');
      return;
    }

    const backendRole = session.user?.backendRole;
    if (backendRole === 'SUPER_ADMIN') {
      setRoleScope('s');
    } else if (backendRole === 'ADMIN') {
      setRoleScope('a');
    } else {
      setRoleScope('t');
    }

    if (session.user?.name) setUserName(session.user.name);
    if (Array.isArray(session.user?.assignedClasses)) {
      setAssignedClasses(session.user.assignedClasses);
    }

    setAuthReady(true);
    void loadSessions();
    void loadStats();
  }, [router, loadSessions, loadStats]);

  // Accessible classes for current user
  const availableClasses = useMemo(() => {
    return Object.keys(CLASS_ROSTER).filter((cls) => {
      const matchesGroup = !selectedGroup || CLASS_ROSTER[cls].g === selectedGroup;
      if (roleScope !== 't' || assignedClasses.length === 0) return matchesGroup;
      const allowed = assignedClasses.some((c) => c.toLowerCase() === cls.toLowerCase());
      return matchesGroup && allowed;
    });
  }, [selectedGroup, roleScope, assignedClasses]);

  // Duplicate session check for selected class/date/type
  const duplicateSession = useMemo(() => {
    const apiType = mapSessionTypeToApi(sessionType);
    return sessions.find(
      (s) =>
        s.className === selectedClass &&
        s.date.slice(0, 10) === sessionDate &&
        (s.sessionType === apiType || s.sessionType === sessionType)
    );
  }, [sessions, selectedClass, sessionDate, sessionType]);

  const presentCount = roster.filter((x) => marks[x.id] === 'P').length;
  const absentCount = roster.filter((x) => marks[x.id] === 'A').length;
  const unmarkedCount = roster.length - presentCount - absentCount;

  const loadRoster = async () => {
    setRosterLoading(true);
    setListLoaded(false);
    setMarks({});
    try {
      const members = await fetchAttendanceRoster({ division: selectedDivision });
      setRoster(
        members.map((m) => ({
          id: m.id,
          name: m.fullName,
          regNo: m.registrationNumber,
        }))
      );
      setListLoaded(true);
      setCurrentFocusId(members[0]?.id || null);
    } catch (error) {
      setRoster([]);
      handleApiError(error);
    } finally {
      setRosterLoading(false);
    }
  };

  const handleMark = (id: string, val: 'P' | 'A') => {
    setMarks((prev) => ({ ...prev, [id]: val }));
    const nextUnmarked = roster.find((x) => x.id !== id && !marks[x.id]);
    if (nextUnmarked) setCurrentFocusId(nextUnmarked.id);
  };

  const jumpToNext = () => {
    const next = roster.find((x) => !marks[x.id]);
    if (next) {
      setCurrentFocusId(next.id);
      const el = document.getElementById(`stu-${next.id}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const askSaveAttendance = () => {
    setCorrectionTarget(null);
    setModalTitle('Save Attendance?');
    setModalPrompt(
      `${selectedClass} · ${sessionType} on ${sessionDate}. Total ${roster.length} students: ${presentCount} present, ${absentCount} absent. Recorded under ${userName}.`
    );
    setModalAction(() => async () => {
      setSaving(true);
      try {
        await recordAttendanceSession({
          sessionType: mapSessionTypeToApi(sessionType),
          date: new Date(`${sessionDate}T09:00:00.000Z`).toISOString(),
          academicYear: '2026/2027',
          className: selectedClass,
          records: roster.map((s) => ({
            memberId: String(s.id),
            status: marks[s.id] === 'A' ? 'ABSENT' : 'PRESENT',
          })),
        });
        setListLoaded(false);
        setMarks({});
        await Promise.all([loadSessions(), loadStats()]);
        showToast('Attendance saved to database!');
      } catch (error) {
        handleApiError(error);
      } finally {
        setSaving(false);
      }
    });
    setModalOpen(true);
  };

  const askCorrection = (student: StudentRecord, currentVal: 'P' | 'A') => {
    setCorrectionTarget({ student, currentStatus: currentVal });
    setModalTitle('Correct Attendance Record?');
    setModalPrompt(
      `Switch ${student.name} (${student.regNo}) from ${
        currentVal === 'P' ? 'Present to Absent' : 'Absent to Present'
      }. A clear reason is required.`
    );
    setModalReasonInput('');
    setModalAction(null);
    setModalOpen(true);
  };

  const confirmCorrection = async () => {
    if (modalReasonInput.trim().length < 5) {
      showToast('Please write a reason of at least 5 characters.');
      return;
    }
    if (selectedSessionId && correctionTarget) {
      const nextStatus = correctionTarget.currentStatus === 'P' ? 'ABSENT' : 'PRESENT';
      setSaving(true);
      try {
        await correctAttendanceRecord(selectedSessionId, {
          memberId: correctionTarget.student.id,
          newStatus: nextStatus,
          reason: modalReasonInput.trim(),
        });
        const detail = await fetchAttendanceSessionById(selectedSessionId);
        setSessionDetail(detail);
        await Promise.all([loadSessions(), loadStats()]);
        setModalOpen(false);
        setCorrectionTarget(null);
        setIsEditingCorrection(false);
        showToast('Correction saved.');
      } catch (error) {
        handleApiError(error);
      } finally {
        setSaving(false);
      }
    }
  };

  const openSession = async (id: string) => {
    setSelectedSessionId(id);
    setSessionDetail(null);
    setIsEditingCorrection(false);
    try {
      const detail = await fetchAttendanceSessionById(id);
      setSessionDetail(detail);
    } catch (error) {
      handleApiError(error);
      setSelectedSessionId(null);
    }
  };

  const handleExportCSV = () => {
    const rows = [
      ['Date', 'Session', 'Class', 'Recorded By', 'Present', 'Absent', 'Attendance %'],
      ...sessions.map((s) => [
        s.date.slice(0, 10),
        formatSessionTypeLabel(s.sessionType),
        s.className,
        s.recordedBy,
        String(s.presentCount),
        String(s.absentCount),
        `${s.attendanceRate}%`,
      ]),
    ];
    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((r) => r.join(',')).join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Abune_Media_Attendance_${sessionDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Attendance report downloaded.');
  };

  if (!authReady) {
    return (
      <div className="att-root" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: 'var(--slate)' }}>Loading attendance workspace…</p>
      </div>
    );
  }

  return (
    <div className="att-root">
      {/* ── Left Sidebar ──────────────────────────────────────────────── */}
      <aside className={mobileOpen ? 'open' : ''}>
        <Link href="/" className="logo" title="Abune Media Home">
          <b>አ</b>
          <div>
            <span>Abune Media</span>
            <small>ATTENDANCE STUDIO</small>
          </div>
        </Link>

        {roleScope !== 't' && (
          <>
            <div className="grp">Administration</div>
            <button type="button" className="nav" onClick={() => router.push('/admin')}>
              ← Admin Dashboard
            </button>
            <button type="button" className="nav" onClick={() => router.push('/admin?view=mem')}>
              Students &amp; Members
            </button>
          </>
        )}

        <div className="grp">Attendance</div>
        <button
          type="button"
          className={`nav ${activeTab === 'take' && selectedSessionId === null ? 'on' : ''}`}
          onClick={() => {
            setActiveTab('take');
            setSelectedSessionId(null);
            setMobileOpen(false);
          }}
        >
          Take Attendance
        </button>
        <button
          type="button"
          className={`nav ${activeTab === 'hist' ? 'on' : ''}`}
          onClick={() => {
            setActiveTab('hist');
            setMobileOpen(false);
          }}
        >
          History &amp; Corrections
        </button>
        <button
          type="button"
          className={`nav ${activeTab === 'rep' ? 'on' : ''}`}
          onClick={() => {
            setActiveTab('rep');
            setSelectedSessionId(null);
            setMobileOpen(false);
          }}
        >
          Reports &amp; Summary
        </button>

        <div className="aside-footer">
          {roleScope !== 't' && (
            <Link href="/admin" className="nav" style={{ color: '#e3eef8', marginBottom: 6 }}>
              <span>Return to Dashboard</span>
            </Link>
          )}
          <Link href="/" className="nav" style={{ color: '#cfd6ee' }}>
            <span>View Public Website</span>
          </Link>
          <button
            type="button"
            className="nav"
            style={{ color: '#f8dcdc', marginTop: 4 }}
            onClick={() => {
              clearSession();
              router.push('/login');
            }}
          >
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ── Main Workspace ────────────────────────────────────────────── */}
      <main>
        <header>
          <button
            type="button"
            className="mob"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation drawer"
          >
            ☰
          </button>

          {roleScope !== 't' ? (
            <Link href="/admin" className="back-btn" title="Back to Admin Dashboard">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19 12H5M11 6l-6 6 6 6" />
              </svg>
              <span>Dashboard</span>
            </Link>
          ) : (
            <Link href="/" className="back-btn" title="Back to Abune Media Website">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19 12H5M11 6l-6 6 6 6" />
              </svg>
              <span>Main Website</span>
            </Link>
          )}

          <b className="serif" style={{ font: "700 22px 'Cormorant Garamond', Georgia, serif" }}>
            Attendance Workspace
          </b>

          <div className="sc">
            <b>
              {roleScope === 't'
                ? `${userName} · Teacher`
                : roleScope === 'a'
                ? `${userName} · Admin`
                : `${userName} · Super Admin`}
            </b>
            <span>
              {roleScope === 't' && assignedClasses.length > 0
                ? `Classes: ${assignedClasses.join(', ')}`
                : 'Access: All student groups'}
            </span>
          </div>

          <div className="av">{userName.charAt(0).toUpperCase()}</div>
        </header>

        <div className="pad">
          {/* 1. TAKE ATTENDANCE VIEW */}
          {activeTab === 'take' && selectedSessionId === null && (
            <div>
              <div className="top">
                <h1>Take attendance</h1>
                <p>Select a class and division below, load the students, and mark Present or Absent.</p>
              </div>

              <div className="card">
                <div className="setup">
                  <div>
                    <label>Group</label>
                    <select
                      value={selectedGroup}
                      onChange={(e) => {
                        const nextG = e.target.value;
                        setSelectedGroup(nextG);
                        const nextCls = Object.keys(CLASS_ROSTER).find((c) => CLASS_ROSTER[c].g === nextG) || 'Grade 7';
                        setSelectedClass(nextCls);
                        setSessionType(nextG === 'Choir' ? 'Choir practice' : 'Sunday School session');
                        setListLoaded(false);
                      }}
                    >
                      <option value="Sunday School">Sunday School</option>
                      <option value="Choir">Choir</option>
                    </select>
                  </div>

                  <div>
                    <label>Department</label>
                    <input disabled value={CLASS_ROSTER[selectedClass]?.d || '—'} />
                  </div>

                  <div>
                    <label>Student Division</label>
                    <select
                      value={selectedDivision}
                      onChange={(e) => {
                        setSelectedDivision(e.target.value as AttendanceDivision);
                        setListLoaded(false);
                        setRoster([]);
                      }}
                    >
                      <option value="CHILDREN">Children</option>
                      <option value="INTERMEDIATE">Intermediate</option>
                      <option value="YOUTH">Youth</option>
                    </select>
                  </div>

                  <div>
                    <label>Class</label>
                    <select
                      value={selectedClass}
                      onChange={(e) => {
                        setSelectedClass(e.target.value);
                        setListLoaded(false);
                      }}
                    >
                      {(availableClasses.length > 0 ? availableClasses : Object.keys(CLASS_ROSTER)).map((cls) => (
                        <option key={cls} value={cls}>
                          {cls}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label>Session Type</label>
                    <select
                      value={sessionType}
                      onChange={(e) => {
                        setSessionType(e.target.value);
                        setListLoaded(false);
                      }}
                    >
                      {selectedGroup === 'Choir' ? (
                        <>
                          <option value="Choir practice">Choir practice</option>
                          <option value="Choir service">Choir service</option>
                        </>
                      ) : (
                        <>
                          <option value="Sunday School session">Sunday School session</option>
                          <option value="Special lesson">Special lesson</option>
                        </>
                      )}
                    </select>
                  </div>

                  <div>
                    <label>Date</label>
                    <input
                      type="date"
                      value={sessionDate}
                      onChange={(e) => {
                        setSessionDate(e.target.value);
                        setListLoaded(false);
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    className="btn g"
                    disabled={Boolean(duplicateSession) || rosterLoading}
                    onClick={() => void loadRoster()}
                  >
                    {rosterLoading ? 'Loading students…' : 'Load students'}
                  </button>
                </div>
              </div>

              {duplicateSession && (
                <div className="note w" style={{ marginTop: 14 }}>
                  <b>Attendance already saved</b> for {selectedClass} on {sessionDate} (recorded by {duplicateSession.recordedBy}).
                  {' '}
                  <button
                    type="button"
                    style={{
                      background: 'none',
                      border: 0,
                      color: 'var(--blue)',
                      fontWeight: 600,
                      cursor: 'pointer',
                      textDecoration: 'underline',
                    }}
                    onClick={() => {
                      void openSession(duplicateSession.id);
                      setActiveTab('hist');
                    }}
                  >
                    Open session to review or correct →
                  </button>
                </div>
              )}

              {!listLoaded && !duplicateSession && (
                <div className="note" style={{ marginTop: 14 }}>
                  Choose the group, division, class, and date, then click <b>Load students</b> to start taking roll call.
                </div>
              )}

              {listLoaded && !duplicateSession && (
                <div className="card" style={{ marginTop: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                    <div>
                      <h3 style={{ margin: 0 }}>
                        {selectedClass} · {sessionType}
                      </h3>
                      <span style={{ color: 'var(--slate)' }}>
                        {sessionDate} · {roster.length} approved students
                      </span>
                    </div>
                    <input
                      placeholder="Find student name or ID…"
                      style={{ maxWidth: 220 }}
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                    />
                  </div>

                  <div className="stats">
                    <div className="stat p">
                      <small>Present</small>
                      <b>{presentCount}</b>
                    </div>
                    <div className="stat a">
                      <small>Absent</small>
                      <b>{absentCount}</b>
                    </div>
                    <div className="stat">
                      <small>Remaining</small>
                      <b>{unmarkedCount}</b>
                    </div>
                  </div>

                  <div className="prog">
                    <i
                      style={{
                        width: `${roster.length ? ((presentCount + absentCount) / roster.length) * 100 : 0}%`,
                      }}
                    />
                  </div>

                  <div style={{ marginTop: 12 }}>
                    {roster.length === 0 && (
                      <p className="note">No approved students found in the selected division.</p>
                    )}
                    {roster
                      .filter((st) => {
                        if (!searchFilter.trim()) return true;
                        const f = searchFilter.toLowerCase();
                        return st.name.toLowerCase().includes(f) || st.regNo.toLowerCase().includes(f);
                      })
                      .map((st, i) => {
                        const val = marks[st.id] || '';
                        const isFocused = currentFocusId === st.id && !val;
                        return (
                          <div key={st.id} id={`stu-${st.id}`} className={`rc ${val} ${isFocused ? 'cur' : ''}`}>
                            <span className="n">{i + 1}</span>
                            <div className="who">
                              <b>{st.name}</b>
                              <small>{st.regNo}</small>
                            </div>
                            <div className="pa">
                              <button
                                type="button"
                                className={`p ${val === 'P' ? 'on' : ''}`}
                                onClick={() => handleMark(st.id, 'P')}
                              >
                                ✓ Present
                              </button>
                              <button
                                type="button"
                                className={`a ${val === 'A' ? 'on' : ''}`}
                                onClick={() => handleMark(st.id, 'A')}
                              >
                                ✕ Absent
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {listLoaded && !duplicateSession && (
                <div className="bar">
                  <div className="c">
                    <span>
                      <b style={{ color: 'var(--ok)' }}>{presentCount}</b> present
                    </span>
                    <span>
                      <b style={{ color: 'var(--red)' }}>{absentCount}</b> absent
                    </span>
                    <span>
                      <b>{unmarkedCount}</b> left
                    </span>
                  </div>

                  {unmarkedCount > 0 && (
                    <button type="button" className="btn o s" onClick={jumpToNext}>
                      Next unmarked ↓
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn g"
                    disabled={unmarkedCount > 0 || roster.length === 0 || saving}
                    onClick={askSaveAttendance}
                  >
                    {unmarkedCount > 0 ? `Mark ${unmarkedCount} more to save` : 'Save attendance'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 2. HISTORY & CORRECTIONS VIEW */}
          {activeTab === 'hist' && (
            <div>
              {selectedSessionId !== null ? (
                sessionDetail ? (
                  <div>
                    <p style={{ marginBottom: 12 }}>
                      <button
                        type="button"
                        className="btn o s"
                        onClick={() => {
                          setSelectedSessionId(null);
                          setSessionDetail(null);
                          setIsEditingCorrection(false);
                        }}
                      >
                        ‹ Back to history
                      </button>
                    </p>

                    <div className="top" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
                      <div>
                        <h1>
                          {sessionDetail.className} · {sessionDetail.date.slice(0, 10)}
                        </h1>
                        <p>
                          {formatSessionTypeLabel(sessionDetail.sessionType)} · Recorded by{' '}
                          <b>{sessionDetail.recordedBy?.name || 'Teacher'}</b>
                        </p>
                      </div>
                      {isEditingCorrection ? (
                        <button type="button" className="btn o" onClick={() => setIsEditingCorrection(false)}>
                          Done editing
                        </button>
                      ) : (
                        <button type="button" className="btn g" onClick={() => setIsEditingCorrection(true)}>
                          Correct a record
                        </button>
                      )}
                    </div>

                    {(() => {
                      const presentRecords = sessionDetail.records.filter((r) => r.status === 'PRESENT');
                      const absentRecords = sessionDetail.records.filter((r) => r.status === 'ABSENT');
                      const total = sessionDetail.records.length;
                      const pct = total ? Math.round((presentRecords.length / total) * 100) : 0;

                      return (
                        <>
                          <div className="stats">
                            <div className="stat p">
                              <small>Present</small>
                              <b>{presentRecords.length}</b>
                            </div>
                            <div className="stat a">
                              <small>Absent</small>
                              <b>{absentRecords.length}</b>
                            </div>
                            <div className="stat">
                              <small>Attendance</small>
                              <b>{pct}%</b>
                            </div>
                          </div>

                          <div className="grid g2">
                            <div className="card">
                              <h3>Present ({presentRecords.length})</h3>
                              {presentRecords.map((record) => (
                                <div key={record.id} className="row">
                                  <div>
                                    <b>{record.member.fullName}</b>
                                    <small>{record.member.registrationNumber}</small>
                                  </div>
                                  {isEditingCorrection && (
                                    <button
                                      type="button"
                                      className="btn o s"
                                      onClick={() =>
                                        askCorrection(
                                          {
                                            id: record.member.id,
                                            name: record.member.fullName,
                                            regNo: record.member.registrationNumber,
                                          },
                                          'P'
                                        )
                                      }
                                    >
                                      Switch to Absent
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>

                            <div className="card">
                              <h3>Absent ({absentRecords.length})</h3>
                              {absentRecords.length > 0 ? (
                                absentRecords.map((record) => (
                                  <div key={record.id} className="row">
                                    <div>
                                      <b>{record.member.fullName}</b>
                                      <small>{record.member.registrationNumber}</small>
                                    </div>
                                    {isEditingCorrection && (
                                      <button
                                        type="button"
                                        className="btn o s"
                                        onClick={() =>
                                          askCorrection(
                                            {
                                              id: record.member.id,
                                              name: record.member.fullName,
                                              regNo: record.member.registrationNumber,
                                            },
                                            'A'
                                          )
                                        }
                                      >
                                        Switch to Present
                                      </button>
                                    )}
                                  </div>
                                ))
                              ) : (
                                <p style={{ color: 'var(--slate)', paddingTop: 6 }}>Nobody was absent.</p>
                              )}
                            </div>
                          </div>

                          <div className="card" style={{ marginTop: 14 }}>
                            <h3>Edit History</h3>
                            {sessionDetail.auditLogs && sessionDetail.auditLogs.length > 0 ? (
                              sessionDetail.auditLogs.map((h) => (
                                <div key={h.id} className="row">
                                  <div>
                                    <b style={{ color: 'var(--blue)' }}>
                                      {h.member?.fullName || 'Student'}: {h.previousStatus} → {h.newStatus}
                                    </b>
                                    <small>
                                      By {h.changedBy?.name || 'Staff'} · {new Date(h.timestamp).toLocaleString()} · “<em>{h.reason}</em>”
                                    </small>
                                  </div>
                                  <span className="tag dr">Corrected</span>
                                </div>
                              ))
                            ) : (
                              <p style={{ color: 'var(--slate)', paddingTop: 6 }}>
                                No corrections recorded for this session.
                              </p>
                            )}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                ) : (
                  <p className="note">Loading attendance record…</p>
                )
              ) : (
                <div>
                  <div className="top">
                    <h1>Attendance History &amp; Corrections</h1>
                    <p>Review past roll calls and make corrections with a documented reason.</p>
                  </div>

                  <div className="fl">
                    <input type="date" value={historyFrom} onChange={(e) => setHistoryFrom(e.target.value)} />
                    <input type="date" value={historyTo} onChange={(e) => setHistoryTo(e.target.value)} />
                    <select value={historyType} onChange={(e) => setHistoryType(e.target.value)}>
                      <option value="all">All session types</option>
                      <option value="SUNDAY_SERVICE">Sunday School sessions</option>
                      <option value="SATURDAY_CLASS">Choir practices</option>
                    </select>
                    <select value={historyClass} onChange={(e) => setHistoryClass(e.target.value)}>
                      <option value="all">All classes</option>
                      {Object.keys(CLASS_ROSTER).map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn o s"
                      onClick={() =>
                        void loadSessions({
                          startDate: historyFrom || undefined,
                          endDate: historyTo || undefined,
                          className: historyClass === 'all' ? undefined : historyClass,
                          sessionType: historyType === 'all' ? undefined : historyType,
                        })
                      }
                    >
                      Apply filters
                    </button>
                  </div>

                  <div className="card wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Session</th>
                          <th>Class</th>
                          <th>Taken By</th>
                          <th>Present</th>
                          <th>Absent</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sessions.length === 0 ? (
                          <tr>
                            <td colSpan={7} style={{ textAlign: 'center', padding: 24, color: 'var(--slate)' }}>
                              No attendance sessions found.
                            </td>
                          </tr>
                        ) : (
                          sessions.map((s) => (
                            <tr key={s.id} className="hv">
                              <td><b>{s.date.slice(0, 10)}</b></td>
                              <td>{formatSessionTypeLabel(s.sessionType)}</td>
                              <td>{s.className}</td>
                              <td>{s.recordedBy}</td>
                              <td><span className="tag pub">{s.presentCount}</span></td>
                              <td><span className={`tag ${s.absentCount > 0 ? 'rdt' : 'un'}`}>{s.absentCount}</span></td>
                              <td>
                                <button type="button" className="btn o s" onClick={() => void openSession(s.id)}>
                                  Open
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
            </div>
          )}

          {/* 3. REPORTS & SUMMARY VIEW */}
          {activeTab === 'rep' && (
            <div>
              <div className="top" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h1>Attendance Summary</h1>
                  <p>Real totals from recorded Sunday school and choir attendance sessions.</p>
                </div>
                <button type="button" className="btn g s" onClick={handleExportCSV}>
                  Export CSV
                </button>
              </div>

              <div className="grid g4">
                <div className="card">
                  <small style={{ color: 'var(--slate)', letterSpacing: '0.08em' }}>SESSIONS HELD</small>
                  <b style={{ font: "700 36px 'Cormorant Garamond', Georgia, serif", display: 'block', marginTop: 4 }}>
                    {stats?.totalSessions ?? 0}
                  </b>
                </div>
                <div className="card">
                  <small style={{ color: 'var(--slate)', letterSpacing: '0.08em' }}>PRESENT MARKS</small>
                  <b style={{ font: "700 36px 'Cormorant Garamond', Georgia, serif", display: 'block', marginTop: 4, color: 'var(--ok)' }}>
                    {stats?.presentRecords ?? 0}
                  </b>
                </div>
                <div className="card">
                  <small style={{ color: 'var(--slate)', letterSpacing: '0.08em' }}>ABSENT MARKS</small>
                  <b style={{ font: "700 36px 'Cormorant Garamond', Georgia, serif", display: 'block', marginTop: 4, color: 'var(--red)' }}>
                    {stats?.absentRecords ?? 0}
                  </b>
                </div>
                <div className="card">
                  <small style={{ color: 'var(--slate)', letterSpacing: '0.08em' }}>OVERALL ATTENDANCE</small>
                  <b style={{ font: "700 36px 'Cormorant Garamond', Georgia, serif", display: 'block', marginTop: 4 }}>
                    {stats?.overallRate ?? 0}%
                  </b>
                </div>
              </div>

              <div className="card wrap" style={{ marginTop: 14 }}>
                <h3 style={{ marginBottom: 10 }}>By Class</h3>
                {!stats || stats.classBreakdown.length === 0 ? (
                  <p style={{ color: 'var(--slate)' }}>No class attendance recorded yet.</p>
                ) : (
                  <table>
                    <thead>
                      <tr>
                        <th>Class</th>
                        <th>Sessions Held</th>
                        <th>Present Marks</th>
                        <th>Total Marks</th>
                        <th>Attendance Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.classBreakdown.map((item) => (
                        <tr key={item.className} className="hv">
                          <td><b>{item.className}</b></td>
                          <td>{item.sessionsCount}</td>
                          <td>{item.presentRecords}</td>
                          <td>{item.totalRecords}</td>
                          <td><span className="tag pub">{item.rate}%</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ── Confirmation & Correction Modal ──────────────────────────────── */}
      <div className={`modal ${modalOpen ? 'on' : ''}`} role="dialog" aria-modal="true">
        <div className="card">
          <h3>{modalTitle}</h3>
          <p style={{ color: 'var(--slate)', margin: '8px 0 14px', lineHeight: 1.5 }}>{modalPrompt}</p>

          {correctionTarget && (
            <div style={{ marginBottom: 14 }}>
              <label>Reason for Change *</label>
              <textarea
                rows={3}
                placeholder="Write why this record is being corrected (at least 5 characters)…"
                value={modalReasonInput}
                onChange={(e) => setModalReasonInput(e.target.value)}
              />
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
            <button
              type="button"
              className="btn o"
              disabled={saving}
              onClick={() => {
                setModalOpen(false);
                setCorrectionTarget(null);
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn g"
              disabled={saving}
              onClick={async () => {
                if (correctionTarget) {
                  await confirmCorrection();
                } else if (modalAction) {
                  await modalAction();
                  setModalOpen(false);
                }
              }}
            >
              {saving ? 'Saving…' : 'Confirm'}
            </button>
          </div>
        </div>
      </div>

      {/* ── Toast Notification ─────────────────────────────────────────── */}
      <div className={`toast ${toastActive ? 'on' : ''}`}>{toastMessage}</div>
    </div>
  );
}
