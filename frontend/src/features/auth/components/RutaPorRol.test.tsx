import { describe, test, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from '@/features/auth/context/AuthContext'
import { RutaPorRol } from './RutaPorRol'

function renderConRol(rol: 'Admin' | 'Administrativo') {
  localStorage.setItem('auth_token', 'fake-token')
  localStorage.setItem('auth_usuario', JSON.stringify({ nombre: 'Ana', rol }))
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/usuarios']}>
        <Routes>
          <Route path="/dashboard" element={<div>Pantalla Inicio</div>} />
          <Route element={<RutaPorRol roles={['Admin']} />}>
            <Route path="/usuarios" element={<div>Pantalla Usuarios</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

describe('RutaPorRol', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  test('con un rol permitido renderiza la ruta', () => {
    renderConRol('Admin')

    expect(screen.getByText('Pantalla Usuarios')).toBeInTheDocument()
  })

  test('con un rol no permitido redirige al inicio', () => {
    renderConRol('Administrativo')

    expect(screen.getByText('Pantalla Inicio')).toBeInTheDocument()
    expect(screen.queryByText('Pantalla Usuarios')).not.toBeInTheDocument()
  })
})
