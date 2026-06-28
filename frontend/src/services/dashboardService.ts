import api from './api'
import type { ApiResponse, DashboardStats } from '@/types'

export async function getDashboardStats(): Promise<DashboardStats> {
  const res = await api.get<ApiResponse<DashboardStats>>('/dashboard/stats')
  return res.data.data!
}
