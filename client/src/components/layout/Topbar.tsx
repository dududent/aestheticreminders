import { LogOut, User } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { authApi } from '../../api/auth'
import { toast } from 'sonner'

const roleLabels: Record<string, string> = {
  DOCTOR: 'Doctor',
  SECRETARY: 'Secretary',
  ADMIN: 'Admin',
}

export function Topbar() {
  const { user, clearAuth } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = async () => {
    try { await authApi.logout() } catch { /* ignore */ }
    clearAuth()
    navigate('/login')
    toast.success('Logged out')
  }

  return (
    <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between flex-shrink-0">
      <div /> {/* spacer */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 text-sm">
          <div className="w-7 h-7 rounded-full bg-rose-100 flex items-center justify-center">
            <User size={14} className="text-rose-600" />
          </div>
          <span className="text-slate-700 font-medium">{user?.displayName}</span>
          <span className="text-slate-400 text-xs">({roleLabels[user?.role ?? ''] ?? user?.role})</span>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 px-2 py-1.5 rounded-lg hover:bg-slate-100"
        >
          <LogOut size={15} />
          Logout
        </button>
      </div>
    </header>
  )
}
