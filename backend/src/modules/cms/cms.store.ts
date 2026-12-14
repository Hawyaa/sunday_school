import fs from 'fs';
import path from 'path';

export interface CmsRole {
  id: string;
  name: string;
  description?: string;
  perms: number[];
  locked?: boolean;
}

export interface CmsSettings {
  websiteName: string;
  logoUrl: string;
  faviconUrl: string;
  address: string;
  phone: string;
  telegram: string;
  youtube: string;
  tiktok: string;
  maxImageMb: number;
  maxVideoMb: number;
  maintenanceMode: boolean;
  requireStrongPasswords: boolean;
}

export interface CmsAuditEntry {
  id: string;
  timestamp: string;
  who: string;
  action: string;
  target: string;
  details: string;
  category: string;
}

export interface CmsState {
  draftPages: Record<string, any>;
  publishedPages: Record<string, any>;
  draftVisibleSections: Record<string, boolean>;
  publishedVisibleSections: Record<string, boolean>;
  settings: CmsSettings;
  roles: CmsRole[];
  pagePermissions: Record<string, Record<string, string>>;
  auditLogs: CmsAuditEntry[];
  updatedAt: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const STATE_FILE = path.join(DATA_DIR, 'cms-state.json');

export const DEFAULT_SETTINGS: CmsSettings = {
  websiteName: 'Abune Media',
  logoUrl: '/abun.jpg',
  faviconUrl: '/favicon.ico',
  address: 'Addis Ababa, Abune Wereda',
  phone: '+251 911 123 456',
  telegram: 'https://t.me/abune_media',
  youtube: 'https://youtube.com/@abune_media',
  tiktok: 'https://tiktok.com/@abune_media',
  maxImageMb: 5,
  maxVideoMb: 200,
  maintenanceMode: false,
  requireStrongPasswords: true,
};

export const DEFAULT_ROLES: CmsRole[] = [
  {
    id: 'super-admin',
    name: 'Super Admin',
    description: 'Full unrestricted platform access',
    perms: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    locked: true,
  },
  {
    id: 'admin',
    name: 'Admin',
    description: 'Manage members, content, and pages',
    perms: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
  },
  {
    id: 'content-editor',
    name: 'Content Editor',
    description: 'Create and edit public page content',
    perms: [1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0],
  },
  {
    id: 'media-manager',
    name: 'Media Manager',
    description: 'Manage gallery, mezmur, and teachings media',
    perms: [1, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0],
  },
];

function getInitialState(): CmsState {
  return {
    draftPages: {},
    publishedPages: {},
    draftVisibleSections: {},
    publishedVisibleSections: {},
    settings: { ...DEFAULT_SETTINGS },
    roles: [...DEFAULT_ROLES],
    pagePermissions: {},
    auditLogs: [
      {
        id: 'init-1',
        timestamp: new Date().toISOString(),
        who: 'System Administrator',
        action: 'System',
        target: 'CMS Engine',
        details: 'Live CMS persistence initialized',
        category: 'Settings',
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}

export function readCmsState(): CmsState {
  try {
    if (!fs.existsSync(STATE_FILE)) {
      const init = getInitialState();
      writeCmsState(init);
      return init;
    }
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<CmsState>;
    const base = getInitialState();
    return {
      draftPages: parsed.draftPages ?? base.draftPages,
      publishedPages: parsed.publishedPages ?? base.publishedPages,
      draftVisibleSections: parsed.draftVisibleSections ?? base.draftVisibleSections,
      publishedVisibleSections: parsed.publishedVisibleSections ?? base.publishedVisibleSections,
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      roles: Array.isArray(parsed.roles) && parsed.roles.length > 0 ? parsed.roles : base.roles,
      pagePermissions: parsed.pagePermissions ?? base.pagePermissions,
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : base.auditLogs,
      updatedAt: parsed.updatedAt ?? base.updatedAt,
    };
  } catch {
    return getInitialState();
  }
}

export function writeCmsState(state: CmsState): CmsState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const next: CmsState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };
  const tmpFile = `${STATE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(next, null, 2), 'utf8');
  fs.renameSync(tmpFile, STATE_FILE);
  return next;
}

export function appendAuditLog(
  state: CmsState,
  entry: Omit<CmsAuditEntry, 'id' | 'timestamp'>
): CmsState {
  const log: CmsAuditEntry = {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  const auditLogs = [log, ...(state.auditLogs || [])].slice(0, 200);
  return { ...state, auditLogs };
}
