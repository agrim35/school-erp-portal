import { Request, Response } from 'express';
import crypto from 'crypto';
import razorpay from '../services/razorpay';
import prisma from '../utils/prisma';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { JwtPayload } from '../types';

export async function createOrder(req: Request, res: Response) {
  try {
    const { studentId, amount, items, forPeriod, remarks } = req.body;

    if (!studentId || !amount || !items?.length || !forPeriod) {
      sendError(res, 'studentId, amount, items, and forPeriod are required', 400);
      return;
    }

    const student = await prisma.student.findUnique({
      where: { id: studentId },
      select: { name: true, admissionNo: true },
    });

    if (!student) {
      sendError(res, 'Student not found', 404);
      return;
    }

    const order = await razorpay.orders.create({
      amount: Math.round(amount * 100),
      currency: 'INR',
      receipt: `rcpt_${Date.now()}`,
      notes: {
        studentId,
        studentName: student.name,
        admissionNo: student.admissionNo,
        forPeriod,
        remarks: remarks || '',
        items: JSON.stringify(items),
      },
    });

    sendSuccess(res, {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    }, 'Razorpay order created');
  } catch (error) {
    console.error('Create Razorpay order error:', error);
    sendError(res, 'Failed to create payment order', 500);
  }
}

export async function verifyPayment(req: Request, res: Response) {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      studentId,
      forPeriod,
      remarks,
      items,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      sendError(res, 'Missing Razorpay payment details', 400);
      return;
    }

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      sendError(res, 'Payment verification failed — invalid signature', 400);
      return;
    }

    const activeYear = await prisma.academicYear.findFirst({ where: { isActive: true } });
    if (!activeYear) {
      sendError(res, 'No active academic year');
      return;
    }

    const user = req.user as JwtPayload;

    const totalAmount = items.reduce(
      (sum: number, item: { amount: number }) => sum + item.amount,
      0
    );

    const lastReceipt = await prisma.feePayment.findFirst({
      where: { receiptNo: { startsWith: `RCPT-${new Date().getFullYear()}-` } },
      orderBy: { receiptNo: 'desc' },
      select: { receiptNo: true },
    });

    let nextSeq = 1;
    if (lastReceipt) {
      const parts = lastReceipt.receiptNo.split('-');
      nextSeq = parseInt(parts[2], 10) + 1;
    }
    const receiptNo = `RCPT-${new Date().getFullYear()}-${String(nextSeq).padStart(4, '0')}`;

    const payment = await prisma.feePayment.create({
      data: {
        receiptNo,
        totalAmount,
        paymentMode: 'ONLINE',
        forPeriod,
        remarks: remarks || null,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        razorpayStatus: 'captured',
        studentId,
        academicYearId: activeYear.id,
        createdById: user.userId,
        items: {
          create: items.map((item: { feeHeadId: string; amount: number }) => ({
            feeHeadId: item.feeHeadId,
            amount: item.amount,
          })),
        },
      },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            admissionNo: true,
            class: { select: { name: true } },
          },
        },
        items: { include: { feeHead: { select: { name: true } } } },
        createdBy: { select: { id: true, name: true } },
      },
    });

    sendSuccess(res, payment, 'Payment verified and recorded', 201);
  } catch (error) {
    console.error('Verify Razorpay payment error:', error);
    sendError(res, 'Payment verification failed', 500);
  }
}
