import { api } from './client'

export interface Patient {
  id: number
  firstName: string
  lastName: string
  nationalId?: string
  gender?: string
  phone: string
  birthDate?: string
  notes?: string
  createdAt: string
  _count?: { treatments: number; recalls: number; appointments: number }
}

export const patientsApi = {
  list: (q = '', page = 1, limit = 20) =>
    api.get<{ patients: Patient[]; total: number; page: number; limit: number }>('/patients', { params: { q, page, limit } }),

  get: (id: number) =>
    api.get<{ patient: Patient & { treatments: any[]; recalls: any[]; appointments: any[] } }>(`/patients/${id}`),

  create: (data: Partial<Patient>) =>
    api.post<{ patient: Patient }>('/patients', data),

  update: (id: number, data: Partial<Patient>) =>
    api.put<{ patient: Patient }>(`/patients/${id}`, data),
}
