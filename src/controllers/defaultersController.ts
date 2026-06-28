import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/apiResponse';

function qstr(val: unknown): string {
  if (Array.isArray(val)) return val[0] ?? '';
  return (val as string) ?? '';
}

export async function getDefaulters(req: Request, res: Response) {
  try {
    const classId = qstr(req.query.classId);

    const activeYear = await prisma.academicYear.findFirst({ where: { isActive: true } });
    if (!activeYear) {
      sendError(res, 'No active academic year');
      return;
    }

    const studentWhere: Record<string, unknown> = {
      isActive: true,
      academicYearId: activeYear.id,
    };
    if (classId) studentWhere.classId = classId;

    const students = await prisma.student.findMany({
      where: studentWhere,
      include: {
        class: { select: { id: true, name: true } },
        transportZone: { select: { id: true, name: true } },
        feePayments: {
          where: { academicYearId: activeYear.id },
          include: {
            items: { select: { feeHeadId: true, amount: true } },
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    const feeStructures = await prisma.feeStructure.findMany({
      where: { academicYearId: activeYear.id },
      include: { feeHead: { select: { id: true, name: true } } },
    });

    const structureByClass: Record<string, Array<{ feeHeadId: string; feeHeadName: string; amount: number }>> = {};
    for (const fs of feeStructures) {
      if (!structureByClass[fs.classId]) structureByClass[fs.classId] = [];
      structureByClass[fs.classId].push({
        feeHeadId: fs.feeHead.id,
        feeHeadName: fs.feeHead.name,
        amount: Number(fs.amount),
      });
    }

    const defaulters = [];

    for (const student of students) {
      const classStructure = structureByClass[student.classId] || [];
      if (classStructure.length === 0) continue;

      const totalDue = classStructure.reduce((sum, s) => sum + s.amount, 0);

      let totalPaid = 0;
      for (const payment of student.feePayments) {
        for (const item of payment.items) {
          totalPaid += Number(item.amount);
        }
      }

      const balance = totalDue - totalPaid;
      if (balance > 0) {
        defaulters.push({
          id: student.id,
          name: student.name,
          admissionNo: student.admissionNo,
          className: student.class.name,
          phone: student.phone,
          totalDue,
          totalPaid,
          balance,
        });
      }
    }

    defaulters.sort((a, b) => b.balance - a.balance);

    sendSuccess(res, {
      defaulters,
      totalDefaulters: defaulters.length,
      totalOutstanding: defaulters.reduce((s, d) => s + d.balance, 0),
    });
  } catch (error) {
    console.error('Get defaulters error:', error);
    sendError(res, 'Failed to fetch defaulters', 500);
  }
}
