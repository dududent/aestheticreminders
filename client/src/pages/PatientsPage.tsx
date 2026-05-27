import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { patientsApi, type Patient } from '../api/patients'
import { Modal } from '../components/ui/Modal'
import { toast } from 'sonner'
import { Search, Plus, Phone, Calendar, ChevronRight } from 'lucide-react'
import { format, parseISO } from 'date-fns'

function PatientForm({ onSuccess, onCancel }: { onSuccess: () => void; onCancel: () => void }) {
  const [form, setForm] = useState({ firstName: '', lastName: '', nationalId: '', gender: 'FEMALE', phone: '', birthDate: '', notes: '' })
  const qc = useQueryClient()

  const create = useMutation({
    mutationFn: () => patientsApi.create(form),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['patients'] })
      toast.success(`Patient ${res.data.patient.firstName} ${res.data.patient.lastName} added`)
      onSuccess()
    },
    onError: (err: any) => toast.error(err.response?.data?.error ?? 'Failed to add patient'),
  })

  return (
    <form onSubmit={e => { e.preventDefault(); create.mutate() }} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">First Name *</label>
          <input className="input" value={form.firstName} onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))} required />
        </div>
        <div>
          <label className="label">Last Name *</label>
          <input className="input" value={form.lastName} onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))} required />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Phone *</label>
          <input className="input" type="tel" placeholder="05X-XXXXXXX" value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} required />
        </div>
        <div>
          <label className="label">ID Number</label>
          <input className="input" value={form.nationalId} onChange={e => setForm(f => ({ ...f, nationalId: e.target.value }))} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Gender</label>
          <select className="input" value={form.gender} onChange={e => setForm(f => ({ ...f, gender: e.target.value }))}>
            <option value="FEMALE">Female</option>
            <option value="MALE">Male</option>
            <option value="OTHER">Other</option>
          </select>
        </div>
        <div>
          <label className="label">Birth Date</label>
          <input className="input" type="date" value={form.birthDate} onChange={e => setForm(f => ({ ...f, birthDate: e.target.value }))} />
        </div>
      </div>
      <div>
        <label className="label">Notes</label>
        <textarea className="input" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Any important notes..." />
      </div>
      <div className="flex gap-2 justify-end pt-1">
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
        <button type="submit" disabled={create.isPending} className="btn-primary">
          {create.isPending ? 'Adding…' : 'Add Patient'}
        </button>
      </div>
    </form>
  )
}

export function PatientsPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  // Auto-focus search on mount
  useEffect(() => { searchRef.current?.focus() }, [])

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 250)
    return () => clearTimeout(t)
  }, [search])

  // Ctrl+K global shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        searchRef.current?.focus()
        searchRef.current?.select()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const { data, isLoading } = useQuery({
    queryKey: ['patients', debouncedSearch],
    queryFn: () => patientsApi.list(debouncedSearch).then(r => r.data),
  })

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Patients</h1>
          {data && <p className="text-slate-500 text-sm mt-0.5">{data.total} patients registered</p>}
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary">
          <Plus size={16} /> New Patient
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          ref={searchRef}
          className="input pl-9 pr-24"
          placeholder="Search by name, phone, or ID…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
          Ctrl+K
        </span>
      </div>

      {/* Patient list */}
      {isLoading ? (
        <div className="space-y-2">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="card h-16 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : (
        <div className="space-y-1.5">
          {data?.patients.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <Search size={32} className="mx-auto mb-2 opacity-40" />
              <p>No patients found{debouncedSearch && ` for "${debouncedSearch}"`}</p>
            </div>
          ) : (
            data?.patients.map(p => <PatientRow key={p.id} patient={p} onClick={() => navigate(`/patients/${p.id}`)} />)
          )}
        </div>
      )}

      {/* Add patient modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="New Patient">
        <PatientForm onSuccess={() => setShowAdd(false)} onCancel={() => setShowAdd(false)} />
      </Modal>
    </div>
  )
}

function PatientRow({ patient, onClick }: { patient: Patient; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full card flex items-center gap-4 hover:border-rose-200 hover:bg-rose-50/30 transition-colors text-left p-3.5 group"
    >
      <div className="w-10 h-10 rounded-full bg-rose-100 flex items-center justify-center text-rose-600 font-semibold text-sm shrink-0">
        {patient.firstName[0]}{patient.lastName[0]}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-slate-900">
          {patient.firstName} {patient.lastName}
        </div>
        <div className="flex items-center gap-3 mt-0.5">
          <span className="flex items-center gap-1 text-xs text-slate-500">
            <Phone size={11} /> {patient.phone}
          </span>
          {patient.birthDate && (
            <span className="flex items-center gap-1 text-xs text-slate-500">
              <Calendar size={11} /> {format(parseISO(patient.birthDate), 'dd MMM yyyy')}
            </span>
          )}
          {patient.nationalId && (
            <span className="text-xs text-slate-400">ID: {patient.nationalId}</span>
          )}
        </div>
      </div>
      {patient._count && (
        <div className="flex gap-3 text-xs text-slate-400">
          <span>{patient._count.treatments} treatments</span>
          <span>{patient._count.appointments} appts</span>
        </div>
      )}
      <ChevronRight size={16} className="text-slate-300 group-hover:text-rose-400 shrink-0" />
    </button>
  )
}
