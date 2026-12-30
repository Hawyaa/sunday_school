import { Request, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { sendSuccess, sendError } from '../../utils/response';
import { Prisma, MemberStatus, AgeDivision, RegistrationType, Gender } from '@prisma/client';
import { hashPassword, comparePassword } from '../../utils/bcrypt';
import { generateAccessToken } from '../../utils/jwt';

/**
 * Generates an automated unique registration number:
 * Format: HMD-YYYY-XXXX (e.g. HMD-2026-0001)
 */
async function generateRegistrationNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `HMD-${currentYear}-`;

  const latestRegistration = await prisma.memberRegistration.findFirst({
    where: {
      registrationNumber: {
        startsWith: prefix,
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
    select: {
      registrationNumber: true,
    },
  });

  let nextSequence = 1;
  if (latestRegistration && latestRegistration.registrationNumber) {
    const parts = latestRegistration.registrationNumber.split('-');
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastNum)) {
      nextSequence = lastNum + 1;
    }
  }

  const paddedSequence = String(nextSequence).padStart(4, '0');
  return `${prefix}${paddedSequence}`;
}

/**
 * Public: Register a new member (Short-term or Long-term, Children, Intermediate, Youth)
 */
export async function registerMember(req: Request, res: Response): Promise<void> {
  const data = req.body;

  // ── Duplicate-check: reject if phone or full+christian name already exists ──
  if (data.phoneNumber && String(data.phoneNumber).trim()) {
    const existingPhone = await prisma.memberRegistration.findFirst({
      where: { phoneNumber: String(data.phoneNumber).trim() },
      select: { id: true },
    });
    if (existingPhone) {
      sendError(res, 'A registration with this phone number already exists. If you need help, contact the administration.', 409);
      return;
    }
  }
  if (data.fullName && data.christianName) {
    const existingName = await prisma.memberRegistration.findFirst({
      where: { fullName: String(data.fullName).trim(), christianName: String(data.christianName).trim() },
      select: { id: true },
    });
    if (existingName) {
      sendError(res, 'A registration with this full name and Christian name combination already exists.', 409);
      return;
    }
  }

  let registrationNumber = await generateRegistrationNumber();

  // Safeguard against potential collision
  let collisionCheck = await prisma.memberRegistration.findUnique({
    where: { registrationNumber },
  });
  while (collisionCheck) {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    registrationNumber = `HMD-${new Date().getFullYear()}-${randomSuffix}`;
    collisionCheck = await prisma.memberRegistration.findUnique({
      where: { registrationNumber },
    });
  }

  const passwordHash = data.password ? await hashPassword(data.password) : null;

  const newMember = await prisma.memberRegistration.create({
    data: {
      registrationNumber,
      registrationType: data.registrationType as RegistrationType,
      division: data.division as AgeDivision,
      fullName: data.fullName,
      christianName: data.christianName,
      gender: data.gender as Gender,
      age: data.age,
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
      motherName: data.motherName || null,
      phoneNumber: data.phoneNumber || null,
      photoUrl: data.photoUrl || null,
      schoolOrOccupation: data.schoolOrOccupation || null,
      passwordHash,

      confessionFather: data.confessionFather ? String(data.confessionFather).trim() : null,
      confessionChurch: data.confessionChurch || null,
      confessionAddress: data.confessionAddress || null,

      address: data.address,
      kebele: data.kebele || null,
      houseNumber: data.houseNumber || null,

      admissionDate: data.admissionDate ? new Date(data.admissionDate) : null,
      preferredDepartment: data.preferredDepartment || null,
      talentSkills: data.talentSkills || null,

      emergencyContactName: data.emergencyContactName,
      emergencyRelationship: data.emergencyRelationship || null,
      emergencyContactPhone: data.emergencyContactPhone,

      parentName: data.parentName || null,
      parentConsent: data.parentConsent ?? false,
      parentSignatureDate: data.parentSignatureDate ? new Date(data.parentSignatureDate) : null,

      youthCovenantAccepted: data.youthCovenantAccepted ?? false,
      youthSignatureDate: data.youthSignatureDate ? new Date(data.youthSignatureDate) : null,
    },
  });

  const { passwordHash: _, ...safeMember } = newMember;

  sendSuccess(
    res,
    safeMember,
    'የምዝገባ ማመልከቻዎ በተሳካ ሁኔታ ተልኳል (Registration submitted successfully)',
    201
  );
}

/**
 * Public: Member login using Name (or Registration Number / Phone) and Password
 */
export async function loginMember(req: Request, res: Response): Promise<void> {
  const { name, password } = req.body;
  const identifier = (name || '').trim();

  // Find member by full name, registration number, or phone number
  const member = await prisma.memberRegistration.findFirst({
    where: {
      OR: [
        { fullName: identifier },
        { registrationNumber: identifier },
        { phoneNumber: identifier },
      ],
    },
  });

  if (!member || !member.passwordHash) {
    sendError(res, 'የተሳሳተ ስም ወይም የይለፍ ቃል (Invalid name, registration number, or password)', 401);
    return;
  }

  const isPasswordValid = await comparePassword(password, member.passwordHash);
  if (!isPasswordValid) {
    sendError(res, 'የተሳሳተ ስም ወይም የይለፍ ቃል (Invalid name, registration number, or password)', 401);
    return;
  }

  // ── Status guard: only APPROVED members may log in ───────────────────────
  if (member.status === 'PENDING') {
    sendError(res, 'Your registration is awaiting administrative approval. Please check back later or contact the administration.', 403);
    return;
  }
  if (member.status === 'REJECTED') {
    sendError(res, 'Your registration was not approved. Please contact the administration for more information.', 403);
    return;
  }

  const accessToken = generateAccessToken({
    memberId: member.id,
    name: member.fullName,
    role: 'MEMBER',
  });

  const { passwordHash: _, ...safeMember } = member;

  sendSuccess(
    res,
    {
      accessToken,
      member: safeMember,
    },
    'እንኳን ደህና መጡ! ወደ ሲስተሙ በተሳካ ሁኔታ ገብተዋል (Login successful)'
  );
}

/**
 * Admin: List registered members with filtering, search, and pagination
 */
export async function getAdminMembers(req: Request, res: Response): Promise<void> {
  const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
  const limit = Math.min(200, Math.max(1, parseInt(req.query.limit as string, 10) || 10));
  const skip = (page - 1) * limit;

  const { division, registrationType, status, gender, search } = req.query;

  const whereClause: Prisma.MemberRegistrationWhereInput = {};

  if (division && typeof division === 'string' && division !== 'All') {
    whereClause.division = division as AgeDivision;
  }

  if (registrationType && typeof registrationType === 'string' && registrationType !== 'All') {
    whereClause.registrationType = registrationType as RegistrationType;
  }

  if (status && typeof status === 'string' && status !== 'All') {
    whereClause.status = status as MemberStatus;
  }

  if (gender && typeof gender === 'string' && gender !== 'All') {
    whereClause.gender = gender as Gender;
  }

  if (search && typeof search === 'string' && search.trim() !== '') {
    const term = search.trim();
    whereClause.OR = [
      { fullName: { contains: term } },
      { christianName: { contains: term } },
      { registrationNumber: { contains: term } },
      { phoneNumber: { contains: term } },
      { emergencyContactPhone: { contains: term } },
      { emergencyContactName: { contains: term } },
      { confessionFather: { contains: term } },
      { address: { contains: term } },
      { preferredDepartment: { contains: term } },
      { assignedClass: { contains: term } },
      { motherName: { contains: term } },
      { schoolOrOccupation: { contains: term } },
    ];
  }

  const [total, members] = await Promise.all([
    prisma.memberRegistration.count({ where: whereClause }),
    prisma.memberRegistration.findMany({
      where: whereClause,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const totalPages = Math.ceil(total / limit);

  sendSuccess(res, members, 'Members retrieved successfully', 200, {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  });
}

/**
 * Admin: Get member details by ID
 */
export async function getMemberById(req: Request, res: Response): Promise<void> {
  const { id } = req.params;

  const member = await prisma.memberRegistration.findUnique({
    where: { id },
  });

  if (!member) {
    sendError(res, 'Member registration record not found', 404);
    return;
  }

  sendSuccess(res, member, 'Member retrieved successfully');
}

/**
 * Admin: Update member details
 */
export async function updateMember(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const data = req.body;

  const existing = await prisma.memberRegistration.findUnique({ where: { id } });
  if (!existing) {
    sendError(res, 'Member registration record not found', 404);
    return;
  }

  const updated = await prisma.memberRegistration.update({
    where: { id },
    data: {
      ...(data.registrationType && { registrationType: data.registrationType }),
      ...(data.division && { division: data.division }),
      ...(data.status && { status: data.status }),
      ...(data.fullName !== undefined && { fullName: data.fullName }),
      ...(data.christianName !== undefined && { christianName: data.christianName }),
      ...(data.gender && { gender: data.gender }),
      ...(data.age !== undefined && { age: data.age }),
      ...(data.dateOfBirth !== undefined && {
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
      }),
      ...(data.motherName !== undefined && { motherName: data.motherName }),
      ...(data.phoneNumber !== undefined && { phoneNumber: data.phoneNumber }),
      ...(data.photoUrl !== undefined && { photoUrl: data.photoUrl }),
      ...(data.schoolOrOccupation !== undefined && { schoolOrOccupation: data.schoolOrOccupation }),
      ...(data.confessionFather !== undefined && { confessionFather: data.confessionFather }),
      ...(data.confessionChurch !== undefined && { confessionChurch: data.confessionChurch }),
      ...(data.confessionAddress !== undefined && { confessionAddress: data.confessionAddress }),
      ...(data.address !== undefined && { address: data.address }),
      ...(data.kebele !== undefined && { kebele: data.kebele }),
      ...(data.houseNumber !== undefined && { houseNumber: data.houseNumber }),
      ...(data.admissionDate !== undefined && {
        admissionDate: data.admissionDate ? new Date(data.admissionDate) : null,
      }),
      ...(data.preferredDepartment !== undefined && { preferredDepartment: data.preferredDepartment }),
      ...(data.talentSkills !== undefined && { talentSkills: data.talentSkills }),
      ...(data.emergencyContactName !== undefined && { emergencyContactName: data.emergencyContactName }),
      ...(data.emergencyRelationship !== undefined && { emergencyRelationship: data.emergencyRelationship }),
      ...(data.emergencyContactPhone !== undefined && { emergencyContactPhone: data.emergencyContactPhone }),
      ...(data.parentName !== undefined && { parentName: data.parentName }),
      ...(data.parentConsent !== undefined && { parentConsent: data.parentConsent }),
      ...(data.parentSignatureDate !== undefined && {
        parentSignatureDate: data.parentSignatureDate ? new Date(data.parentSignatureDate) : null,
      }),
      ...(data.youthCovenantAccepted !== undefined && { youthCovenantAccepted: data.youthCovenantAccepted }),
      ...(data.youthSignatureDate !== undefined && {
        youthSignatureDate: data.youthSignatureDate ? new Date(data.youthSignatureDate) : null,
      }),
      ...(data.approvedByName !== undefined && { approvedByName: data.approvedByName }),
      ...(data.approverRole !== undefined && { approverRole: data.approverRole }),
      ...(data.approvalDate !== undefined && {
        approvalDate: data.approvalDate ? new Date(data.approvalDate) : null,
      }),
      ...(data.chairmanName !== undefined && { chairmanName: data.chairmanName }),
      ...(data.chairmanApprovalDate !== undefined && {
        chairmanApprovalDate: data.chairmanApprovalDate ? new Date(data.chairmanApprovalDate) : null,
      }),
      ...(data.adminNotes !== undefined && { adminNotes: data.adminNotes }),
    },
  });

  sendSuccess(res, updated, 'Member updated successfully');
}

/**
 * Admin: Approve, Reject, or update approval status of a registration
 */
export async function updateMemberStatus(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const { status, approvedByName, approverRole, chairmanName, adminNotes } = req.body;

  const existing = await prisma.memberRegistration.findUnique({ where: { id } });
  if (!existing) {
    sendError(res, 'Member registration record not found', 404);
    return;
  }

  const now = new Date();
  const isApproved = status === 'APPROVED';

  const updated = await prisma.memberRegistration.update({
    where: { id },
    data: {
      status,
      approvedByName: approvedByName || (isApproved ? req.admin?.name : existing.approvedByName),
      approverRole: approverRole || (isApproved ? req.admin?.role : existing.approverRole),
      approvalDate: isApproved ? now : existing.approvalDate,
      chairmanName: chairmanName || existing.chairmanName,
      chairmanApprovalDate: chairmanName && isApproved ? now : existing.chairmanApprovalDate,
      adminNotes: adminNotes !== undefined ? adminNotes : existing.adminNotes,
    },
  });

  sendSuccess(
    res,
    updated,
    `Member registration status successfully updated to ${status}`
  );
}

/**
 * Admin: Get registration dashboard analytics and statistics
 */
export async function getMemberStats(_req: Request, res: Response): Promise<void> {
  const [
    total,
    pending,
    approved,
    rejected,
    children,
    intermediate,
    youth,
    shortTerm,
    longTerm,
    male,
    female,
  ] = await Promise.all([
    prisma.memberRegistration.count(),
    prisma.memberRegistration.count({ where: { status: 'PENDING' } }),
    prisma.memberRegistration.count({ where: { status: 'APPROVED' } }),
    prisma.memberRegistration.count({ where: { status: 'REJECTED' } }),
    prisma.memberRegistration.count({ where: { division: 'CHILDREN' } }),
    prisma.memberRegistration.count({ where: { division: 'INTERMEDIATE' } }),
    prisma.memberRegistration.count({ where: { division: 'YOUTH' } }),
    prisma.memberRegistration.count({ where: { registrationType: 'SHORT_TERM' } }),
    prisma.memberRegistration.count({ where: { registrationType: 'LONG_TERM' } }),
    prisma.memberRegistration.count({ where: { gender: 'MALE' } }),
    prisma.memberRegistration.count({ where: { gender: 'FEMALE' } }),
  ]);

  sendSuccess(res, {
    total,
    byStatus: {
      pending,
      approved,
      rejected,
    },
    byDivision: {
      children,
      intermediate,
      youth,
    },
    byType: {
      shortTerm,
      longTerm,
    },
    byGender: {
      male,
      female,
    },
  }, 'Member statistics retrieved');
}

/**
 * Admin: Export member registrations as CSV (supports UTF-8 Geez/Amharic characters for Excel)
 */
export async function exportMembersCsv(req: Request, res: Response): Promise<void> {
  const { division, registrationType, status } = req.query;

  const whereClause: Prisma.MemberRegistrationWhereInput = {};
  if (division && typeof division === 'string' && division !== 'All') {
    whereClause.division = division as AgeDivision;
  }
  if (registrationType && typeof registrationType === 'string' && registrationType !== 'All') {
    whereClause.registrationType = registrationType as RegistrationType;
  }
  if (status && typeof status === 'string' && status !== 'All') {
    whereClause.status = status as MemberStatus;
  }

  const members = await prisma.memberRegistration.findMany({
    where: whereClause,
    orderBy: { createdAt: 'desc' },
  });

  const headers = [
    'Registration Number',
    'Registration Type',
    'Division',
    'Status',
    'Full Name',
    'Christian Name',
    'Gender',
    'Age',
    'Phone Number',
    'Mother Name',
    'Address',
    'Kebele',
    'Confession Father',
    'Service Department',
    'Talent / Skills',
    'Emergency Contact Name',
    'Emergency Contact Phone',
    'Parent Name',
    'Parent Consent',
    'Youth Covenant Accepted',
    'Registration Date',
  ];

  const escapeCsv = (val: any): string => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = members.map((m) => [
    escapeCsv(m.registrationNumber),
    escapeCsv(m.registrationType),
    escapeCsv(m.division),
    escapeCsv(m.status),
    escapeCsv(m.fullName),
    escapeCsv(m.christianName),
    escapeCsv(m.gender),
    escapeCsv(m.age),
    escapeCsv(m.phoneNumber),
    escapeCsv(m.motherName),
    escapeCsv(m.address),
    escapeCsv(m.kebele),
    escapeCsv(m.confessionFather),
    escapeCsv(m.preferredDepartment),
    escapeCsv(m.talentSkills),
    escapeCsv(m.emergencyContactName),
    escapeCsv(m.emergencyContactPhone),
    escapeCsv(m.parentName),
    escapeCsv(m.parentConsent ? 'Yes' : 'No'),
    escapeCsv(m.youthCovenantAccepted ? 'Yes' : 'No'),
    escapeCsv(m.formFilledDate.toISOString().split('T')[0]),
  ]);

  const csvContent =
    '\uFEFF' + // UTF-8 BOM for Excel Amharic compatibility
    [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename=sunday-school-members-${new Date().toISOString().split('T')[0]}.csv`
  );
  res.status(200).send(csvContent);
}

/**
 * Admin: Delete member registration record
 */
export async function deleteMember(req: Request, res: Response): Promise<void> {
  const { id } = req.params;

  const existing = await prisma.memberRegistration.findUnique({ where: { id } });
  if (!existing) {
    sendError(res, 'Member registration record not found', 404);
    return;
  }

  // Safely unlink attendance audit logs before removing member record
  await prisma.attendanceAuditLog.updateMany({
    where: { memberId: id },
    data: { memberId: null },
  });

  await prisma.memberRegistration.delete({ where: { id } });

  sendSuccess(res, null, 'Member record deleted successfully');
}

/**
 * Member Portal: Get authenticated member's complete profile, stats, and badges
 */
export async function getCurrentMemberProfile(req: Request, res: Response): Promise<void> {
  const memberId = req.member?.id;
  if (!memberId) {
    sendError(res, 'Authentication required', 401);
    return;
  }

  const member = await prisma.memberRegistration.findUnique({
    where: { id: memberId },
    include: {
      attendanceRecords: {
        include: {
          session: true,
        },
      },
    },
  });

  if (!member) {
    sendError(res, 'Member profile not found', 404);
    return;
  }

  const totalSessions = member.attendanceRecords.length;
  const presentCount = member.attendanceRecords.filter((r) => r.status === 'PRESENT').length;
  const lateCount = member.attendanceRecords.filter((r) => r.status === 'LATE').length;
  const excusedCount = member.attendanceRecords.filter((r) => r.status === 'EXCUSED').length;
  const absentCount = member.attendanceRecords.filter((r) => r.status === 'ABSENT').length;
  const attendanceRate = totalSessions > 0 ? Math.round(((presentCount + lateCount) / totalSessions) * 100) : 100;

  // Unread notices count
  const unreadNotices = await prisma.studentNotice.count({
    where: {
      isRead: false,
      OR: [
        { targetMemberId: member.id },
        { targetDivision: member.division },
        { targetClass: member.assignedClass },
        {
          AND: [
            { targetMemberId: null },
            { targetDivision: null },
            { targetClass: null },
          ],
        },
      ],
    },
  });

  const { passwordHash: _, ...safeMember } = member;

  sendSuccess(
    res,
    {
      ...safeMember,
      stats: {
        totalSessions,
        presentCount,
        lateCount,
        excusedCount,
        absentCount,
        attendanceRate,
        unreadNotices,
      },
    },
    'Member profile retrieved successfully'
  );
}

/**
 * Member Portal: Update current member's contact, emergency, and security info
 */
export async function updateCurrentMemberProfile(req: Request, res: Response): Promise<void> {
  const memberId = req.member?.id;
  if (!memberId) {
    sendError(res, 'Authentication required', 401);
    return;
  }

  const {
    phoneNumber,
    address,
    kebele,
    houseNumber,
    schoolOrOccupation,
    confessionFather,
    confessionChurch,
    confessionAddress,
    preferredDepartment,
    talentSkills,
    emergencyContactName,
    emergencyRelationship,
    emergencyContactPhone,
    currentPassword,
    newPassword,
  } = req.body;

  const currentMember = await prisma.memberRegistration.findUnique({
    where: { id: memberId },
  });

  if (!currentMember) {
    sendError(res, 'Member not found', 404);
    return;
  }

  const updateData: Prisma.MemberRegistrationUpdateInput = {};

  if (phoneNumber !== undefined) updateData.phoneNumber = String(phoneNumber).trim() || null;
  if (address !== undefined) updateData.address = String(address).trim();
  if (kebele !== undefined) updateData.kebele = String(kebele).trim() || null;
  if (houseNumber !== undefined) updateData.houseNumber = String(houseNumber).trim() || null;
  if (schoolOrOccupation !== undefined) updateData.schoolOrOccupation = String(schoolOrOccupation).trim() || null;
  if (confessionFather !== undefined) updateData.confessionFather = String(confessionFather || '').trim() || null;
  if (confessionChurch !== undefined) updateData.confessionChurch = String(confessionChurch || '').trim() || null;
  if (confessionAddress !== undefined) updateData.confessionAddress = String(confessionAddress || '').trim() || null;
  if (preferredDepartment !== undefined) updateData.preferredDepartment = String(preferredDepartment || '').trim() || null;
  if (talentSkills !== undefined) updateData.talentSkills = String(talentSkills || '').trim() || null;
  if (emergencyContactName !== undefined) updateData.emergencyContactName = String(emergencyContactName).trim();
  if (emergencyRelationship !== undefined) updateData.emergencyRelationship = String(emergencyRelationship).trim() || null;
  if (emergencyContactPhone !== undefined) updateData.emergencyContactPhone = String(emergencyContactPhone).trim();

  // If updating password
  if (newPassword) {
    if (newPassword.length < 6) {
      sendError(res, 'Password must be at least 6 characters', 400);
      return;
    }
    if (currentMember.passwordHash && currentPassword) {
      const isMatch = await comparePassword(currentPassword, currentMember.passwordHash);
      if (!isMatch) {
        sendError(res, 'Current password is incorrect', 400);
        return;
      }
    }
    updateData.passwordHash = await hashPassword(newPassword);
  }

  const updated = await prisma.memberRegistration.update({
    where: { id: memberId },
    data: updateData,
  });

  const { passwordHash: _, ...safeMember } = updated;
  sendSuccess(res, safeMember, 'Profile updated successfully');
}

/**
 * Member Portal: Get notices targeted for the current member
 */
export async function getCurrentMemberNotices(req: Request, res: Response): Promise<void> {
  const member = req.member;
  if (!member) {
    sendError(res, 'Authentication required', 401);
    return;
  }

  const notices = await prisma.studentNotice.findMany({
    where: {
      OR: [
        { targetMemberId: member.id },
        { targetDivision: member.division as AgeDivision },
        { targetClass: member.assignedClass },
        {
          AND: [
            { targetMemberId: null },
            { targetDivision: null },
            { targetClass: null },
          ],
        },
      ],
    },
    include: {
      createdBy: {
        select: { id: true, name: true, role: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  sendSuccess(res, notices, 'Notices retrieved successfully');
}

/**
 * Member Portal: Mark a notice as read
 */
export async function markMemberNoticeRead(req: Request, res: Response): Promise<void> {
  const member = req.member;
  if (!member) {
    sendError(res, 'Authentication required', 401);
    return;
  }
  const { id } = req.params;

  const existing = await prisma.studentNotice.findUnique({ where: { id } });
  if (!existing) {
    sendError(res, 'Notice not found', 404);
    return;
  }

  const updated = await prisma.studentNotice.update({
    where: { id },
    data: { isRead: true },
  });

  sendSuccess(res, updated, 'Notice marked as read');
}

/**
 * Member Portal: Mark all visible notices as read
 */
export async function markAllMemberNoticesRead(req: Request, res: Response): Promise<void> {
  const member = req.member;
  if (!member) {
    sendError(res, 'Authentication required', 401);
    return;
  }

  await prisma.studentNotice.updateMany({
    where: {
      isRead: false,
      OR: [
        { targetMemberId: member.id },
        { targetDivision: member.division as AgeDivision },
        { targetClass: member.assignedClass },
        {
          AND: [
            { targetMemberId: null },
            { targetDivision: null },
            { targetClass: null },
          ],
        },
      ],
    },
    data: { isRead: true },
  });

  sendSuccess(res, null, 'All notices marked as read');
}

/**
 * Member Portal: Get full attendance history & statistics for current member
 */
export async function getCurrentMemberAttendance(req: Request, res: Response): Promise<void> {
  const memberId = req.member?.id;
  if (!memberId) {
    sendError(res, 'Authentication required', 401);
    return;
  }

  const records = await prisma.attendanceRecord.findMany({
    where: { memberId },
    include: {
      session: {
        select: {
          id: true,
          date: true,
          sessionType: true,
          className: true,
          academicYear: true,
        },
      },
    },
    orderBy: {
      session: {
        date: 'desc',
      },
    },
  });

  const total = records.length;
  const present = records.filter((r) => r.status === 'PRESENT').length;
  const late = records.filter((r) => r.status === 'LATE').length;
  const excused = records.filter((r) => r.status === 'EXCUSED').length;
  const absent = records.filter((r) => r.status === 'ABSENT').length;
  const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 100;

  sendSuccess(
    res,
    {
      records: records.map((r) => ({
        id: r.id,
        date: r.session.date,
        sessionType: r.session.sessionType,
        className: r.session.className,
        status: r.status,
        remarks: r.remarks,
        recordedAt: r.recordedAt,
      })),
      stats: {
        total,
        present,
        late,
        excused,
        absent,
        rate,
      },
    },
    'Attendance history retrieved successfully'
  );
}

export async function getAdminNotices(_req: Request, res: Response): Promise<void> {
  const notices = await prisma.studentNotice.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      createdBy: {
        select: { id: true, name: true, email: true, role: true },
      },
    },
  });
  sendSuccess(res, notices, 'Notices retrieved successfully');
}

export async function createAdminNotice(req: Request, res: Response): Promise<void> {
  const { title, content, category, priority, targetDivision, targetClass, targetMemberId } = req.body;
  const adminId = req.admin?.id;

  if (!title || !content) {
    sendError(res, 'Title and content are required', 400);
    return;
  }

  const validDivision =
    targetDivision === 'CHILDREN' || targetDivision === 'INTERMEDIATE' || targetDivision === 'YOUTH'
      ? (targetDivision as AgeDivision)
      : null;

  const notice = await prisma.studentNotice.create({
    data: {
      title: String(title).trim(),
      content: String(content).trim(),
      category: category ? String(category).trim() : 'General',
      priority: priority ? String(priority).trim() : 'NORMAL',
      targetDivision: validDivision,
      targetClass: targetClass ? String(targetClass).trim() : null,
      targetMemberId: targetMemberId || null,
      createdById: adminId || null,
    },
    include: {
      createdBy: {
        select: { id: true, name: true, email: true, role: true },
      },
    },
  });

  sendSuccess(res, notice, 'Notice created successfully', 201);
}

export async function deleteAdminNotice(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  await prisma.studentNotice.delete({
    where: { id },
  });
  sendSuccess(res, null, 'Notice deleted successfully');
}
