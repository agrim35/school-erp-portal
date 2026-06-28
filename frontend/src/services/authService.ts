import api from './api'
import type { ApiResponse, LoginRequest, LoginResponse, User } from '@/types'

export async function loginApi(data: LoginRequest): Promise<LoginResponse> {
  const res = await api.post<ApiResponse<LoginResponse>>('/auth/login', data)
  return res.data.data!
}

export async function getMeApi(): Promise<User> {
  const res = await api.get<ApiResponse<User>>('/auth/me')
  return res.data.data!
}
