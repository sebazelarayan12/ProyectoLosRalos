import { describe, test, expect, beforeEach, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '@/features/auth/context/AuthContext'
import { AUTH_TOKEN_KEY, AUTH_USUARIO_KEY } from '@/lib/authStorage'
import { AppRouter } from './AppRouter'

vi.mock('@/features/dashboard/pages/DashboardPage', () => ({ DashboardPage: () => <p>Pantalla Inicio</p> }))
vi.mock('@/features/profesionales/pages/PerfilProfesionalPage', () => ({
  PerfilProfesionalPage: () => <p>Pantalla Perfil</p>,
}))
vi.mock('@/features/profesionales/pages/CrearProfesionalPage', () => ({
  CrearProfesionalPage: () => <p>Pantalla Formulario</p>,
}))
vi.mock('@/features/profesionales/pages/EditarProfesionalPage', () => ({
  EditarProfesionalPage: () => <p>Pantalla Formulario</p>,
}))

function renderRuta(ruta: string, rol: string) {
  localStorage.setItem(AUTH_TOKEN_KEY, 'fake-token')
  localStorage.setItem(AUTH_USUARIO_KEY, JSON.stringify({ nombre: 'Ana', rol }))
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={[ruta]}>
        <AppRouter />
      </MemoryRouter>
    </AuthProvider>,
  )
}

describe('AppRouter', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  test.each(['/profesionales/nuevo', '/profesionales/abc/editar', '/usuarios', '/auditoria'])(
    'visor no entra a %s',
    async (ruta) => {
      renderRuta(ruta, 'Visor')

      expect(await screen.findByText('Pantalla Inicio')).toBeInTheDocument()
    },
  )

  test('visor entra al legajo', async () => {
    renderRuta('/profesionales/abc', 'Visor')

    expect(await screen.findByText('Pantalla Perfil')).toBeInTheDocument()
  })

  test.each(['/profesionales/nuevo', '/profesionales/abc/editar'])('administrativo entra a %s', async (ruta) => {
    renderRuta(ruta, 'Administrativo')

    expect(await screen.findByText('Pantalla Formulario')).toBeInTheDocument()
  })
})
