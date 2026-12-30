import { Navigate, useLocation } from 'react-router-dom'
import { AppLayout } from '@/components/AppLayout'
import { useAuth } from '@/features/auth/context/AuthContext'
import { RUTA_CAMBIAR_PASSWORD } from '@/lib/authStorage'

export function PrivateRoute() {
  const { token, usuario } = useAuth()
  const { pathname } = useLocation()

  if (!token) return <Navigate to="/login" replace />

  if (usuario?.debeCambiarPassword && pathname !== RUTA_CAMBIAR_PASSWORD) {
    return <Navigate to={RUTA_CAMBIAR_PASSWORD} replace />
  }

  return <AppLayout />
}
