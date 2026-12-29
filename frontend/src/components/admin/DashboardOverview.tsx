'use client';

import React from 'react';
import { useAppStore } from '@/lib/store';
import type { DashboardStats, MemberStats } from '@/services/admin';
import type { CmsAuditEntry } from '@/lib/cmsStore';

export type DashboardNavTarget =
  | 'ov'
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
  | 'not'
  | 'msg'
  | 'adm'
  | 'rol'
  | 'aud'
  | 'set'
  | 'myacc';

interface DashboardOverviewProps {
  userName: string;
  isSuper: boolean;
  stats: DashboardStats;
  memberStats: MemberStats;
  unreadMessagesCount: number;
  auditLogs: CmsAuditEntry[];
  onNavigate: (view: DashboardNavTarget, openNew?: boolean) => void;
}

function formatWhen(iso: string, isAm: boolean): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return isAm ? 'አሁን' : 'Just now';
  if (diffMin < 60) return isAm ? `ከ${diffMin} ደቂቃ በፊት` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return isAm ? `ከ${diffHr} ሰዓት በፊት` : `${diffHr}h ago`;
  return new Date(ts).toLocaleDateString(isAm ? 'am-ET' : undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function translateActionLabel(action: string, isAm: boolean): string {
  if (!isAm) return action;
  const map: Record<string, string> = {
    'Published announcement': 'ማስታወቂያ ታትሟል',
    'Updated draft announcement': 'ረቂቅ ማስታወቂያ ተሻሽሏል',
    'Published event': 'መርሐ ግብር ታትሟል',
    'Saved draft event': 'ረቂቅ መርሐ ግብር ተቀምጧል',
    'Published report': 'ሪፖርት ታትሟል',
    'Saved draft report': 'ረቂቅ ሪፖርት ተቀምጧል',
    'Approved student registration': 'የተማሪ ምዝገባ ጸድቋል',
    'Reviewed registration': 'ምዝገባ ታይቷል',
    'New student registration': 'አዲስ የተማሪ ምዝገባ',
    'New contact message': 'አዲስ የመልእክት ጥያቄ',
  };
  return map[action] || action;
}

const ACTIVITY_DOT_COLOR: Record<string, string> = {
  announcement: '#C99A3B',
  event: '#2F5D9E',
  report: '#2E7D4F',
  member: '#8A6414',
  message: '#B3262E',
  audit: '#082052',
};

export function DashboardOverview({
  userName,
  isSuper,
  stats,
  memberStats,
  unreadMessagesCount,
  auditLogs,
  onNavigate,
}: DashboardOverviewProps) {
  const { locale } = useAppStore();
  const isAm = locale === 'am';
  const liveUnread = Math.max(unreadMessagesCount, stats.unreadMessagesCount ?? 0);

  const activityFeed = React.useMemo(() => {
    const dbItems = (stats.recentActivities || []).map((item) => ({
      id: item.id,
      type: item.type,
      label: translateActionLabel(item.action, isAm),
      detail: item.title,
      timestamp: item.timestamp,
    }));

    const auditItems = isSuper
      ? auditLogs.slice(0, 4).map((log) => ({
          id: `aud-${log.id}`,
          type: 'audit',
          label: `${log.who} · ${log.action}`,
          detail: log.target,
          timestamp: log.timestamp,
        }))
      : [];

    return [...dbItems, ...auditItems]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 7);
  }, [stats.recentActivities, auditLogs, isSuper, isAm]);

  const summaryCards: Array<{
    label: string;
    value: number;
    hint: string;
    target: DashboardNavTarget;
    accent?: boolean;
  }> = [
    {
      label: isAm ? 'ጠቅላላ ማስታወቂያዎች' : 'Total Announcements',
      value: stats.announcementsCount,
      hint: isAm ? 'ማስታወቂያዎችን ለማስተዳደር ይጫኑ' : 'Click to manage notices',
      target: 'c-ann',
      accent: true,
    },
    {
      label: isAm ? 'ጠቅላላ መርሐ ግብሮች' : 'Total Events',
      value: stats.eventsCount,
      hint: isAm ? 'ጉባኤያትና በዓላት' : 'Gatherings & feast days',
      target: 'c-evt',
    },
    {
      label: isAm ? 'ጠቅላላ ሪፖርቶች' : 'Total Reports',
      value: stats.reportsCount,
      hint: isAm ? 'ይፋዊ ሰነዶችና ፋይሎች' : 'Official documents & files',
      target: 'c-rep',
    },
    {
      label: isAm ? 'ንቁ መምህራን' : 'Active Teachers',
      value: stats.teachersCount ?? 0,
      hint: isSuper
        ? isAm
          ? 'መምህራንንና አስተዳዳሪዎችን ለማስተዳደር ይጫኑ'
          : 'Click to manage staff'
        : isAm
        ? 'የትምህርትና የመገኘት ክትትል ባለሙያዎች'
        : 'Attendance & teaching staff',
      target: isSuper ? 'adm' : 'att',
    },
  ];

  const quickActions: Array<{
    label: string;
    primary?: boolean;
    onClick: () => void;
  }> = [
    {
      label: isAm ? '+ ማስታወቂያ ጨምር' : '+ Add Announcement',
      primary: true,
      onClick: () => onNavigate('c-ann', true),
    },
    { label: isAm ? '+ መርሐ ግብር ጨምር' : '+ Add Event', onClick: () => onNavigate('c-evt', true) },
    { label: isAm ? '+ ሪፖርት ጨምር' : '+ Add Report', onClick: () => onNavigate('c-rep', true) },
    { label: isAm ? '+ ትምህርት ጨምር' : '+ Add Teaching', onClick: () => onNavigate('c-tch', true) },
    { label: isAm ? '+ ፎቶ ጫን' : '+ Upload Photo', onClick: () => onNavigate('c-gal', true) },
    { label: isAm ? 'ለተማሪዎች መልእክት ላክ' : 'Send Student Notice', onClick: () => onNavigate('not') },
    ...(isSuper
      ? [
          {
            label: isAm ? '+ አስተዳዳሪ ጨምር' : '+ Add Administrator',
            onClick: () => onNavigate('adm', true),
          },
          { label: isAm ? 'የድረ-ገጽ ቅንብሮች' : 'Website Settings', onClick: () => onNavigate('set') },
        ]
      : []),
  ];

  return (
    <div className={isAm ? 'am' : ''}>
      <div className="top-heading">
        <div>
          <h1>{isAm ? `እንኳን በደህና መጡ፣ ${userName}` : `Welcome back, ${userName}`}</h1>
          <p>
            {isSuper
              ? isAm
                ? 'የድረ-ገጹን ይዘት፣ አስተዳዳሪዎችን፣ ፈቃዶችን እና የድረ-ገጽ ቅንብሮችን በቀላሉ ከአንድ ቦታ ያስተዳድሩ።'
                : 'Manage website content, administrators, permissions, and site settings from one simple place.'
              : isAm
              ? 'ማስታወቂያዎችን፣ መርሐ ግብሮችን፣ ሪፖርቶችን፣ ትምህርቶችን፣ ፎቶዎችን እና የተማሪዎችን ጥያቄ በቀላሉ ያስተዳድሩ።'
              : 'Manage website announcements, events, reports, teachings, gallery photos, and student requests.'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn g" onClick={() => onNavigate('c-ann', true)}>
            {isAm ? '+ አዲስ ማስታወቂያ' : '+ New Announcement'}
          </button>
          {isSuper && (
            <button type="button" className="btn o" onClick={() => onNavigate('adm')}>
              {isAm ? 'አስተዳዳሪዎችን አስተዳድር' : 'Manage Administrators'}
            </button>
          )}
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div className="grid g4">
        {summaryCards.map((card) => (
          <button
            key={card.label}
            type="button"
            className={`card stat ${card.accent ? 'w' : ''} simple-stat-btn`}
            onClick={() => onNavigate(card.target)}
          >
            <small>{card.label}</small>
            <b>{card.value}</b>
            <em>{card.hint}</em>
          </button>
        ))}
      </div>

      {/* Pending Items Alerts */}
      {(memberStats.pending > 0 || liveUnread > 0) && (
        <div className="simple-attention-bar" style={{ marginTop: 16 }}>
          {memberStats.pending > 0 && (
            <div className="simple-attention-item">
              <div>
                <strong>
                  {isAm
                    ? `${memberStats.pending} የምዝገባ ጥያቄዎች በመጠባበቅ ላይ ናቸው`
                    : `${memberStats.pending} student registration${memberStats.pending === 1 ? '' : 's'} waiting`}
                </strong>
                <span>
                  {isAm
                    ? 'አዲስ የተመዘገቡ የሰንበት ትምህርት ቤት ተማሪዎችን ያጽድቁ ወይም ይገምግሙ'
                    : 'Approve or review new Sunday school applicants'}
                </span>
              </div>
              <button type="button" className="btn g s" onClick={() => onNavigate('reg')}>
                {isAm ? 'ይመልከቱ' : 'Review'}
              </button>
            </div>
          )}
          {liveUnread > 0 && (
            <div className="simple-attention-item">
              <div>
                <strong>
                  {isAm
                    ? `${liveUnread} ያልተነበቡ መልእክቶች አሉ`
                    : `${liveUnread} unread contact message${liveUnread === 1 ? '' : 's'}`}
                </strong>
                <span>
                  {isAm ? 'ከጎብኚዎች የተላኩ ጥያቄዎችና የጸሎት መልእክቶች' : 'Questions or prayer requests from visitors'}
                </span>
              </div>
              <button type="button" className="btn o s" onClick={() => onNavigate('msg')}>
                {isAm ? 'መልእክቶችን ክፈት' : 'Open Inbox'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Quick Actions & Real Recent Activity */}
      <div className="grid g2" style={{ marginTop: 16 }}>
        <div className="card">
          <h3>{isAm ? 'ፈጣን እርምጃዎች' : 'Quick Actions'}</h3>
          <p className="simple-card-sub">
            {isAm
              ? 'በድረ-ገጹ ላይ መፍጠር ወይም ማዘመን የሚፈልጉትን ይምረጡ።'
              : 'Choose what you want to create or update on the website.'}
          </p>
          <div className="simple-action-grid">
            {quickActions.map((act) => (
              <button
                key={act.label}
                type="button"
                className={act.primary ? 'btn g' : 'btn o'}
                style={{ justifyContent: 'center' }}
                onClick={act.onClick}
              >
                {act.label}
              </button>
            ))}
          </div>

          <div className="simple-summary-links">
            <button type="button" className="simple-link-pill" onClick={() => onNavigate('mem')}>
              {isAm ? 'ጠቅላላ ተማሪዎች፡' : 'Total Students:'} <b>{memberStats.approved}</b>
            </button>
            <button type="button" className="simple-link-pill" onClick={() => onNavigate('c-gal')}>
              {isAm ? 'የማዕከለ ስዕል ፎቶዎች፡' : 'Gallery Photos:'} <b>{stats.galleryPhotosCount ?? 0}</b>
            </button>
            <button type="button" className="simple-link-pill" onClick={() => onNavigate('c-tch')}>
              {isAm ? 'ትምህርቶች፡' : 'Teachings:'} <b>{stats.teachingsCount}</b>
            </button>
            <button type="button" className="simple-link-pill" onClick={() => onNavigate('c-mez')}>
              {isAm ? 'መዝሙራት፡' : 'Mezmurs:'} <b>{stats.mezmurCount}</b>
            </button>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <h3 style={{ margin: 0 }}>{isAm ? 'የቅርብ ጊዜ እንቅስቃሴዎች' : 'Recent Activity'}</h3>
            {isSuper && (
              <button type="button" className="btn o s" onClick={() => onNavigate('aud')}>
                {isAm ? 'ሙሉ መዝገብ' : 'Full Log'}
              </button>
            )}
          </div>
          <p className="simple-card-sub">
            {isAm ? 'ከአቡነ ሚዲያ ዳታቤዝ የተገኙ የቅርብ ጊዜ ዝመናዎች።' : 'Latest updates from the Abune Media database.'}
          </p>

          {activityFeed.length === 0 ? (
            <div className="simple-empty-box">
              {isAm
                ? 'እስካሁን የቅርብ ጊዜ እንቅስቃሴ የለም። ማስታወቂያ፣ መርሐ ግብር ወይም ሪፖርት ሲያትሙ እዚህ ይታያል።'
                : 'No recent updates recorded yet. When you publish an announcement, event, or report, it will appear here.'}
            </div>
          ) : (
            <div className="simple-activity-list">
              {activityFeed.map((act) => (
                <div key={act.id} className="row">
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                    <span
                      className="dot"
                      style={{
                        background: ACTIVITY_DOT_COLOR[act.type] || '#2F5D9E',
                        marginTop: 6,
                        flexShrink: 0,
                      }}
                    />
                    <div>
                      <b>{act.label}</b>
                      <small>{act.detail}</small>
                    </div>
                  </div>
                  <small style={{ whiteSpace: 'nowrap' }}>{formatWhen(act.timestamp, isAm)}</small>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
