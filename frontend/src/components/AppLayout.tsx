import { Suspense } from 'react'
import { Outlet, Link } from 'react-router-dom'
import { PantallaCargando } from '@/components/PantallaCargando'
import { useAuth } from '@/features/auth/context/AuthContext'
import { MenuCuenta } from '@/components/MenuCuenta'

function iniciales(nombre: string) {
  return nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase())
    .join('')
}

export function AppLayout() {
  const { usuario, logout } = useAuth()
  const etiquetaRol = usuario?.rol === 'Admin' ? 'Administrador' : (usuario?.rol ?? '')

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-14 items-center justify-between border-b bg-background px-4">
        <Link to="/dashboard" className="flex min-w-0 items-center gap-2.5">
          <img src="/icono.png" alt="" className="size-[30px] shrink-0" />
          <div className="flex min-w-0 flex-col leading-[1.05]">
            <span className="font-heading text-sm font-semibold">Legajos Digitales</span>
            <span className="text-[11px] font-medium whitespace-nowrap text-muted-foreground">
              Hospital Los Ralos
            </span>
          </div>
        </Link>
        {usuario ? (
          <MenuCuenta
            nombre={usuario.nombre}
            rol={etiquetaRol}
            iniciales={iniciales(usuario.nombre)}
            onCerrarSesion={logout}
          />
        ) : null}
      </header>
      <main className="flex-1">
        <Suspense fallback={<PantallaCargando />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  )
}
