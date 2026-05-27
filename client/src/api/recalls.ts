import { api } from './client'

export interface Recall {
  id: number
  patientId: number
  treatmentId: number
  dueDate: string
  status: 'PENDING' | 'CONTACTED' | 'SCHEDULED' | 'COMPLETED' | 'IGNORED' | 'CANCELLED'
  notes?: string
  contactedDate?: string
  createdAt: string
  updatedAt: string
  patient: { id: number; firstName: string; lastName: string; phone: string }
  treatment: {
    id: number
    treatmentDate: string
    treatmentType: { id: number; name: string }
    doctor: { id: number; displayName: string }
  }
}

export const recallsApi = {
  dashboard: (window: 'overdue' | 'today' | 'week') =>
    api.get<{ recalls: Recall[] }>('/recalls', { params: { window } }),

  updateStatus: (id: number, status: string, notes?: string, contactedDate?: string) =>
    api.put<{ recall: Recall }>(`/recalls/${id}/status`, { status, notes, contactedDate }),
}
