import { api } from './client'

export interface User {
  id: number
  username: string
  role: string
  displayName: string
  createdAt: string
}

export const usersApi = {
  list: () => api.get<{ users: User[] }>('/users'),

  create: (data: { username: string; password: string; role: string; displayName: string }) =>
    api.post<{ user: User }>('/users', data),

  update: (id: number, data: { role?: string; displayName?: string }) =>
    api.put<{ user: User }>(`/users/${id}`, data),

  resetPassword: (id: number, password: string) =>
    api.put(`/users/${id}/password`, { password }),
}
