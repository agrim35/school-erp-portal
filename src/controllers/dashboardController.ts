import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/apiResponse';

export async function getDashboardStats(_req: Request, res: Response) {
  try {
    const activeYear = await prisma.academicYear.findFirst({ where: { isActive: true } });
    if (!activeYear) {
      sendError(res, 'No active academic year');
      return;
    }

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const yearStart = new Date(now.getFullYear(), 0, 1);

    const [
      totalStudents,
      monthPayments,
      yearPayments,
      recentPayments,
      classWise,
      allStudents,
      allStructures,
    ] = await Promise.all([
      prisma.student.count({
        where: { isActive: true, academicYearId: activeYear.id },
      }),

      prisma.feePayment.aggregate({
        where: { academicYearId: activeYear.id, paymentDate: { gte: monthStart } },
        _sum: { totalAmount: true },
        _count: true,
      }),

      prisma.feePayment.aggregate({
        where: { academicYearId: activeYear.id, paymentDate: { gte: yearStart } },
        _sum: { totalAmount: true },
        _count: true,
      }),

      prisma.feePayment.findMany({
        where: { academicYearId: activeYear.id },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          receiptNo: true,
          totalAmount: true,
          paymentMode: true,
          paymentDate: true,
          forPeriod: true,
          student: {
            select: {
              name: true,
              admissionNo: true,
              class: { select: { name: true } },
            },
          },
        },
      }),

      prisma.feePayment.groupBy({
        by: ['studentId'],
        where: { academicYearId: activeYear.id },
        _sum: { totalAmount: true },
      }),

      prisma.student.findMany({
        where: { isActive: true, academicYearId: activeYear.id },
        select: { id: true, classId: true },
      }),

      prisma.feeStructure.findMany({
        where: { academicYearId: activeYear.id },
        select: { classId: true, amount: true },
      }),
    ]);

    // Class-wise summary
    const classStudentCount: Record<string, number> = {};
    for (const s of allStudents) {
      classStudentCount[s.classId] = (classStudentCount[s.classId] || 0) + 1;
    }

    const classDue: Record<string, number> = {};
    for (const fs of allStructures) {
      classDue[fs.classId] = (classDue[fs.classId] || 0) + Number(fs.amount);
    }

    const studentClassMap: Record<string, string> = {};
    for (const s of allStudents) {
      studentClassMap[s.id] = s.classId;
    }

    const classPaid: Record<string, number> = {};
    for (const row of classWise) {
      const classId = studentClassMap[row.studentId];
      if (classId) {
        classPaid[classId] = (classPaid[classId] || 0) + Number(row._sum.totalAmount || 0);
      }
    }

    const classes = await prisma.class.findMany({ orderBy: { order: 'asc' } });

    const classWiseSummary = classes.map((c) => {
      const students = classStudentCount[c.id] || 0;
      const duePerStudent = classDue[c.id] || 0;
      const totalDue = duePerStudent * students;
      const totalPaid = classPaid[c.id] || 0;
      return {
        classId: c.id,
        className: c.name,
        students,
        totalDue,
        totalPaid,
        balance: totalDue - totalPaid,
      };
    });

    // Defaulters count
    const paidByStudent: Record<string, number> = {};
    for (const row of classWise) {
      paidByStudent[row.studentId] = Number(row._sum.totalAmount || 0);
    }

    let defaultersCount = 0;
    for (const s of allStudents) {
      const duePerStudent = classDue[s.classId] || 0;
      const paid = paidByStudent[s.id] || 0;
      if (duePerStudent - paid > 0) defaultersCount++;
    }

    sendSuccess(res, {
      totalStudents,
      collectionThisMonth: Number(monthPayments._sum.totalAmount || 0),
      paymentsThisMonth: monthPayments._count,
      collectionThisYear: Number(yearPayments._sum.totalAmount || 0),
      paymentsThisYear: yearPayments._count,
      defaultersCount,
      classWiseSummary,
      recentPayments,
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    sendError(res, 'Failed to fetch dashboard stats', 500);
  }
}
