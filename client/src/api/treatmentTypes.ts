import { api } from './client'

export interface TreatmentType {
  id: number
  name: string
  defaultRecallMonths: number | null
  recallMode: 'AUTO' | 'MANUAL' | 'NONE'
}

export const treatmentTypesApi = {
  list: () => api.get<{ treatmentTypes: TreatmentType[] }>('/treatment-types'),

  create: (data: Partial<TreatmentType>) =>
    api.post<{ treatmentType: TreatmentType }>('/treatment-types', data),

  update: (id: number, data: Partial<TreatmentType>) =>
    api.put<{ treatmentType: TreatmentType }>(`/treatment-types/${id}`, data),

  delete: (id: number) => api.delete(`/treatment-types/${id}`),
}
