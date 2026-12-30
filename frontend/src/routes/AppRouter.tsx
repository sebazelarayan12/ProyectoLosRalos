import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { PantallaCargando } from '@/components/PantallaCargando'
import { PrivateRoute } from '@/features/auth/components/PrivateRoute'
import { RutaPorRol } from '@/features/auth/components/RutaPorRol'
import { ROLES_ESCRITURA } from '@/features/auth/lib/roles'
import { RUTA_CAMBIAR_PASSWORD } from '@/lib/authStorage'

const LoginPage = lazy(() =>
  import('@/features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })),
)
const CambiarPasswordPage = lazy(() =>
  import('@/features/auth/pages/CambiarPasswordPage').then((m) => ({ default: m.CambiarPasswordPage })),
)
const DashboardPage = lazy(() =>
  import('@/features/dashboard/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })),
)
const BusquedaProfesionalesPage = lazy(() =>
  import('@/features/profesionales/pages/BusquedaProfesionalesPage').then((m) => ({
    default: m.BusquedaProfesionalesPage,
  })),
)
const PerfilProfesionalPage = lazy(() =>
  import('@/features/profesionales/pages/PerfilProfesionalPage').then((m) => ({
    default: m.PerfilProfesionalPage,
  })),
)
const CrearProfesionalPage = lazy(() =>
  import('@/features/profesionales/pages/CrearProfesionalPage').then((m) => ({
    default: m.CrearProfesionalPage,
  })),
)
const EditarProfesionalPage = lazy(() =>
  import('@/features/profesionales/pages/EditarProfesionalPage').then((m) => ({
    default: m.EditarProfesionalPage,
  })),
)
const GestionUsuariosPage = lazy(() =>
  import('@/features/usuarios/pages/GestionUsuariosPage').then((m) => ({ default: m.GestionUsuariosPage })),
)
const CrearUsuarioPage = lazy(() =>
  import('@/features/usuarios/pages/CrearUsuarioPage').then((m) => ({ default: m.CrearUsuarioPage })),
)
const AuditoriaPage = lazy(() =>
  import('@/features/auditoria/pages/AuditoriaPage').then((m) => ({ default: m.AuditoriaPage })),
)

export function AppRouter() {
  return (
    // AppLayout tiene su propio Suspense: al navegar entre pantallas privadas el header no parpadea.
    <Suspense fallback={<PantallaCargando />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<PrivateRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path={RUTA_CAMBIAR_PASSWORD} element={<CambiarPasswordPage />} />
          <Route path="/profesionales" element={<BusquedaProfesionalesPage />} />
          <Route path="/profesionales/:id" element={<PerfilProfesionalPage />} />
          <Route element={<RutaPorRol roles={ROLES_ESCRITURA} />}>
            <Route path="/profesionales/nuevo" element={<CrearProfesionalPage />} />
            <Route path="/profesionales/:id/editar" element={<EditarProfesionalPage />} />
          </Route>
          <Route element={<RutaPorRol roles={['Admin']} />}>
            <Route path="/usuarios" element={<GestionUsuariosPage />} />
            <Route path="/usuarios/nuevo" element={<CrearUsuarioPage />} />
            <Route path="/auditoria" element={<AuditoriaPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Suspense>
  )
}
