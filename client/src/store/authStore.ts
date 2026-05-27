import { create } from 'zustand'

export interface AuthUser {
  id: number
  username: string
  role: 'DOCTOR' | 'SECRETARY' | 'ADMIN'
  displayName: string
}

interface AuthState {
  user: AuthUser | null
  token: string | null
  setAuth: (user: AuthUser, token: string) => void
  clearAuth: () => void
  isRole: (...roles: string[]) => boolean
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  setAuth: (user, token) => set({ user, token }),
  clearAuth: () => set({ user: null, token: null }),
  isRole: (...roles) => {
    const role = get().user?.role
    return role ? roles.includes(role) : false
  },
}))
