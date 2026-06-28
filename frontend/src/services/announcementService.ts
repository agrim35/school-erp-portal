import api from './api'
import type { ApiResponse, Announcement } from '@/types'

export async function getAnnouncements(limit?: number): Promise<Announcement[]> {
  const params = limit ? { limit } : {}
  const res = await api.get<ApiResponse<Announcement[]>>('/announcements', { params })
  return res.data.data!
}

export async function createAnnouncement(data: { title: string; body: string }): Promise<Announcement> {
  const res = await api.post<ApiResponse<Announcement>>('/announcements', data)
  return res.data.data!
}

export async function deleteAnnouncement(id: string): Promise<void> {
  await api.delete(`/announcements/${id}`)
}
