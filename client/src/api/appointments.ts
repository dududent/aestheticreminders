import { api } from './client'

export interface Appointment {
  id: number
  patientId: number
  treatmentId?: number
  date: string
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW' | 'RESCHEDULED'
  notes?: string
  createdAt: string
  patient: { id: number; firstName: string; lastName: string; phone: string }
  treatment?: { id: number; treatmentType: { id: number; name: string } }
}

export const appointmentsApi = {
  list: (params?: { from?: string; to?: string; patientId?: number; status?: string }) =>
    api.get<{ appointments: Appointment[] }>('/appointments', { params }),

  create: (data: {
    patientId: number
    date: string
    status?: string
    notes?: string
    treatmentId?: number
  }) => api.post<{ appointment: Appointment }>('/appointments', data),

  update: (id: number, data: Partial<{ date: string; status: string; notes: string }>) =>
    api.put<{ appointment: Appointment }>(`/appointments/${id}`, data),

  delete: (id: number) => api.delete(`/appointments/${id}`),
}
