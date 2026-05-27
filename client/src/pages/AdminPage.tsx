import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { treatmentTypesApi, type TreatmentType } from '../api/treatmentTypes'
import { usersApi } from '../api/users'
import { Modal } from '../components/ui/Modal'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, KeyRound } from 'lucide-react'

export function AdminPage() {
  const [tab, setTab] = useState<'types' | 'users'>('types')

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-900 mb-5">Admin</h1>

      <div className="flex gap-1 border-b border-slate-200 mb-6">
        {(['types', 'users'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium -mb-px border-b-2 transition-colors ${
              tab === t ? 'border-rose-600 text-rose-600' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            {t === 'types' ? 'Treatment Types' : 'Users'}
          </button>
        ))}
      </div>

      {tab === 'types' ? <TreatmentTypesTab /> : <UsersTab />}
    </div>
  )
}

function TreatmentTypesTab() {
  const qc = useQueryClient()
  const [editItem, setEditItem] = useState<TreatmentType | null>(null)
  const [showAdd, setShowAdd] = useState(false)

  const { data } = useQuery({
    queryKey: ['treatmentTypes'],
    queryFn: () => treatmentTypesApi.list().then(r => r.data.treatmentTypes),
  })

  const deleteType = useMutation({
    mutationFn: treatmentTypesApi.delete,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['treatmentTypes'] }); toast.success('Deleted') },
    onError: () => toast.error('Cannot delete — treatment records exist'),
  })

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <p className="text-sm text-slate-500">{data?.length} treatment types</p>
        <button onClick={() => setShowAdd(true)} className="btn-primary"><Plus size={15} /> Add Type</button>
      </div>

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50 text-xs text-slate-500 uppercase">
              <th className="text-left px-4 py-2.5 font-medium">Name</th>
              <th className="text-left px-4 py-2.5 font-medium">Default Recall</th>
              <th className="text-left px-4 py-2.5 font-medium">Mode</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {data?.map(t => (
              <tr key={t.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-800">{t.name}</td>
                <td className="px-4 py-3 text-slate-600">
                  {t.defaultRecallMonths ? `${t.defaultRecallMonths} months` : '—'}
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                    t.recallMode === 'AUTO' ? 'bg-green-100 text-green-700' :
                    t.recallMode === 'MANUAL' ? 'bg-blue-100 text-blue-700' :
                    'bg-slate-100 text-slate-500'
                  }`}>
                    {t.recallMode}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-1 justify-end">
                    <button onClick={() => setEditItem(t)} className="btn-ghost p-1.5"><Pencil size={14} /></button>
                    <button onClick={() => { if (confirm(`Delete "${t.name}"?`)) deleteType.mutate(t.id) }} className="btn-ghost p-1.5 text-red-400 hover:text-red-600"><Trash2 size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="New Treatment Type">
        <TreatmentTypeForm onSuccess={() => { qc.invalidateQueries({ queryKey: ['treatmentTypes'] }); setShowAdd(false) }} onCancel={() => setShowAdd(false)} />
      </Modal>
      <Modal open={!!editItem} onClose={() => setEditItem(null)} title="Edit Treatment Type">
        {editItem && <TreatmentTypeForm initial={editItem} onSuccess={() => { qc.invalidateQueries({ queryKey: ['treatmentTypes'] }); setEditItem(null) }} onCancel={() => setEditItem(null)} />}
      </Modal>
    </div>
  )
}

function TreatmentTypeForm({ initial, onSuccess, onCancel }: { initial?: TreatmentType; onSuccess: () => void; onCancel: () => void }) {
  const [form, setForm] = useState({ name: initial?.name ?? '', defaultRecallMonths: initial?.defaultRecallMonths?.toString() ?? '', recallMode: initial?.recallMode ?? 'AUTO' as string })

  const save = useMutation({
    mutationFn: () => initial
      ? treatmentTypesApi.update(initial.id, { name: form.name, defaultRecallMonths: form.defaultRecallMonths ? parseInt(form.defaultRecallMonths) : null, recallMode: form.recallMode as any })
      : treatmentTypesApi.create({ name: form.name, defaultRecallMonths: form.defaultRecallMonths ? parseInt(form.defaultRecallMonths) : undefined, recallMode: form.recallMode as any }),
    onSuccess: () => { toast.success(initial ? 'Updated' : 'Created'); onSuccess() },
    onError: (err: any) => toast.error(err.response?.data?.error ?? 'Failed'),
  })

  return (
    <form onSubmit={e => { e.preventDefault(); save.mutate() }} className="space-y-4">
      <div>
        <label className="label">Name *</label>
        <input className="input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Default Recall (months)</label>
          <input className="input" type="number" min={1} max={60} value={form.defaultRecallMonths} onChange={e => setForm(f => ({ ...f, defaultRecallMonths: e.target.value }))} placeholder="e.g. 4" />
        </div>
        <div>
          <label className="label">Recall Mode</label>
          <select className="input" value={form.recallMode} onChange={e => setForm(f => ({ ...f, recallMode: e.target.value }))}>
            <option value="AUTO">Auto</option>
            <option value="MANUAL">Manual</option>
            <option value="NONE">None</option>
          </select>
        </div>
      </div>
      <div className="flex gap-2 justify-end pt-1">
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
        <button type="submit" disabled={save.isPending} className="btn-primary">{save.isPending ? 'Saving…' : 'Save'}</button>
      </div>
    </form>
  )
}

function UsersTab() {
  const qc = useQueryClient()
  const [showAdd, setShowAdd] = useState(false)
  const [resetUserId, setResetUserId] = useState<number | null>(null)

  const { data } = useQuery({ queryKey: ['users'], queryFn: () => usersApi.list().then(r => r.data.users) })

  const roleColors: Record<string, string> = { ADMIN: 'bg-rose-100 text-rose-700', DOCTOR: 'bg-blue-100 text-blue-700', SECRETARY: 'bg-green-100 text-green-700' }

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <p className="text-sm text-slate-500">{data?.length} users</p>
        <button onClick={() => setShowAdd(true)} className="btn-primary"><Plus size={15} /> Add User</button>
      </div>

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50 text-xs text-slate-500 uppercase">
              <th className="text-left px-4 py-2.5 font-medium">Name</th>
              <th className="text-left px-4 py-2.5 font-medium">Username</th>
              <th className="text-left px-4 py-2.5 font-medium">Role</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {data?.map(u => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-800">{u.displayName}</td>
                <td className="px-4 py-3 text-slate-500 font-mono text-xs">{u.username}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${roleColors[u.role] ?? 'bg-slate-100 text-slate-500'}`}>{u.role}</span>
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => setResetUserId(u.id)} className="btn-ghost p-1.5 text-slate-400 hover:text-slate-600">
                    <KeyRound size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="New User">
        <UserForm onSuccess={() => { qc.invalidateQueries({ queryKey: ['users'] }); setShowAdd(false) }} onCancel={() => setShowAdd(false)} />
      </Modal>
      <Modal open={!!resetUserId} onClose={() => setResetUserId(null)} title="Reset Password">
        {resetUserId && <ResetPasswordForm userId={resetUserId} onSuccess={() => setResetUserId(null)} onCancel={() => setResetUserId(null)} />}
      </Modal>
    </div>
  )
}

function UserForm({ onSuccess, onCancel }: { onSuccess: () => void; onCancel: () => void }) {
  const [form, setForm] = useState({ username: '', password: '', role: 'SECRETARY', displayName: '' })

  const create = useMutation({
    mutationFn: () => usersApi.create(form),
    onSuccess: () => { toast.success('User created'); onSuccess() },
    onError: (err: any) => toast.error(err.response?.data?.error ?? 'Failed'),
  })

  return (
    <form onSubmit={e => { e.preventDefault(); create.mutate() }} className="space-y-4">
      <div>
        <label className="label">Display Name *</label>
        <input className="input" value={form.displayName} onChange={e => setForm(f => ({ ...f, displayName: e.target.value }))} required placeholder="e.g. Dr. Rachel Green" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Username *</label>
          <input className="input" value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} required placeholder="e.g. dr.rachel" />
        </div>
        <div>
          <label className="label">Role</label>
          <select className="input" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
            <option value="SECRETARY">Secretary</option>
            <option value="DOCTOR">Doctor</option>
            <option value="ADMIN">Admin</option>
          </select>
        </div>
      </div>
      <div>
        <label className="label">Password *</label>
        <input className="input" type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required minLength={6} />
      </div>
      <div className="flex gap-2 justify-end pt-1">
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
        <button type="submit" disabled={create.isPending} className="btn-primary">{create.isPending ? 'Creating…' : 'Create User'}</button>
      </div>
    </form>
  )
}

function ResetPasswordForm({ userId, onSuccess, onCancel }: { userId: number; onSuccess: () => void; onCancel: () => void }) {
  const [password, setPassword] = useState('')

  const reset = useMutation({
    mutationFn: () => usersApi.resetPassword(userId, password),
    onSuccess: () => { toast.success('Password reset'); onSuccess() },
    onError: () => toast.error('Failed to reset password'),
  })

  return (
    <form onSubmit={e => { e.preventDefault(); reset.mutate() }} className="space-y-4">
      <div>
        <label className="label">New Password *</label>
        <input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
      </div>
      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
        <button type="submit" disabled={reset.isPending} className="btn-primary">Reset Password</button>
      </div>
    </form>
  )
}
