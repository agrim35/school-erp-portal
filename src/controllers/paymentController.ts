import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/apiResponse';

function qstr(val: unknown): string {
  if (Array.isArray(val)) return val[0] ?? '';
  return (val as string) ?? '';
}

async function generateReceiptNo(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `RCPT-${year}-`;
  const last = await prisma.feePayment.findFirst({
    where: { receiptNo: { startsWith: prefix } },
    orderBy: { receiptNo: 'desc' },
  });
  let seq = 1;
  if (last) {
    const parts = last.receiptNo.split('-');
    seq = parseInt(parts[2], 10) + 1;
  }
  return `${prefix}${String(seq).padStart(4, '0')}`;
}

export async function recordPayment(req: Request, res: Response) {
  try {
    const { studentId, paymentMode, forPeriod, remarks, items } = req.body;

    if (!studentId || !paymentMode || !forPeriod || !items || !Array.isArray(items) || items.length === 0) {
      sendError(res, 'Missing required fields: studentId, paymentMode, forPeriod, items[]');
      return;
    }

    const student = await prisma.student.findUnique({ where: { id: studentId } });
    if (!student) {
      sendError(res, 'Student not found', 404);
      return;
    }

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item.feeHeadId || item.amount === undefined || item.amount <= 0) {
        sendError(res, `Item ${i + 1}: feeHeadId and positive amount are required`);
        return;
      }
    }

    const totalAmount = items.reduce((sum: number, item: { amount: number }) => sum + item.amount, 0);
    const receiptNo = await generateReceiptNo();

    const payment = await prisma.feePayment.create({
      data: {
        receiptNo,
        totalAmount,
        paymentMode,
        forPeriod,
        remarks: remarks || null,
        studentId,
        academicYearId: student.academicYearId,
        createdById: req.user!.userId,
        items: {
          create: items.map((item: { feeHeadId: string; amount: number }) => ({
            feeHeadId: item.feeHeadId,
            amount: item.amount,
          })),
        },
      },
      include: {
        student: { select: { id: true, name: true, admissionNo: true, class: { select: { name: true } } } },
        items: { include: { feeHead: { select: { id: true, name: true } } } },
        createdBy: { select: { id: true, name: true } },
      },
    });

    sendSuccess(res, payment, 'Payment recorded successfully', 201);
  } catch (error) {
    console.error('Record payment error:', error);
    sendError(res, 'Failed to record payment', 500);
  }
}

export async function listPayments(req: Request, res: Response) {
  try {
    const studentId = qstr(req.query.studentId);
    const classId = qstr(req.query.classId);
    const pageNum = Math.max(1, parseInt(qstr(req.query.page) || '1', 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(qstr(req.query.limit) || '20', 10)));
    const skip = (pageNum - 1) * limitNum;

    const where: Record<string, unknown> = {};
    if (studentId) where.studentId = studentId;
    if (classId) where.student = { classId };

    const [payments, total] = await Promise.all([
      prisma.feePayment.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        include: {
          student: { select: { id: true, name: true, admissionNo: true, class: { select: { name: true } } } },
          items: { include: { feeHead: { select: { id: true, name: true } } } },
          createdBy: { select: { id: true, name: true } },
        },
      }),
      prisma.feePayment.count({ where }),
    ]);

    sendSuccess(res, {
      payments,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('List payments error:', error);
    sendError(res, 'Failed to fetch payments', 500);
  }
}

export async function getPayment(req: Request, res: Response) {
  try {
    const id = qstr(req.params.id);
    const payment = await prisma.feePayment.findUnique({
      where: { id },
      include: {
        student: {
          select: {
            id: true, name: true, admissionNo: true, fatherName: true, phone: true,
            class: { select: { name: true } },
          },
        },
        items: { include: { feeHead: { select: { id: true, name: true } } } },
        createdBy: { select: { id: true, name: true } },
        academicYear: { select: { id: true, name: true } },
      },
    });

    if (!payment) {
      sendError(res, 'Payment not found', 404);
      return;
    }

    sendSuccess(res, payment);
  } catch (error) {
    console.error('Get payment error:', error);
    sendError(res, 'Failed to fetch payment', 500);
  }
}

export async function getStudentFeeStatus(req: Request, res: Response) {
  try {
    const studentId = qstr(req.params.studentId);
    const forPeriod = qstr(req.query.forPeriod);

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      include: {
        class: true,
        academicYear: true,
        transportZone: true,
      },
    });

    if (!student) {
      sendError(res, 'Student not found', 404);
      return;
    }

    const feeStructures = await prisma.feeStructure.findMany({
      where: { classId: student.classId, academicYearId: student.academicYearId },
      include: { feeHead: { select: { id: true, name: true } } },
    });

    const paymentWhere: Record<string, unknown> = { studentId };
    if (forPeriod) paymentWhere.forPeriod = forPeriod;

    const payments = await prisma.feePayment.findMany({
      where: paymentWhere,
      include: {
        items: { include: { feeHead: { select: { id: true, name: true } } } },
      },
    });

    const paidByHead: Record<string, number> = {};
    for (const payment of payments) {
      for (const item of payment.items) {
        paidByHead[item.feeHeadId] = (paidByHead[item.feeHeadId] || 0) + Number(item.amount);
      }
    }

    const feeStatus = feeStructures.map((fs) => ({
      feeHeadId: fs.feeHead.id,
      feeHeadName: fs.feeHead.name,
      structureAmount: Number(fs.amount),
      frequency: fs.frequency,
      totalPaid: paidByHead[fs.feeHead.id] || 0,
      balance: Number(fs.amount) - (paidByHead[fs.feeHead.id] || 0),
    }));

    sendSuccess(res, {
      student: {
        id: student.id,
        name: student.name,
        admissionNo: student.admissionNo,
        className: student.class.name,
        academicYear: student.academicYear.name,
        transportZone: student.transportZone?.name || null,
      },
      feeStatus,
      totalDue: feeStatus.reduce((s, f) => s + f.structureAmount, 0),
      totalPaid: feeStatus.reduce((s, f) => s + f.totalPaid, 0),
      totalBalance: feeStatus.reduce((s, f) => s + f.balance, 0),
    });
  } catch (error) {
    console.error('Get student fee status error:', error);
    sendError(res, 'Failed to fetch fee status', 500);
  }
}
