import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/apiResponse';

function qstr(val: unknown): string {
  if (Array.isArray(val)) return val[0] ?? '';
  return (val as string) ?? '';
}

export async function getFeeStructure(req: Request, res: Response) {
  try {
    const academicYearId = qstr(req.query.academicYearId);

    const where: Record<string, unknown> = {};
    if (academicYearId) {
      where.academicYearId = academicYearId;
    } else {
      const activeYear = await prisma.academicYear.findFirst({ where: { isActive: true } });
      if (activeYear) {
        where.academicYearId = activeYear.id;
      }
    }

    const structures = await prisma.feeStructure.findMany({
      where,
      include: {
        feeHead: { select: { id: true, name: true } },
        class: { select: { id: true, name: true, order: true } },
        academicYear: { select: { id: true, name: true } },
      },
      orderBy: [{ class: { order: 'asc' } }, { feeHead: { name: 'asc' } }],
    });

    sendSuccess(res, structures);
  } catch (error) {
    console.error('Get fee structure error:', error);
    sendError(res, 'Failed to fetch fee structure', 500);
  }
}

interface FeeStructureEntry {
  feeHeadId: string;
  classId: string;
  academicYearId: string;
  amount: number;
  frequency: 'MONTHLY' | 'TERMLY' | 'ANNUAL' | 'ONCE';
}

export async function setFeeStructure(req: Request, res: Response) {
  try {
    const { entries } = req.body as { entries: FeeStructureEntry[] };

    if (!entries || !Array.isArray(entries) || entries.length === 0) {
      sendError(res, 'entries array is required');
      return;
    }

    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (!e.feeHeadId || !e.classId || !e.academicYearId || e.amount === undefined || !e.frequency) {
        sendError(res, `Entry ${i + 1}: missing required fields (feeHeadId, classId, academicYearId, amount, frequency)`);
        return;
      }
      if (e.amount < 0) {
        sendError(res, `Entry ${i + 1}: amount cannot be negative`);
        return;
      }
    }

    const results = await prisma.$transaction(
      entries.map((e) =>
        prisma.feeStructure.upsert({
          where: {
            feeHeadId_classId_academicYearId: {
              feeHeadId: e.feeHeadId,
              classId: e.classId,
              academicYearId: e.academicYearId,
            },
          },
          update: { amount: e.amount, frequency: e.frequency },
          create: {
            feeHeadId: e.feeHeadId,
            classId: e.classId,
            academicYearId: e.academicYearId,
            amount: e.amount,
            frequency: e.frequency,
          },
        })
      )
    );

    sendSuccess(res, { saved: results.length }, `Saved ${results.length} fee structure entries`);
  } catch (error) {
    console.error('Set fee structure error:', error);
    sendError(res, 'Failed to save fee structure', 500);
  }
}
