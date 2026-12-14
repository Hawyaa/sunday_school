import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth';
import {
  getPublicCms,
  getAdminCmsPages,
  getCmsPageBySlug,
  saveCmsPage,
  getCmsSettings,
  updateCmsSettings,
  getCmsRoles,
  createCmsRole,
  updateCmsRole,
  deleteCmsRole,
  updatePagePermissions,
  getCmsAuditLogs,
} from './cms.controller';

const router = Router();

// Public CMS endpoints (used by the public website)
router.get('/public', getPublicCms);
router.get('/settings', getCmsSettings);
router.get('/pages/:slug', getCmsPageBySlug);

// Authenticated Admin / Super Admin endpoints
router.get('/pages', authenticate, getAdminCmsPages);
router.put('/pages/:slug', authenticate, saveCmsPage);

router.put('/settings', authenticate, authorizeRoles('SUPER_ADMIN'), updateCmsSettings);

router.get('/roles', authenticate, authorizeRoles('SUPER_ADMIN'), getCmsRoles);
router.post('/roles', authenticate, authorizeRoles('SUPER_ADMIN'), createCmsRole);
router.put('/roles/:id', authenticate, authorizeRoles('SUPER_ADMIN'), updateCmsRole);
router.delete('/roles/:id', authenticate, authorizeRoles('SUPER_ADMIN'), deleteCmsRole);

router.put('/page-permissions', authenticate, authorizeRoles('SUPER_ADMIN'), updatePagePermissions);
router.get('/audit', authenticate, authorizeRoles('SUPER_ADMIN'), getCmsAuditLogs);

export default router;
