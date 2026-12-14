import { NextRequest, NextResponse, connection } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');
const STATE_FILE = path.join(DATA_DIR, 'cms-state.json');

interface LocalCmsState {
  draftPages: Record<string, any>;
  publishedPages: Record<string, any>;
  draftVisibleSections: Record<string, boolean>;
  publishedVisibleSections: Record<string, boolean>;
  settings: Record<string, any>;
  roles: any[];
  pagePermissions: Record<string, Record<string, string>>;
  updatedAt: string;
}

const DEFAULT_STATE: LocalCmsState = {
  draftPages: {},
  publishedPages: {},
  draftVisibleSections: {},
  publishedVisibleSections: {},
  settings: {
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
  },
  roles: [
    { id: 'super-admin', name: 'Super Admin', description: 'Full unrestricted platform access', perms: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], locked: true },
    { id: 'admin', name: 'Admin', description: 'Manage members, content, and pages', perms: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0] },
    { id: 'content-editor', name: 'Content Editor', description: 'Create and edit public page content', perms: [1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0] },
    { id: 'media-manager', name: 'Media Manager', description: 'Manage gallery, mezmur, and teachings media', perms: [1, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0] },
  ],
  pagePermissions: {},
  updatedAt: new Date().toISOString(),
};

async function readState(): Promise<LocalCmsState> {
  try {
    const raw = await fs.readFile(STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
      roles: Array.isArray(parsed.roles) && parsed.roles.length > 0 ? parsed.roles : DEFAULT_STATE.roles,
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

async function writeState(state: LocalCmsState) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const next = { ...state, updatedAt: new Date().toISOString() };
  await fs.writeFile(STATE_FILE, JSON.stringify(next, null, 2), 'utf8');
  return next;
}

export async function GET() {
  await connection();
  const state = await readState();
  return NextResponse.json({ success: true, data: state }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function PUT(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const state = await readState();

  if (body.type === 'page' && body.slug && body.page) {
    state.draftPages = { ...state.draftPages, [body.slug]: body.page };
    if (body.visibleSections) {
      state.draftVisibleSections = { ...state.draftVisibleSections, ...body.visibleSections };
    }
    if (body.publish) {
      state.publishedPages = { ...state.publishedPages, [body.slug]: body.page };
      if (body.visibleSections) {
        state.publishedVisibleSections = { ...state.publishedVisibleSections, ...body.visibleSections };
      }
    }
  } else if (body.type === 'settings' && body.settings) {
    state.settings = { ...state.settings, ...body.settings };
  } else if (body.type === 'roles' && Array.isArray(body.roles)) {
    state.roles = body.roles;
  } else if (body.type === 'pagePermissions' && body.pagePermissions) {
    state.pagePermissions = body.pagePermissions;
  }

  const saved = await writeState(state);
  return NextResponse.json({ success: true, data: saved });
}
