import { Router } from 'express';
import {
  recordAttendanceSession,
  getAttendanceSessions,
  getAttendanceSessionById,
  correctAttendanceRecord,
  getRosterForAttendance,
  getAttendanceStats,
} from './attendance.controller';
import { authenticate, authorizeAttendanceTaker } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  createAttendanceSessionSchema,
  correctAttendanceRecordSchema,
} from './attendance.schema';

const router = Router();

// All attendance routes require valid JWT authentication and attendance authorization
router.use(authenticate);
router.use(authorizeAttendanceTaker);

/**
 * @openapi
 * /api/attendance/stats:
 *   get:
 *     tags:
 *       - Attendance
 *     summary: Aggregate attendance analytics (rates, class breakdowns)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Attendance statistics retrieved
 *       401:
 *         description: Unauthorized
 */
router.get('/stats', getAttendanceStats);

/**
 * @openapi
 * /api/attendance/roster:
 *   get:
 *     tags:
 *       - Attendance
 *     summary: Get approved student list for taking roll-call
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Student roster retrieved
 *       401:
 *         description: Unauthorized
 */
router.get('/roster', getRosterForAttendance);

/**
 * @openapi
 * /api/attendance/sessions:
 *   get:
 *     tags:
 *       - Attendance
 *     summary: Query past attendance sessions with filters
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Attendance sessions retrieved
 *   post:
 *     tags:
 *       - Attendance
 *     summary: Record and finalize a new roll-call session
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Attendance session recorded
 */
router.get('/sessions', getAttendanceSessions);

router.post(
  '/sessions',
  validate({ body: createAttendanceSessionSchema }),
  recordAttendanceSession
);

/**
 * @openapi
 * /api/attendance/sessions/{id}:
 *   get:
 *     tags:
 *       - Attendance
 *     summary: Get session details with records and audit trail
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Session retrieved
 */
router.get('/sessions/:id', getAttendanceSessionById);

/**
 * @openapi
 * /api/attendance/sessions/{id}/correct:
 *   post:
 *     tags:
 *       - Attendance
 *     summary: Submit record correction with required audit log reason
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Record corrected
 */
router.post(
  '/sessions/:id/correct',
  validate({ body: correctAttendanceRecordSchema }),
  correctAttendanceRecord
);

export default router;
