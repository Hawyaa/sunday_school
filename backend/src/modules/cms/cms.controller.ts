import { Request, Response } from 'express';
import { sendSuccess, sendError } from '../../utils/response';
import {
  readCmsState,
  writeCmsState,
  appendAuditLog,
  type CmsRole,
} from './cms.store';

export function getPublicCms(_req: Request, res: Response): void {
  res.setHeader('Cache-Control', 'no-store');
  const state = readCmsState();
  sendSuccess(res, {
    pages: state.publishedPages,
    visibleSections: state.publishedVisibleSections,
    settings: state.settings,
    updatedAt: state.updatedAt,
  }, 'Public CMS content retrieved');
}

export function getAdminCmsPages(_req: Request, res: Response): void {
  const state = readCmsState();
  sendSuccess(res, {
    draftPages: state.draftPages,
    publishedPages: state.publishedPages,
    draftVisibleSections: state.draftVisibleSections,
    publishedVisibleSections: state.publishedVisibleSections,
    pagePermissions: state.pagePermissions,
    updatedAt: state.updatedAt,
  }, 'Admin CMS pages retrieved');
}

export function getCmsPageBySlug(req: Request, res: Response): void {
  const { slug } = req.params;
  const mode = req.query.mode === 'draft' ? 'draft' : 'published';
  const state = readCmsState();
  const page =
    mode === 'draft'
      ? (state.draftPages[slug] ?? state.publishedPages[slug] ?? null)
      : (state.publishedPages[slug] ?? null);
  const visibleSections =
    mode === 'draft'
      ? { ...state.publishedVisibleSections, ...state.draftVisibleSections }
      : state.publishedVisibleSections;

  sendSuccess(res, {
    slug,
    page,
    visibleSections,
    updatedAt: state.updatedAt,
  }, 'CMS page retrieved');
}

export function saveCmsPage(req: Request, res: Response): void {
  const { slug } = req.params;
  const { page, visibleSections, publish } = req.body || {};

  if (!slug || !page) {
    sendError(res, 'Page slug and page payload are required', 400);
    return;
  }

  let state = readCmsState();
  state.draftPages = { ...state.draftPages, [slug]: page };

  if (visibleSections && typeof visibleSections === 'object') {
    state.draftVisibleSections = { ...state.draftVisibleSections, ...visibleSections };
  }

  if (publish === true) {
    state.publishedPages = { ...state.publishedPages, [slug]: page };
    if (visibleSections && typeof visibleSections === 'object') {
      state.publishedVisibleSections = {
        ...state.publishedVisibleSections,
        ...visibleSections,
      };
    }
  }

  state = appendAuditLog(state, {
    who: req.admin?.name || req.admin?.email || 'Administrator',
    action: publish ? 'Publish Page' : 'Save Draft',
    target: `Page: ${slug}`,
    details: publish ? `Published live changes to "${slug}"` : `Saved draft for "${slug}"`,
    category: 'Content',
  });

  const saved = writeCmsState(state);
  sendSuccess(res, {
    slug,
    page,
    published: Boolean(publish),
    updatedAt: saved.updatedAt,
  }, publish ? 'Page published successfully' : 'Draft saved successfully');
}

export function getCmsSettings(_req: Request, res: Response): void {
  res.setHeader('Cache-Control', 'no-store');
  const state = readCmsState();
  sendSuccess(res, state.settings, 'Settings retrieved');
}

export function updateCmsSettings(req: Request, res: Response): void {
  const payload = req.body || {};
  let state = readCmsState();
  state.settings = {
    ...state.settings,
    ...payload,
  };

  state = appendAuditLog(state, {
    who: req.admin?.name || req.admin?.email || 'Super Admin',
    action: 'Update Settings',
    target: 'Platform Settings',
    details: `Updated site branding / configuration (${state.settings.websiteName})`,
    category: 'Settings',
  });

  const saved = writeCmsState(state);
  sendSuccess(res, saved.settings, 'Platform settings saved');
}

export function getCmsRoles(_req: Request, res: Response): void {
  const state = readCmsState();
  sendSuccess(res, {
    roles: state.roles,
    pagePermissions: state.pagePermissions,
  }, 'Roles and permissions retrieved');
}

export function createCmsRole(req: Request, res: Response): void {
  const { name, description, perms } = req.body || {};
  const trimmedName = typeof name === 'string' ? name.trim() : '';

  if (!trimmedName) {
    sendError(res, 'Role name is required', 400);
    return;
  }

  let state = readCmsState();
  const duplicate = state.roles.find(
    (r) => r.name.toLowerCase() === trimmedName.toLowerCase()
  );
  if (duplicate) {
    sendError(res, `Role "${trimmedName}" already exists`, 409);
    return;
  }

  const normalizedPerms = Array.isArray(perms)
    ? perms.slice(0, 11).map((v) => (v ? 1 : 0))
    : [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  while (normalizedPerms.length < 11) normalizedPerms.push(0);

  const newRole: CmsRole = {
    id: `role-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: trimmedName,
    description: typeof description === 'string' ? description.trim() : '',
    perms: normalizedPerms,
    locked: false,
  };

  state.roles = [...state.roles, newRole];
  state = appendAuditLog(state, {
    who: req.admin?.name || req.admin?.email || 'Super Admin',
    action: 'Create Role',
    target: newRole.name,
    details: `Created custom role "${newRole.name}"`,
    category: 'Permissions',
  });

  writeCmsState(state);
  sendSuccess(res, newRole, 'Role created successfully', 201);
}

export function updateCmsRole(req: Request, res: Response): void {
  const { id } = req.params;
  const { name, description, perms } = req.body || {};

  let state = readCmsState();
  const idx = state.roles.findIndex((r) => r.id === id);
  if (idx === -1) {
    sendError(res, 'Role not found', 404);
    return;
  }

  const target = state.roles[idx];
  if (target.locked) {
    sendError(res, 'Super Admin role permissions are locked', 403);
    return;
  }

  const updated: CmsRole = {
    ...target,
    ...(typeof name === 'string' && name.trim() ? { name: name.trim() } : {}),
    ...(typeof description === 'string' ? { description: description.trim() } : {}),
    ...(Array.isArray(perms)
      ? {
          perms: Array.from({ length: 11 }, (_, i) => (perms[i] ? 1 : 0)),
        }
      : {}),
  };

  state.roles = state.roles.map((r, i) => (i === idx ? updated : r));
  state = appendAuditLog(state, {
    who: req.admin?.name || req.admin?.email || 'Super Admin',
    action: 'Update Role',
    target: updated.name,
    details: `Updated permissions for "${updated.name}"`,
    category: 'Permissions',
  });

  writeCmsState(state);
  sendSuccess(res, updated, 'Role updated successfully');
}

export function deleteCmsRole(req: Request, res: Response): void {
  const { id } = req.params;
  let state = readCmsState();
  const target = state.roles.find((r) => r.id === id);

  if (!target) {
    sendError(res, 'Role not found', 404);
    return;
  }
  if (target.locked) {
    sendError(res, 'Built-in Super Admin role cannot be deleted', 403);
    return;
  }

  state.roles = state.roles.filter((r) => r.id !== id);
  state = appendAuditLog(state, {
    who: req.admin?.name || req.admin?.email || 'Super Admin',
    action: 'Delete Role',
    target: target.name,
    details: `Deleted custom role "${target.name}"`,
    category: 'Permissions',
  });

  writeCmsState(state);
  sendSuccess(res, null, 'Role deleted successfully');
}

export function updatePagePermissions(req: Request, res: Response): void {
  const { pagePermissions } = req.body || {};
  if (!pagePermissions || typeof pagePermissions !== 'object') {
    sendError(res, 'pagePermissions object is required', 400);
    return;
  }

  let state = readCmsState();
  state.pagePermissions = pagePermissions;
  state = appendAuditLog(state, {
    who: req.admin?.name || req.admin?.email || 'Super Admin',
    action: 'Update Page Access',
    target: 'Who can edit what',
    details: 'Updated page-level role access matrix',
    category: 'Permissions',
  });

  writeCmsState(state);
  sendSuccess(res, state.pagePermissions, 'Page permissions updated');
}

export function getCmsAuditLogs(_req: Request, res: Response): void {
  const state = readCmsState();
  sendSuccess(res, state.auditLogs, 'Audit logs retrieved');
}
