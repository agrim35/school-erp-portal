import api from './api'
import type {
  ApiResponse,
  Student,
  StudentFormData,
  StudentListResponse,
  SchoolClass,
  TransportZone,
  AcademicYear,
} from '@/types'

export async function getStudents(params: {
  page?: number
  limit?: number
  classId?: string
  search?: string
}): Promise<StudentListResponse> {
  const res = await api.get<ApiResponse<StudentListResponse>>('/students', { params })
  return res.data.data!
}

export async function getStudent(id: string): Promise<Student> {
  const res = await api.get<ApiResponse<Student>>(`/students/${id}`)
  return res.data.data!
}

export async function createStudent(data: StudentFormData): Promise<Student> {
  const res = await api.post<ApiResponse<Student>>('/students', data)
  return res.data.data!
}

export async function updateStudent(id: string, data: Partial<StudentFormData>): Promise<Student> {
  const res = await api.put<ApiResponse<Student>>(`/students/${id}`, data)
  return res.data.data!
}

export async function deleteStudent(id: string): Promise<void> {
  await api.delete(`/students/${id}`)
}

export async function getClasses(): Promise<SchoolClass[]> {
  const res = await api.get<ApiResponse<SchoolClass[]>>('/lookups/classes')
  return res.data.data!
}

export async function getTransportZones(): Promise<TransportZone[]> {
  const res = await api.get<ApiResponse<TransportZone[]>>('/lookups/transport-zones')
  return res.data.data!
}

export async function getAcademicYears(): Promise<AcademicYear[]> {
  const res = await api.get<ApiResponse<AcademicYear[]>>('/lookups/academic-years')
  return res.data.data!
}
