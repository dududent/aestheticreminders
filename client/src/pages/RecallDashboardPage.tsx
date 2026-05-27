import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { recallsApi, type Recall } from '../api/recalls'
import { appointmentsApi } from '../api/appointments'
import { RecallStatusBadge } from '../components/ui/Badge'
import { Modal } from '../components/ui/Modal'
import { toast } from 'sonner'
import { differenceInDays, format, parseISO } from 'date-fns'
import { Phone, Calendar, ChevronDown, ChevronRight, RefreshCw } from 'lucide-react'
import { AppointmentForm } from '../components/appointments/AppointmentForm'

type Window = 'overdue' | 'today' | 'week'

const WINDOWS: { key: Window; label: string; emptyMsg: string }[] = [
  { key: 'overdue', label: 'Overdue', emptyMsg: 'No overdue recalls 🎉' },
  { key: 'today', label: 'Due Today', emptyMsg: 'Nothing due today' },
  { key: 'week', label: 'This Week', emptyMsg: 'Nothing due this week' },
]

const STATUSES = [
  { value: 'CONTACTED', label: 'Mark Contacted' },
  { value: 'SCHEDULED', label: 'Book Appointment' },
  { value: 'IGNORED', label: 'Ignore' },
  { value: 'CANCELLED', label: 'Cancel Recall' },
]

export function RecallDashboardPage() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [openSections, setOpenSections] = useState<Record<Window, boolean>>({ overdue: true, today: true, week: true })
  const [apptModal, setApptModal] = useState<{ patientId: number; patientName: string } | null>(null)

  const queries = WINDOWS.map(w => ({
    ...w,
    query: useQuery({
      queryKey: ['recalls', w.key],
      queryFn: () => recallsApi.dashboard(w.key).then(r => r.data.recalls),
      refetchInterval: 60_000,
    }),
  }))

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      recallsApi.updateStatus(id, status),
    onSuccess: () => {
      WINDOWS.forEach(w => qc.invalidateQueries({ queryKey: ['recalls', w.key] }))
      toast.success('Recall updated')
    },
    onError: () => toast.error('Failed to update recall'),
  })

  const createAppt = useMutation({
    mutationFn: appointmentsApi.create,
    onSuccess: () => {
      WINDOWS.forEach(w => qc.invalidateQueries({ queryKey: ['recalls', w.key] }))
      qc.invalidateQueries({ queryKey: ['appointments'] })
      toast.success('Appointment booked — recall suppressed')
      setApptModal(null)
    },
    onError: () => toast.error('Failed to book appointment'),
  })

  const totalPending = queries.reduce((acc, q) => acc + (q.query.data?.length ?? 0), 0)

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Recall Dashboard</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            {totalPending > 0
              ? `${totalPending} patient${totalPending !== 1 ? 's' : ''} need follow-up`
              : 'All caught up!'}
          </p>
        </div>
        <button
          onClick={() => queries.forEach(q => q.query.refetch())}
          className="btn-secondary gap-2"
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {/* Sections */}
      {queries.map(({ key, label, emptyMsg, query }) => {
        const recalls = query.data ?? []
        const isOpen = openSections[key]

        return (
          <div key={key} className="card p-0 overflow-hidden">
            {/* Section header */}
            <button
              onClick={() => setOpenSections(prev => ({ ...prev, [key]: !prev[key] }))}
              className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50"
            >
              <div className="flex items-center gap-3">
                {isOpen ? <ChevronDown size={16} className="text-slate-400" /> : <ChevronRight size={16} className="text-slate-400" />}
                <span className={`font-semibold text-sm ${key === 'overdue' ? 'text-red-600' : 'text-slate-700'}`}>
                  {label}
                </span>
                {recalls.length > 0 && (
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    key === 'overdue' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {recalls.length}
                  </span>
                )}
              </div>
              {query.isLoading && (
                <span className="text-xs text-slate-400 animate-pulse">Loading…</span>
              )}
            </button>

            {/* Rows */}
            {isOpen && (
              <div className="border-t border-slate-100 divide-y divide-slate-50">
                {recalls.length === 0 ? (
                  <p className="text-center text-slate-400 text-sm py-6">{emptyMsg}</p>
                ) : (
                  recalls.map(recall => (
                    <RecallRow
                      key={recall.id}
                      recall={recall}
                      window={key}
                      onStatusChange={(status) => {
                        if (status === 'SCHEDULED') {
                          setApptModal({
                            patientId: recall.patient.id,
                            patientName: `${recall.patient.firstName} ${recall.patient.lastName}`,
                          })
                        } else {
                          updateStatus.mutate({ id: recall.id, status })
                        }
                      }}
                      onClickPatient={() => navigate(`/patients/${recall.patient.id}`)}
                    />
                  ))
                )}
              </div>
            )}
          </div>
        )
      })}

      {/* Book appointment modal */}
      <Modal
        open={!!apptModal}
        onClose={() => setApptModal(null)}
        title={`Book Appointment — ${apptModal?.patientName}`}
        size="md"
      >
        {apptModal && (
          <AppointmentForm
            defaultPatientId={apptModal.patientId}
            onSubmit={(data) => createAppt.mutate(data)}
            onCancel={() => setApptModal(null)}
            loading={createAppt.isPending}
          />
        )}
      </Modal>
    </div>
  )
}

function RecallRow({
  recall,
  window: win,
  onStatusChange,
  onClickPatient,
}: {
  recall: Recall
  window: Window
  onStatusChange: (s: string) => void
  onClickPatient: () => void
}) {
  const daysOverdue = differenceInDays(new Date(), parseISO(recall.dueDate))

  return (
    <div className="flex items-center gap-4 px-4 py-3 hover:bg-slate-50/70 transition-colors">
      {/* Patient info */}
      <div className="flex-1 min-w-0">
        <button
          onClick={onClickPatient}
          className="font-semibold text-slate-900 hover:text-rose-600 text-sm text-left"
        >
          {recall.patient.firstName} {recall.patient.lastName}
        </button>
        <div className="flex items-center gap-3 mt-0.5">
          <span className="text-xs text-slate-500">{recall.treatment.treatmentType.name}</span>
          <span className="text-slate-300">·</span>
          <span className="flex items-center gap-1 text-xs text-slate-500">
            <Phone size={11} /> {recall.patient.phone}
          </span>
        </div>
      </div>

      {/* Due date */}
      <div className="text-right shrink-0">
        <div className="flex items-center gap-1 text-xs text-slate-500">
          <Calendar size={11} />
          {format(parseISO(recall.dueDate), 'dd MMM yyyy')}
        </div>
        {win === 'overdue' && daysOverdue > 0 && (
          <span className="text-xs font-semibold text-red-600">
            {daysOverdue}d overdue
          </span>
        )}
      </div>

      {/* Status badge */}
      <RecallStatusBadge status={recall.status} />

      {/* Action dropdown */}
      <div className="relative shrink-0">
        <select
          defaultValue=""
          onChange={e => { if (e.target.value) { onStatusChange(e.target.value); e.target.value = '' } }}
          className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white text-slate-600 cursor-pointer hover:border-slate-300 focus:outline-none focus:ring-1 focus:ring-rose-500"
        >
          <option value="" disabled>Action…</option>
          {STATUSES.map(s => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </div>
    </div>
  )
}
