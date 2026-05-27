import { useState } from 'react'
import { format } from 'date-fns'

interface Props {
  defaultPatientId?: number
  onSubmit: (data: { patientId: number; date: string; notes?: string; status?: string }) => void
  onCancel: () => void
  loading?: boolean
}

export function AppointmentForm({ defaultPatientId, onSubmit, onCancel, loading }: Props) {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  tomorrow.setHours(10, 0, 0, 0)

  const [date, setDate] = useState(format(tomorrow, "yyyy-MM-dd'T'HH:mm"))
  const [notes, setNotes] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!defaultPatientId || !date) return
    onSubmit({ patientId: defaultPatientId, date: new Date(date).toISOString(), notes: notes || undefined })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="label">Date & Time</label>
        <input
          type="datetime-local"
          className="input"
          value={date}
          onChange={e => setDate(e.target.value)}
          required
        />
      </div>
      <div>
        <label className="label">Notes (optional)</label>
        <textarea
          className="input"
          rows={2}
          placeholder="e.g. Follow-up Botox session"
          value={notes}
          onChange={e => setNotes(e.target.value)}
        />
      </div>
      <div className="flex gap-2 justify-end pt-2">
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? 'Booking…' : 'Book Appointment'}
        </button>
      </div>
    </form>
  )
}
