import { Button } from '@/components/ui/button'
import { useAuth } from '@/features/auth/context/AuthContext'
import { useNavigate } from 'react-router-dom'
import { RUTA_CAMBIAR_PASSWORD } from '@/lib/authStorage'

export function DashboardPage() {
  const { usuario, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 p-4">
      <h1 className="text-xl font-semibold">Bienvenido, {usuario?.nombre}</h1>
      <Button onClick={() => navigate('/profesionales')}>Buscar profesionales</Button>
      {usuario?.rol === 'Admin' ? (
        <Button onClick={() => navigate('/usuarios')}>Gestion de usuarios</Button>
      ) : null}
      {usuario?.rol === 'Admin' ? (
        <Button onClick={() => navigate('/auditoria')}>Auditoria</Button>
      ) : null}
      <Button variant="outline" onClick={() => navigate(RUTA_CAMBIAR_PASSWORD)}>Cambiar mi contraseña</Button>
      <Button variant="outline" onClick={logout}>Cerrar sesion</Button>
    </div>
  )
}
