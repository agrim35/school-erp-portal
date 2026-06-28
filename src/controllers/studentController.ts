import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/apiResponse';

function qstr(val: unknown): string {
  if (Array.isArray(val)) return val[0] ?? '';
  return (val as string) ?? '';
}

export async function listStudents(req: Request, res: Response) {
  try {
    const classId = qstr(req.query.classId);
    const search = qstr(req.query.search);
    const pageNum = Math.max(1, parseInt(qstr(req.query.page) || '1', 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(qstr(req.query.limit) || '20', 10)));
    const skip = (pageNum - 1) * limitNum;

    const where: Record<string, unknown> = { isActive: true };

    if (classId) {
      where.classId = classId;
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { admissionNo: { contains: search, mode: 'insensitive' } },
        { fatherName: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
      ];
    }

    const [students, total] = await Promise.all([
      prisma.student.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { name: 'asc' },
        include: {
          class: { select: { id: true, name: true } },
          transportZone: { select: { id: true, name: true, monthlyFee: true } },
        },
      }),
      prisma.student.count({ where }),
    ]);

    sendSuccess(res, {
      students,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('List students error:', error);
    sendError(res, 'Failed to fetch students', 500);
  }
}

export async function getStudent(req: Request, res: Response) {
  try {
    const id = qstr(req.params.id);
    const student = await prisma.student.findUnique({
      where: { id },
      include: {
        class: { select: { id: true, name: true } },
        academicYear: { select: { id: true, name: true } },
        transportZone: { select: { id: true, name: true, monthlyFee: true } },
      },
    });

    if (!student) {
      sendError(res, 'Student not found', 404);
      return;
    }

    sendSuccess(res, student);
  } catch (error) {
    console.error('Get student error:', error);
    sendError(res, 'Failed to fetch student', 500);
  }
}

export async function createStudent(req: Request, res: Response) {
  try {
    const {
      name, fatherName, motherName, dob, gender,
      phone, address, classId, academicYearId,
      transportZoneId, admissionNo,
    } = req.body;

    if (!name || !fatherName || !dob || !gender || !phone || !address || !classId || !academicYearId) {
      sendError(res, 'Missing required fields');
      return;
    }

    let finalAdmissionNo = admissionNo as string | undefined;
    if (!finalAdmissionNo) {
      const year = new Date().getFullYear();
      const count = await prisma.student.count();
      finalAdmissionNo = `ADM-${year}-${String(count + 1).padStart(4, '0')}`;
    }

    const existing = await prisma.student.findUnique({
      where: { admissionNo: finalAdmissionNo },
    });
    if (existing) {
      sendError(res, `Admission number ${finalAdmissionNo} already exists`);
      return;
    }

    const student = await prisma.student.create({
      data: {
        admissionNo: finalAdmissionNo,
        name,
        fatherName,
        motherName: motherName || null,
        dob: new Date(dob),
        gender,
        phone,
        address,
        classId,
        academicYearId,
        transportZoneId: transportZoneId || null,
      },
      include: {
        class: { select: { id: true, name: true } },
        transportZone: { select: { id: true, name: true, monthlyFee: true } },
      },
    });

    sendSuccess(res, student, 'Student created successfully', 201);
  } catch (error) {
    console.error('Create student error:', error);
    sendError(res, 'Failed to create student', 500);
  }
}

export async function updateStudent(req: Request, res: Response) {
  try {
    const id = qstr(req.params.id);

    const existing = await prisma.student.findUnique({ where: { id } });
    if (!existing) {
      sendError(res, 'Student not found', 404);
      return;
    }

    const {
      name, fatherName, motherName, dob, gender,
      phone, address, classId, academicYearId,
      transportZoneId, admissionNo,
    } = req.body;

    if (admissionNo && admissionNo !== existing.admissionNo) {
      const duplicate = await prisma.student.findUnique({
        where: { admissionNo: admissionNo as string },
      });
      if (duplicate) {
        sendError(res, `Admission number ${admissionNo} already exists`);
        return;
      }
    }

    const student = await prisma.student.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(fatherName && { fatherName }),
        ...(motherName !== undefined && { motherName: motherName || null }),
        ...(dob && { dob: new Date(dob) }),
        ...(gender && { gender }),
        ...(phone && { phone }),
        ...(address && { address }),
        ...(classId && { classId }),
        ...(academicYearId && { academicYearId }),
        ...(transportZoneId !== undefined && { transportZoneId: transportZoneId || null }),
        ...(admissionNo && { admissionNo }),
      },
      include: {
        class: { select: { id: true, name: true } },
        transportZone: { select: { id: true, name: true, monthlyFee: true } },
      },
    });

    sendSuccess(res, student, 'Student updated successfully');
  } catch (error) {
    console.error('Update student error:', error);
    sendError(res, 'Failed to update student', 500);
  }
}

export async function deleteStudent(req: Request, res: Response) {
  try {
    const id = qstr(req.params.id);

    const existing = await prisma.student.findUnique({ where: { id } });
    if (!existing) {
      sendError(res, 'Student not found', 404);
      return;
    }

    await prisma.student.update({
      where: { id },
      data: { isActive: false },
    });

    sendSuccess(res, null, 'Student deactivated successfully');
  } catch (error) {
    console.error('Delete student error:', error);
    sendError(res, 'Failed to delete student', 500);
  }
}
