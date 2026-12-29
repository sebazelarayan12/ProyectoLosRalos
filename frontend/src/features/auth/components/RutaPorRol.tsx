import { Navigate, Outlet } from 'react-router-dom'
import { useAuth, type Usuario } from '@/features/auth/context/AuthContext'

/** Evita mostrar pantallas que el rol no puede usar. La autorizacion real la aplica la API. */
export function RutaPorRol({ roles }: { roles: Usuario['rol'][] }) {
  const { usuario } = useAuth()

  return usuario && roles.includes(usuario.rol) ? <Outlet /> : <Navigate to="/dashboard" replace />
}
