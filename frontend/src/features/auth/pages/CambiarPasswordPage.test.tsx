import { describe, test, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '@/features/auth/context/AuthContext'
import { PrivateRoute } from '@/features/auth/components/PrivateRoute'
import { AUTH_TOKEN_KEY, AUTH_USUARIO_KEY } from '@/lib/authStorage'
import { api } from '@/lib/api'
import { CambiarPasswordPage } from './CambiarPasswordPage'

vi.mock('@/lib/api', () => ({ api: { post: vi.fn() } }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

function renderEn(ruta: string, debeCambiarPassword: boolean) {
  localStorage.setItem(AUTH_TOKEN_KEY, 'fake-token')
  localStorage.setItem(AUTH_USUARIO_KEY, JSON.stringify({ nombre: 'Ana', rol: 'Visor', debeCambiarPassword }))
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <MemoryRouter initialEntries={[ruta]}>
          <Routes>
            <Route element={<PrivateRoute />}>
              <Route path="/cambiar-password" element={<CambiarPasswordPage />} />
              <Route path="/profesionales" element={<p>Pantalla busqueda</p>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  )
}

const requisito = (texto: RegExp) =>
  within(screen.getByRole('list', { name: /requisitos/i })).getByText(texto).closest('li')!

async function completar(actual: string, nueva: string, repetida = nueva) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText(/^contraseña (actual|temporal)/i), actual)
  await user.type(screen.getByLabelText(/^contraseña nueva/i), nueva)
  await user.type(screen.getByLabelText(/^repetir/i), repetida)
  await user.click(screen.getByRole('button', { name: /guardar contraseña/i }))
}

describe('CambiarPasswordPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  test('con password temporal, cualquier pantalla lleva a cambiarla', () => {
    renderEn('/profesionales', true)

    expect(screen.queryByText('Pantalla busqueda')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /elegi tu contraseña/i })).toBeInTheDocument()
  })

  test('sin password temporal no interrumpe la navegacion', () => {
    renderEn('/profesionales', false)

    expect(screen.getByText('Pantalla busqueda')).toBeInTheDocument()
  })

  test('el boton Volver al inicio lleva a la lista de profesionales', async () => {
    renderEn('/cambiar-password', false)

    await userEvent.setup().click(screen.getByRole('link', { name: 'Volver al inicio' }))

    expect(await screen.findByText('Pantalla busqueda')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Volver al inicio' })).not.toBeInTheDocument()
  })

  test('con password temporal no ofrece volver al inicio, porque volveria a esta pantalla', () => {
    renderEn('/cambiar-password', true)

    expect(screen.queryByRole('link', { name: 'Volver al inicio' })).not.toBeInTheDocument()
  })

  test('cada requisito pasa de rojo a verde al cumplirse', async () => {
    renderEn('/cambiar-password', true)
    const user = userEvent.setup()
    const requisitos = [/8 caracteres/i, /mayuscula/i, /minuscula/i, /numero/i]
    for (const texto of requisitos) {
      expect(requisito(texto)).toHaveClass('text-destructive')
      expect(requisito(texto)).toHaveTextContent(/falta/i)
    }

    const nueva = screen.getByLabelText(/^contraseña nueva/i)
    await user.type(nueva, 'abc')
    expect(requisito(/minuscula/i)).toHaveClass('text-success')
    expect(requisito(/minuscula/i)).toHaveTextContent(/cumplido/i)
    expect(requisito(/mayuscula/i)).toHaveClass('text-destructive')

    await user.type(nueva, 'DEFG7')
    for (const texto of requisitos) expect(requisito(texto)).toHaveClass('text-success')

    await user.clear(nueva)
    expect(requisito(/8 caracteres/i)).toHaveClass('text-destructive')
  })

  test.each([
    ['actual', /^contraseña temporal/i],
    ['nueva', /^contraseña nueva/i],
    ['repetida', /^repetir/i],
  ])('el ojito de la clave %s muestra y oculta solo ese campo', async (clave, etiqueta) => {
    renderEn('/cambiar-password', true)
    const user = userEvent.setup()
    const campo = screen.getByLabelText(etiqueta)
    await user.type(campo, 'MiClave123')
    expect(campo).toHaveAttribute('type', 'password')

    await user.click(screen.getByRole('button', { name: `Mostrar clave ${clave}` }))
    expect(campo).toHaveAttribute('type', 'text')
    expect(campo).toHaveValue('MiClave123')
    expect(screen.getAllByRole('button', { name: /^mostrar clave/i })).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: `Ocultar clave ${clave}` }))
    expect(campo).toHaveAttribute('type', 'password')
  })

  test('guarda la password y deja seguir usando la app', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: undefined })
    renderEn('/cambiar-password', true)

    await completar('temporal123', 'MiClave123')

    expect(await screen.findByText('Pantalla busqueda')).toBeInTheDocument()
    expect(api.post).toHaveBeenCalledWith('/auth/cambiar-password', {
      passwordActual: 'temporal123',
      passwordNueva: 'MiClave123',
    })
    expect(JSON.parse(localStorage.getItem(AUTH_USUARIO_KEY)!).debeCambiarPassword).toBe(false)
  })

  test('no envia si falta un requisito o no coinciden', async () => {
    renderEn('/cambiar-password', false)
    await completar('temporal123', 'miclave123', 'otra')

    expect(await screen.findByText(/no coinciden/i)).toBeInTheDocument()
    expect(api.post).not.toHaveBeenCalled()
  })

  test('muestra el error de la API y se queda en la pantalla', async () => {
    vi.mocked(api.post).mockRejectedValue({
      response: { status: 400, data: { message: 'La contrasenia actual no es correcta' } },
    })
    renderEn('/cambiar-password', true)

    await completar('incorrecta', 'MiClave123')

    expect(await screen.findByRole('alert')).toHaveTextContent('La contrasenia actual no es correcta')
    expect(screen.queryByText('Pantalla busqueda')).not.toBeInTheDocument()
  })
})
