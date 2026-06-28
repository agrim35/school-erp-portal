export type Role = 'PRINCIPAL' | 'ACCOUNTS_STAFF'

export interface User {
  id: string
  name: string
  email: string
  role: Role
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  token: string
  user: User
}

export interface ApiResponse<T = unknown> {
  success: boolean
  data: T | null
  message: string
  error: string | null
}

// ─── Lookups ──────────────────────────────────────────────

export interface SchoolClass {
  id: string
  name: string
  order: number
}

export interface TransportZone {
  id: string
  name: string
  distanceRange: string
  monthlyFee: string
}

export interface AcademicYear {
  id: string
  name: string
  startDate: string
  endDate: string
  isActive: boolean
}

// ─── Student ──────────────────────────────────────────────

export type Gender = 'MALE' | 'FEMALE' | 'OTHER'

export interface Student {
  id: string
  admissionNo: string
  name: string
  fatherName: string
  motherName: string | null
  dob: string
  gender: Gender
  phone: string
  address: string
  photo: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
  classId: string
  academicYearId: string
  transportZoneId: string | null
  class: { id: string; name: string }
  transportZone: { id: string; name: string; monthlyFee: string } | null
  academicYear?: { id: string; name: string }
}

export interface StudentFormData {
  name: string
  fatherName: string
  motherName?: string
  dob: string
  gender: Gender
  phone: string
  address: string
  classId: string
  academicYearId: string
  transportZoneId?: string
  admissionNo?: string
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface StudentListResponse {
  students: Student[]
  pagination: Pagination
}

// ─── Fee Structure ────────────────────────────────────────

export type FeeFrequency = 'MONTHLY' | 'TERMLY' | 'ANNUAL' | 'ONCE'

export interface FeeHead {
  id: string
  name: string
  description: string | null
  isActive: boolean
}

export interface FeeStructure {
  id: string
  amount: string
  frequency: FeeFrequency
  feeHead: { id: string; name: string }
  class: { id: string; name: string; order: number }
  academicYear: { id: string; name: string }
}

export interface FeeStructureEntry {
  feeHeadId: string
  classId: string
  academicYearId: string
  amount: number
  frequency: FeeFrequency
}

// ─── Payments ─────────────────────────────────────────────

export type PaymentMode = 'CASH' | 'ONLINE' | 'CHEQUE' | 'BANK_TRANSFER'

export interface PaymentItem {
  id: string
  amount: string
  feeHead: { id: string; name: string }
}

export interface Payment {
  id: string
  receiptNo: string
  totalAmount: string
  paymentMode: PaymentMode
  paymentDate: string
  forPeriod: string
  remarks: string | null
  createdAt: string
  student: {
    id: string
    name: string
    admissionNo: string
    class: { name: string }
  }
  items: PaymentItem[]
  createdBy: { id: string; name: string }
  academicYear?: { id: string; name: string }
}

export interface PaymentListResponse {
  payments: Payment[]
  pagination: Pagination
}

export interface FeeStatusItem {
  feeHeadId: string
  feeHeadName: string
  structureAmount: number
  frequency: FeeFrequency
  totalPaid: number
  balance: number
}

export interface StudentFeeStatus {
  student: {
    id: string
    name: string
    admissionNo: string
    className: string
    academicYear: string
    transportZone: string | null
  }
  feeStatus: FeeStatusItem[]
  totalDue: number
  totalPaid: number
  totalBalance: number
}

export interface Defaulter {
  id: string
  name: string
  admissionNo: string
  className: string
  phone: string
  totalDue: number
  totalPaid: number
  balance: number
}

export interface DefaultersResponse {
  defaulters: Defaulter[]
  totalDefaulters: number
  totalOutstanding: number
}

// ─── Dashboard ───────────────────────────────────────────

export interface ClassWiseSummary {
  classId: string
  className: string
  students: number
  totalDue: number
  totalPaid: number
  balance: number
}

export interface RecentPayment {
  id: string
  receiptNo: string
  totalAmount: string
  paymentMode: PaymentMode
  paymentDate: string
  forPeriod: string
  student: {
    name: string
    admissionNo: string
    class: { name: string }
  }
}

export interface Announcement {
  id: string
  title: string
  body: string
  createdAt: string
  updatedAt: string
}

export interface DashboardStats {
  totalStudents: number
  collectionThisMonth: number
  paymentsThisMonth: number
  collectionThisYear: number
  paymentsThisYear: number
  defaultersCount: number
  classWiseSummary: ClassWiseSummary[]
  recentPayments: RecentPayment[]
}
