import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Calendar, dateFnsLocalizer, Views } from 'react-big-calendar'
import { format, parse, startOfWeek, getDay, addDays, subDays } from 'date-fns'
import { enUS } from 'date-fns/locale'
import 'react-big-calendar/lib/css/react-big-calendar.css'
import { appointmentsApi } from '../api/appointments'
import { patientsApi } from '../api/patients'
import { Modal } from '../components/ui/Modal'
import { toast } from 'sonner'
import { Plus, ChevronLeft, ChevronRight, Calendar as CalIcon } from 'lucide-react'
import { AppointmentStatusBadge } from '../components/ui/Badge'

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: (date: Date) => startOfWeek(date, { weekStartsOn: 0 }),
  getDay,
  locales: { 'en-US': enUS },
})

const STATUS_COLORS: Record<string, string> = {
  SCHEDULED: '#3b82f6',
  COMPLETED: '#10b981',
  CANCELLED: '#94a3b8',
  NO_SHOW: '#ef4444',
  RESCHEDULED: '#8b5cf6',
}

export function AppointmentCalendarPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [view, setView] = useState<any>(Views.WEEK)
  const [date, setDate] = useState(new Date())
  const [showAdd, setShowAdd] = useState(false)
  const [prefillDate, setPrefillDate] = useState<Date | null>(null)
  const [selectedEvent, setSelectedEvent] = useState<any>(null)

  // Fetch appointments for current view range
  const rangeStart = subDays(date, 7)
  const rangeEnd = addDays(date, 30)

  const { data } = useQuery({
    queryKey: ['appointments', rangeStart.toISOString(), rangeEnd.toISOString()],
    queryFn: () => appointmentsApi.list({
      from: rangeStart.toISOString(),
      to: rangeEnd.toISOString(),
    }).then(r => r.data.appointments),
  })

  const updateAppt = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      appointmentsApi.update(id, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['appointments'] })
      qc.invalidateQueries({ queryKey: ['recalls'] })
      toast.success('Appointment updated')
      setSelectedEvent(null)
    },
  })

  const events = (data ?? []).map(a => ({
    id: a.id,
    title: `${a.patient.firstName} ${a.patient.lastName}${a.treatment ? ` · ${a.treatment.treatmentType.name}` : ''}`,
    start: new Date(a.date),
    end: new Date(new Date(a.date).getTime() + 60 * 60 * 1000), // 1h duration
    resource: a,
    color: STATUS_COLORS[a.status] ?? '#94a3b8',
  }))

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <h1 className="text-2xl font-bold text-slate-900">Appointment Calendar</h1>
        <div className="flex items-center gap-2">
          <div className="flex border border-slate-200 rounded-lg overflow-hidden">
            {['week', 'month', 'day'].map(v => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`px-3 py-1.5 text-sm capitalize ${view === v ? 'bg-rose-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
              >
                {v}
              </button>
            ))}
          </div>
          <button onClick={() => setShowAdd(true)} className="btn-primary">
            <Plus size={15} /> New Appointment
          </button>
        </div>
      </div>

      {/* Calendar */}
      <div className="flex-1 bg-white rounded-xl border border-slate-200 overflow-hidden p-2">
        <Calendar
          localizer={localizer}
          events={events}
          view={view}
          date={date}
          onNavigate={setDate}
          onView={setView}
          onSelectSlot={({ start }: { start: Date }) => { setPrefillDate(start); setShowAdd(true) }}
          onSelectEvent={(event: any) => setSelectedEvent(event)}
          selectable
          style={{ height: '100%' }}
          eventPropGetter={(event: any) => ({
            style: { backgroundColor: event.color, border: 'none', borderRadius: '6px', color: 'white', fontSize: '12px', padding: '1px 4px' },
          })}
          components={{
            toolbar: (props: any) => (
              <div className="flex items-center justify-between mb-2 px-1">
                <div className="flex items-center gap-1">
                  <button onClick={() => props.onNavigate('PREV')} className="p-1.5 rounded hover:bg-slate-100">
                    <ChevronLeft size={16} />
                  </button>
                  <button onClick={() => props.onNavigate('TODAY')} className="px-3 py-1 text-sm rounded hover:bg-slate-100 font-medium">
                    Today
                  </button>
                  <button onClick={() => props.onNavigate('NEXT')} className="p-1.5 rounded hover:bg-slate-100">
                    <ChevronRight size={16} />
                  </button>
                </div>
                <span className="font-semibold text-slate-700 text-sm">{props.label}</span>
                <CalIcon size={16} className="text-slate-400" />
              </div>
            ),
          }}
        />
      </div>

      {/* Add appointment modal */}
      <Modal open={showAdd} onClose={() => { setShowAdd(false); setPrefillDate(null) }} title="New Appointment">
        <FullAppointmentForm
          prefillDate={prefillDate}
          onSuccess={() => { qc.invalidateQueries({ queryKey: ['appointments'] }); qc.invalidateQueries({ queryKey: ['recalls'] }); setShowAdd(false); setPrefillDate(null) }}
          onCancel={() => { setShowAdd(false); setPrefillDate(null) }}
        />
      </Modal>

      {/* Event detail modal */}
      {selectedEvent && (
        <Modal open={!!selectedEvent} onClose={() => setSelectedEvent(null)} title="Appointment Details">
          <div className="space-y-3">
            <div>
              <button
                onClick={() => { navigate(`/patients/${selectedEvent.resource.patientId}`); setSelectedEvent(null) }}
                className="font-semibold text-rose-600 hover:underline text-lg"
              >
                {selectedEvent.resource.patient.firstName} {selectedEvent.resource.patient.lastName}
              </button>
              <p className="text-slate-500 text-sm mt-0.5">{selectedEvent.resource.patient.phone}</p>
            </div>
            <div className="text-sm text-slate-600">
              <strong>Date:</strong> {format(new Date(selectedEvent.resource.date), 'EEE dd MMM yyyy · HH:mm')}
            </div>
            {selectedEvent.resource.treatment && (
              <div className="text-sm text-slate-600">
                <strong>Treatment:</strong> {selectedEvent.resource.treatment.treatmentType.name}
              </div>
            )}
            {selectedEvent.resource.notes && (
              <div className="text-sm text-slate-600">
                <strong>Notes:</strong> {selectedEvent.resource.notes}
              </div>
            )}
            <div className="flex items-center gap-2">
              <AppointmentStatusBadge status={selectedEvent.resource.status} />
            </div>
            <div className="flex gap-2 pt-2">
              <select
                defaultValue=""
                onChange={e => { if (e.target.value) updateAppt.mutate({ id: selectedEvent.resource.id, status: e.target.value }) }}
                className="input flex-1"
              >
                <option value="" disabled>Update status…</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
                <option value="NO_SHOW">No Show</option>
                <option value="RESCHEDULED">Rescheduled</option>
              </select>
              <button onClick={() => setSelectedEvent(null)} className="btn-secondary">Close</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

function FullAppointmentForm({ prefillDate, onSuccess, onCancel }: { prefillDate?: Date | null; onSuccess: () => void; onCancel: () => void }) {
  const [patientSearch, setPatientSearch] = useState('')
  const [patientId, setPatientId] = useState<number | null>(null)
  const [patientName, setPatientName] = useState('')
  const [date, setDate] = useState(
    prefillDate
      ? format(prefillDate, "yyyy-MM-dd'T'HH:mm")
      : format(new Date(), "yyyy-MM-dd'T'10:00")
  )
  const [notes, setNotes] = useState('')

  const { data: searchData } = useQuery({
    queryKey: ['patients-search', patientSearch],
    queryFn: () => patientsApi.list(patientSearch, 1, 8).then(r => r.data.patients),
    enabled: patientSearch.length > 1 && !patientId,
  })

  const create = useMutation({
    mutationFn: () => appointmentsApi.create({
      patientId: patientId!,
      date: new Date(date).toISOString(),
      notes: notes || undefined,
    }),
    onSuccess: () => { toast.success('Appointment booked'); onSuccess() },
    onError: () => toast.error('Failed to book appointment'),
  })

  return (
    <form onSubmit={e => { e.preventDefault(); create.mutate() }} className="space-y-4">
      <div>
        <label className="label">Patient *</label>
        {patientId ? (
          <div className="flex items-center gap-2 bg-rose-50 rounded-lg px-3 py-2">
            <span className="flex-1 text-sm font-medium text-slate-800">{patientName}</span>
            <button type="button" onClick={() => { setPatientId(null); setPatientName(''); setPatientSearch('') }} className="text-xs text-rose-600 hover:text-rose-700">Change</button>
          </div>
        ) : (
          <div className="relative">
            <input
              className="input"
              placeholder="Type name or phone to search…"
              value={patientSearch}
              onChange={e => setPatientSearch(e.target.value)}
              autoFocus
            />
            {searchData && searchData.length > 0 && (
              <div className="absolute top-full left-0 right-0 bg-white border border-slate-200 rounded-lg shadow-lg z-10 max-h-48 overflow-y-auto mt-1">
                {searchData.map(p => (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => { setPatientId(p.id); setPatientName(`${p.firstName} ${p.lastName}`); setPatientSearch('') }}
                    className="w-full text-left px-3 py-2 hover:bg-slate-50 text-sm"
                  >
                    <span className="font-medium">{p.firstName} {p.lastName}</span>
                    <span className="text-slate-400 ml-2 text-xs">{p.phone}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <div>
        <label className="label">Date & Time *</label>
        <input className="input" type="datetime-local" value={date} onChange={e => setDate(e.target.value)} required />
      </div>
      <div>
        <label className="label">Notes</label>
        <textarea className="input" rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="e.g. Follow-up, Botox consultation…" />
      </div>
      <div className="flex gap-2 justify-end pt-1">
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
        <button type="submit" disabled={create.isPending || !patientId} className="btn-primary">
          {create.isPending ? 'Booking…' : 'Book Appointment'}
        </button>
      </div>
    </form>
  )
}
