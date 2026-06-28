import api from './api'
import type {
  ApiResponse,
  FeeStructure,
  FeeStructureEntry,
  FeeHead,
  Payment,
  PaymentListResponse,
  PaymentMode,
  StudentFeeStatus,
  DefaultersResponse,
} from '@/types'

export async function getFeeStructure(academicYearId?: string): Promise<FeeStructure[]> {
  const params = academicYearId ? { academicYearId } : {}
  const res = await api.get<ApiResponse<FeeStructure[]>>('/fees/structure', { params })
  return res.data.data!
}

export async function setFeeStructure(entries: FeeStructureEntry[]): Promise<{ saved: number }> {
  const res = await api.post<ApiResponse<{ saved: number }>>('/fees/structure', { entries })
  return res.data.data!
}

export async function getFeeHeads(): Promise<FeeHead[]> {
  const res = await api.get<ApiResponse<FeeHead[]>>('/lookups/fee-heads')
  return res.data.data!
}

export async function recordPayment(data: {
  studentId: string
  paymentMode: PaymentMode
  forPeriod: string
  remarks?: string
  items: Array<{ feeHeadId: string; amount: number }>
}): Promise<Payment> {
  const res = await api.post<ApiResponse<Payment>>('/fees/payments', data)
  return res.data.data!
}

export async function getPayments(params: {
  page?: number
  limit?: number
  studentId?: string
  classId?: string
}): Promise<PaymentListResponse> {
  const res = await api.get<ApiResponse<PaymentListResponse>>('/fees/payments', { params })
  return res.data.data!
}

export async function getPaymentDetail(id: string): Promise<Payment> {
  const res = await api.get<ApiResponse<Payment>>(`/fees/payments/${id}`)
  return res.data.data!
}

export async function getStudentFeeStatus(studentId: string, forPeriod?: string): Promise<StudentFeeStatus> {
  const params = forPeriod ? { forPeriod } : {}
  const res = await api.get<ApiResponse<StudentFeeStatus>>(`/fees/student-status/${studentId}`, { params })
  return res.data.data!
}

export async function getDefaulters(classId?: string): Promise<DefaultersResponse> {
  const params = classId ? { classId } : {}
  const res = await api.get<ApiResponse<DefaultersResponse>>('/fees/defaulters', { params })
  return res.data.data!
}

export interface RazorpayOrder {
  orderId: string
  amount: number
  currency: string
  keyId: string
}

export async function createRazorpayOrder(data: {
  studentId: string
  amount: number
  items: Array<{ feeHeadId: string; amount: number }>
  forPeriod: string
  remarks?: string
}): Promise<RazorpayOrder> {
  const res = await api.post<ApiResponse<RazorpayOrder>>('/fees/razorpay/order', data)
  return res.data.data!
}

export async function verifyRazorpayPayment(data: {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
  studentId: string
  forPeriod: string
  remarks?: string
  items: Array<{ feeHeadId: string; amount: number }>
}): Promise<Payment> {
  const res = await api.post<ApiResponse<Payment>>('/fees/razorpay/verify', data)
  return res.data.data!
}

export async function downloadReceipt(paymentId: string): Promise<void> {
  const res = await api.get(`/receipts/${paymentId}`, { responseType: 'blob' })
  const blob = new Blob([res.data as BlobPart], { type: 'application/pdf' })
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `receipt-${paymentId}.pdf`
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.URL.revokeObjectURL(url)
}
