import { api } from './client'

export const authApi = {
  login: (username: string, password: string) =>
    api.post<{ token: string; user: { id: number; username: string; role: string; displayName: string } }>('/auth/login', { username, password }),

  me: () =>
    api.get<{ user: { id: number; username: string; role: string; displayName: string } }>('/auth/me'),

  logout: () => api.post('/auth/logout'),
}
