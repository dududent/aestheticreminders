import { api } from './client'

export interface Treatment {
  id: number
  patientId: number
  treatmentTypeId: number
  doctorId: number
  treatmentDate: string
  price?: number
  notes?: string
  recallMonths?: number
  recallMode?: string
  createdAt: string
  treatmentType: { id: number; name: string; defaultRecallMonths: number | null; recallMode: string }
  doctor: { id: number; displayName: string }
  recall?: {
    id: number
    dueDate: string
    status: string
    contactedDate?: string
    notes?: string
  }
}

export const treatmentsApi = {
  list: (patientId: number) =>
    api.get<{ treatments: Treatment[] }>(`/patients/${patientId}/treatments`),

  create: (patientId: number, data: {
    treatmentTypeId: number
    treatmentDate: string
    price?: number
    notes?: string
    recallMonths?: number
    recallMode?: string
  }) => api.post<{ treatment: Treatment }>(`/patients/${patientId}/treatments`, data),

  update: (id: number, data: Partial<Treatment>) =>
    api.put<{ treatment: Treatment }>(`/treatments/${id}`, data),
}
