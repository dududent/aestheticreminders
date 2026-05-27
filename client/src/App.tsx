import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { Shell } from './components/layout/Shell'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { LoginPage } from './pages/LoginPage'
import { RecallDashboardPage } from './pages/RecallDashboardPage'
import { PatientsPage } from './pages/PatientsPage'
import { PatientProfilePage } from './pages/PatientProfilePage'
import { AppointmentCalendarPage } from './pages/AppointmentCalendarPage'
import { AdminPage } from './pages/AdminPage'
import { useAuthStore } from './store/authStore'
import { authApi } from './api/auth'
import type { AuthUser } from './store/authStore'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000 },
  },
})

function AuthInitializer({ children }: { children: React.ReactNode }) {
  const { setAuth, user } = useAuthStore()
  // Prevent flash-of-unauthenticated-content while we probe the session cookie
  const [checking, setChecking] = useState(!user)

  useEffect(() => {
    if (user) {
      setChecking(false)
      return
    }
    // Only probe if we're not already on the login page (avoids redirect loop)
    if (window.location.pathname === '/login') {
      setChecking(false)
      return
    }
    authApi.me()
      .then(res => { setAuth(res.data.user as AuthUser, '') })
      .catch(() => { /* no cookie / expired — ProtectedRoute will redirect */ })
      .finally(() => setChecking(false))
  }, [])

  if (checking) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-400 text-sm animate-pulse">Loading…</div>
      </div>
    )
  }

  return <>{children}</>
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthInitializer>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Shell />
                </ProtectedRoute>
              }
            >
              <Route index element={<RecallDashboardPage />} />
              <Route path="patients" element={<PatientsPage />} />
              <Route path="patients/:id" element={<PatientProfilePage />} />
              <Route path="appointments" element={<AppointmentCalendarPage />} />
              <Route
                path="admin"
                element={
                  <ProtectedRoute requiredRoles={['ADMIN']}>
                    <AdminPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </AuthInitializer>
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </QueryClientProvider>
  )
}
