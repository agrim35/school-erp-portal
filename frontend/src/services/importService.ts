import api from './api'
import type { ApiResponse } from '@/types'

export interface ImportResult {
  imported: number
  totalRows: number
  skippedWithErrors: number
  errors: string[] | null
}

export async function importStudentsFile(file: File): Promise<ImportResult> {
  const formData = new FormData()
  formData.append('file', file)
  const res = await api.post<ApiResponse<ImportResult>>('/students/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return res.data.data!
}
