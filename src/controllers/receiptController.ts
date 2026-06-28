import { Request, Response } from 'express';
import prisma from '../utils/prisma';
import { sendError } from '../utils/apiResponse';
import { generateReceiptPdf } from '../services/receiptPdf';

function qstr(val: unknown): string {
  if (Array.isArray(val)) return val[0] ?? '';
  return (val as string) ?? '';
}

export async function downloadReceipt(req: Request, res: Response) {
  try {
    const paymentId = qstr(req.params.paymentId);

    const payment = await prisma.feePayment.findUnique({
      where: { id: paymentId },
      include: {
        student: {
          select: {
            name: true,
            admissionNo: true,
            fatherName: true,
            class: { select: { name: true } },
          },
        },
        academicYear: { select: { name: true } },
        items: {
          include: { feeHead: { select: { name: true } } },
        },
      },
    });

    if (!payment) {
      sendError(res, 'Payment not found', 404);
      return;
    }

    const pdfBuffer = await generateReceiptPdf({
      receiptNo: payment.receiptNo,
      studentName: payment.student.name,
      admissionNo: payment.student.admissionNo,
      fatherName: payment.student.fatherName,
      className: payment.student.class.name,
      paymentDate: payment.paymentDate.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      paymentMode: payment.paymentMode,
      forPeriod: payment.forPeriod,
      academicYear: payment.academicYear.name,
      remarks: payment.remarks,
      razorpayPaymentId: payment.razorpayPaymentId,
      items: payment.items.map((item) => ({
        feeHeadName: item.feeHead.name,
        amount: Number(item.amount),
      })),
      totalAmount: Number(payment.totalAmount),
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${payment.receiptNo}.pdf"`
    );
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Receipt download error:', error);
    sendError(res, 'Failed to generate receipt', 500);
  }
}
