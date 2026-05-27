import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { patientsApi } from '../api/patients'
import { treatmentsApi } from '../api/treatments'
import { appointmentsApi } from '../api/appointments'
import { treatmentTypesApi } from '../api/treatmentTypes'
import { recallsApi } from '../api/recalls'
import { Modal } from '../components/ui/Modal'
import { RecallStatusBadge, AppointmentStatusBadge } from '../components/ui/Badge'
import { toast } from 'sonner'
import { format, parseISO, addMonths } from 'date-fns'
import { ArrowLeft, Plus, Phone, Calendar, Stethoscope, Clock } from 'lucide-react'
import { AppointmentForm } from '../components/appointments/AppointmentForm'
import { useAuthStore } from '../store/authStore'

export function PatientProfilePage() {
  const { id } = useParams<{ id: string }>()
  const patientId = parseInt(id!)
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { isRole } = useAuthStore()

  const [showTreatmentForm, setShowTreatmentForm] = useState(false)
  const [showApptForm, setShowApptForm] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['patient', patientId],
    queryFn: () => patientsApi.get(patientId).then(r => r.data.patient),
  })

  const createAppt = useMutation({
    mutationFn: appointmentsApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['patient', patientId] })
      qc.invalidateQueries({ queryKey: ['recalls'] })
      toast.success('Appointment booked')
      setShowApptForm(false)
    },
    onError: () => toast.error('Failed to book appointment'),
  })

  const updateApptStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      appointmentsApi.update(id, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['patient', patientId] })
      qc.invalidateQueries({ queryKey: ['recalls'] })
      toast.success('Appointment updated')
    },
  })

  const updateRecallStatus = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      recallsApi.updateStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['patient', patientId] })
      toast.success('Recall updated')
    },
  })

  if (isLoading) {
    return <div className="max-w-3xl mx-auto space-y-4 animate-pulse">
      {[...Array(3)].map((_, i) => <div key={i} className="card h-20 bg-slate-100" />)}
    </div>
  }

  if (!data) return <div className="text-center py-16 text-slate-400">Patient not found</div>

  const futureAppts = data.appointments.filter(
    (a: any) => new Date(a.date) > new Date() && ['SCHEDULED', 'RESCHEDULED'].includes(a.status)
  )
  const pastAppts = data.appointments.filter(
    (a: any) => new Date(a.date) <= new Date() || !['SCHEDULED', 'RESCHEDULED'].includes(a.status)
  )

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Back */}
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft size={15} /> Back
      </button>

      {/* Patient header card */}
      <div className="card flex items-start gap-4">
        <div className="w-14 h-14 rounded-full bg-rose-100 flex items-center justify-center text-rose-600 font-bold text-lg shrink-0">
          {data.firstName[0]}{data.lastName[0]}
        </div>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-slate-900">{data.firstName} {data.lastName}</h1>
          <div className="flex flex-wrap gap-4 mt-1">
            <span className="flex items-center gap-1 text-sm text-slate-500">
              <Phone size={13} /> {data.phone}
            </span>
            {data.birthDate && (
              <span className="flex items-center gap-1 text-sm text-slate-500">
                <Calendar size={13} /> {format(parseISO(data.birthDate), 'dd MMM yyyy')}
              </span>
            )}
            {data.nationalId && <span className="text-sm text-slate-400">ID: {data.nationalId}</span>}
            {data.gender && <span className="text-sm text-slate-400">{data.gender}</span>}
          </div>
          {data.notes && <p className="text-sm text-amber-700 bg-amber-50 rounded px-2 py-1 mt-2 w-fit">{data.notes}</p>}
        </div>
        <div className="text-right text-xs text-slate-400">
          Patient since<br />{format(parseISO(data.createdAt), 'MMM yyyy')}
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-2">
        {isRole('DOCTOR', 'ADMIN') && (
          <button onClick={() => setShowTreatmentForm(true)} className="btn-primary">
            <Plus size={15} /> Add Treatment
          </button>
        )}
        <button onClick={() => setShowApptForm(true)} className="btn-secondary">
          <Calendar size={15} /> Book Appointment
        </button>
      </div>

      {/* Upcoming appointments */}
      {futureAppts.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
            <Calendar size={16} className="text-blue-500" /> Upcoming Appointments
          </h2>
          <div className="space-y-2">
            {futureAppts.map((a: any) => (
              <div key={a.id} className="flex items-center justify-between bg-blue-50 rounded-lg px-3 py-2.5">
                <div>
                  <div className="font-medium text-sm text-slate-800">
                    {format(parseISO(a.date), 'EEE, dd MMM yyyy · HH:mm')}
                  </div>
                  {a.notes && <div className="text-xs text-slate-500 mt-0.5">{a.notes}</div>}
                </div>
                <div className="flex items-center gap-2">
                  <AppointmentStatusBadge status={a.status} />
                  <select
                    defaultValue=""
                    onChange={e => { if (e.target.value) updateApptStatus.mutate({ id: a.id, status: e.target.value }) }}
                    className="text-xs border border-slate-200 rounded px-1.5 py-1 bg-white"
                  >
                    <option value="" disabled>Update…</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                    <option value="NO_SHOW">No Show</option>
                    <option value="RESCHEDULED">Rescheduled</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Treatment timeline */}
      <div className="card">
        <h2 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
          <Stethoscope size={16} className="text-rose-500" /> Treatment History
          <span className="text-xs font-normal text-slate-400">({data.treatments.length})</span>
        </h2>

        {data.treatments.length === 0 ? (
          <p className="text-slate-400 text-sm text-center py-4">No treatments recorded yet</p>
        ) : (
          <div className="space-y-3">
            {data.treatments.map((t: any) => (
              <TreatmentCard key={t.id} treatment={t} onRecallUpdate={(id, status) => updateRecallStatus.mutate({ id, status })} />
            ))}
          </div>
        )}
      </div>

      {/* Past appointments */}
      {pastAppts.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
            <Clock size={16} className="text-slate-400" /> Past Appointments
          </h2>
          <div className="space-y-1">
            {pastAppts.slice(0, 10).map((a: any) => (
              <div key={a.id} className="flex items-center justify-between py-2 text-sm border-b border-slate-50 last:border-0">
                <span className="text-slate-600">{format(parseISO(a.date), 'dd MMM yyyy · HH:mm')}</span>
                <div className="flex items-center gap-2">
                  {a.notes && <span className="text-slate-400 text-xs">{a.notes}</span>}
                  <AppointmentStatusBadge status={a.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Treatment form modal */}
      <Modal open={showTreatmentForm} onClose={() => setShowTreatmentForm(false)} title="Add Treatment" size="lg">
        <TreatmentForm
          patientId={patientId}
          onSuccess={() => {
            qc.invalidateQueries({ queryKey: ['patient', patientId] })
            qc.invalidateQueries({ queryKey: ['recalls'] })
            setShowTreatmentForm(false)
          }}
          onCancel={() => setShowTreatmentForm(false)}
        />
      </Modal>

      {/* Appointment form modal */}
      <Modal open={showApptForm} onClose={() => setShowApptForm(false)} title="Book Appointment">
        <AppointmentForm
          defaultPatientId={patientId}
          onSubmit={(d) => createAppt.mutate(d)}
          onCancel={() => setShowApptForm(false)}
          loading={createAppt.isPending}
        />
      </Modal>
    </div>
  )
}

function TreatmentCard({ treatment: t, onRecallUpdate }: { treatment: any; onRecallUpdate: (id: number, s: string) => void }) {
  const [expanded, setExpanded] = useState(false)

  // Compute recall due date for preview
  const effectiveMonths = t.recallMonths ?? t.treatmentType.defaultRecallMonths
  const recallDue = effectiveMonths ? addMonths(parseISO(t.treatmentDate), effectiveMonths) : null

  return (
    <div className="border border-slate-100 rounded-lg overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-slate-50 text-left"
      >
        <div className="w-2 h-2 rounded-full bg-rose-400 shrink-0" />
        <div className="flex-1">
          <span className="font-medium text-sm text-slate-800">{t.treatmentType.name}</span>
          <span className="text-slate-400 text-xs ml-2">{format(parseISO(t.treatmentDate), 'dd MMM yyyy')}</span>
        </div>
        <div className="flex items-center gap-2">
          {t.recall && <RecallStatusBadge status={t.recall.status} />}
          {t.price && <span className="text-xs text-slate-400">₪{t.price.toLocaleString()}</span>}
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-3 pt-1 border-t border-slate-50 bg-slate-50/50 text-sm space-y-2">
          <div className="flex gap-6">
            <span className="text-slate-500">Doctor: <span className="text-slate-700">{t.doctor.displayName}</span></span>
            {recallDue && (
              <span className="text-slate-500">
                Recall due: <span className="text-slate-700">{format(recallDue, 'dd MMM yyyy')}</span>
                <span className="text-slate-400 text-xs ml-1">({effectiveMonths}mo)</span>
              </span>
            )}
          </div>
          {t.notes && <p className="text-slate-600 italic">"{t.notes}"</p>}
          {t.recall && (
            <div className="flex items-center gap-2 pt-1">
              <RecallStatusBadge status={t.recall.status} />
              <select
                defaultValue=""
                onChange={e => { if (e.target.value) onRecallUpdate(t.recall.id, e.target.value) }}
                className="text-xs border border-slate-200 rounded px-1.5 py-1 bg-white"
              >
                <option value="" disabled>Update recall…</option>
                <option value="CONTACTED">Contacted</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="COMPLETED">Completed</option>
                <option value="IGNORED">Ignore</option>
              </select>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function TreatmentForm({ patientId, onSuccess, onCancel }: { patientId: number; onSuccess: () => void; onCancel: () => void }) {
  const { data: typesData } = useQuery({
    queryKey: ['treatmentTypes'],
    queryFn: () => treatmentTypesApi.list().then(r => r.data.treatmentTypes),
  })

  const [form, setForm] = useState({
    treatmentTypeId: '',
    treatmentDate: format(new Date(), 'yyyy-MM-dd'),
    price: '',
    notes: '',
    recallMode: '',     // '' = inherit
    recallMonths: '',   // '' = inherit
  })

  // Compute preview recall date
  const selectedType = typesData?.find(t => t.id === parseInt(form.treatmentTypeId))
  const effectiveMode = form.recallMode || selectedType?.recallMode || ''
  const effectiveMonths = form.recallMonths ? parseInt(form.recallMonths) : (selectedType?.defaultRecallMonths ?? null)
  const previewDate = effectiveMode !== 'NONE' && effectiveMonths && form.treatmentDate
    ? addMonths(new Date(form.treatmentDate), effectiveMonths)
    : null

  const create = useMutation({
    mutationFn: () => treatmentsApi.create(patientId, {
      treatmentTypeId: parseInt(form.treatmentTypeId),
      treatmentDate: new Date(form.treatmentDate).toISOString(),
      price: form.price ? parseFloat(form.price) : undefined,
      notes: form.notes || undefined,
      recallMonths: form.recallMonths ? parseInt(form.recallMonths) : undefined,
      recallMode: form.recallMode || undefined,
    }),
    onSuccess: () => { toast.success('Treatment added'); onSuccess() },
    onError: (err: any) => toast.error(err.response?.data?.error ?? 'Failed to add treatment'),
  })

  return (
    <form onSubmit={e => { e.preventDefault(); create.mutate() }} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Treatment Type *</label>
          <select
            className="input"
            value={form.treatmentTypeId}
            onChange={e => setForm(f => ({ ...f, treatmentTypeId: e.target.value, recallMode: '', recallMonths: '' }))}
            required
          >
            <option value="">Select treatment…</option>
            {typesData?.map(t => (
              <option key={t.id} value={t.id}>
                {t.name} {t.defaultRecallMonths ? `(${t.defaultRecallMonths}mo)` : t.recallMode === 'NONE' ? '(no recall)' : ''}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Date *</label>
          <input className="input" type="date" value={form.treatmentDate} onChange={e => setForm(f => ({ ...f, treatmentDate: e.target.value }))} required />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Price (₪)</label>
          <input className="input" type="number" placeholder="e.g. 1200" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} />
        </div>
        <div>
          <label className="label">Recall Override</label>
          <div className="flex gap-2">
            <select
              className="input flex-1"
              value={form.recallMode}
              onChange={e => setForm(f => ({ ...f, recallMode: e.target.value }))}
            >
              <option value="">Default ({effectiveMode || '—'})</option>
              <option value="AUTO">Auto</option>
              <option value="MANUAL">Manual</option>
              <option value="NONE">No recall</option>
            </select>
            {effectiveMode !== 'NONE' && (
              <input
                className="input w-24"
                type="number"
                placeholder="mo"
                min={1}
                max={60}
                value={form.recallMonths}
                onChange={e => setForm(f => ({ ...f, recallMonths: e.target.value }))}
              />
            )}
          </div>
        </div>
      </div>

      <div>
        <label className="label">Notes</label>
        <textarea className="input" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Treatment notes, products used, areas treated…" />
      </div>

      {/* Recall preview */}
      {previewDate ? (
        <div className="bg-blue-50 rounded-lg px-3 py-2 text-sm text-blue-700 flex items-center gap-2">
          <Clock size={14} />
          Recall reminder will be created for: <strong>{format(previewDate, 'dd MMM yyyy')}</strong>
          <span className="text-blue-500 text-xs">({effectiveMonths} months)</span>
        </div>
      ) : effectiveMode === 'NONE' ? (
        <div className="bg-slate-100 rounded-lg px-3 py-2 text-sm text-slate-500">No recall will be created for this treatment.</div>
      ) : null}

      <div className="flex gap-2 justify-end pt-1">
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
        <button type="submit" disabled={create.isPending} className="btn-primary">
          {create.isPending ? 'Saving…' : 'Save Treatment'}
        </button>
      </div>
    </form>
  )
}
