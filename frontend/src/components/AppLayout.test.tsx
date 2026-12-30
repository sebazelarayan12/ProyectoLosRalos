import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { AppLayout } from './AppLayout'
import { AuthProvider } from '@/features/auth/context/AuthContext'
import { AUTH_TOKEN_KEY, AUTH_USUARIO_KEY } from '@/lib/authStorage'

function renderLayout() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/profesionales']}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/profesionales" element={<p>Pantalla busqueda</p>} />
            <Route path="/dashboard" element={<p>Pantalla dashboard</p>} />
            <Route path="/cambiar-password" element={<p>Pantalla password</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

describe('AppLayout', () => {
  beforeEach(() => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'fake-token')
    localStorage.setItem(AUTH_USUARIO_KEY, JSON.stringify({ nombre: 'Ana', rol: 'Admin' }))
  })

  test('el titulo Legajos Digitales es un link al dashboard', async () => {
    const user = userEvent.setup()
    renderLayout()

    await user.click(screen.getByRole('link', { name: /legajos digitales/i }))

    expect(await screen.findByText('Pantalla dashboard')).toBeInTheDocument()
  })

  test.each([
    ['Admin', 'Administrador'],
    ['Administrativo', 'Administrativo'],
    ['Visor', 'Visor'],
  ])('con rol %s el encabezado muestra %s', (rol, etiqueta) => {
    localStorage.setItem(AUTH_USUARIO_KEY, JSON.stringify({ nombre: 'Ana', rol }))
    renderLayout()

    expect(screen.getByText(etiqueta)).toBeInTheDocument()
  })

  test('las iniciales abren un menu con los datos de la cuenta y el cambio de contraseña', async () => {
    const user = userEvent.setup()
    renderLayout()

    await user.click(screen.getByRole('button', { name: 'Mi cuenta' }))
    const menu = await screen.findByRole('menu')
    expect(menu).toHaveTextContent('Ana')
    expect(menu).toHaveTextContent('Administrador')

    await user.click(screen.getByRole('menuitem', { name: 'Cambiar mi contraseña' }))

    expect(await screen.findByText('Pantalla password')).toBeInTheDocument()
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  test('se cierra la sesion desde el menu, que es el ultimo boton del encabezado', async () => {
    const user = userEvent.setup()
    renderLayout()
    expect(screen.queryByRole('button', { name: /cerrar sesion/i })).not.toBeInTheDocument()
    const botones = within(screen.getByRole('banner')).getAllByRole('button')
    expect(botones.at(-1)).toHaveAccessibleName('Mi cuenta')

    await user.click(screen.getByRole('button', { name: 'Mi cuenta' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Cerrar sesion' }))

    expect(localStorage.getItem(AUTH_TOKEN_KEY)).toBeNull()
  })

  test('el modo oscuro se cambia desde el menu', async () => {
    const user = userEvent.setup()
    renderLayout()
    expect(screen.queryByRole('button', { name: /activar modo/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Mi cuenta' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Activar modo oscuro' }))
    expect(document.documentElement).toHaveClass('dark')

    await user.click(screen.getByRole('button', { name: 'Mi cuenta' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Activar modo claro' }))
    expect(document.documentElement).not.toHaveClass('dark')
  })

  describe('instalar app desde el menu', () => {
    const abrirMenu = async () => {
      const user = userEvent.setup()
      renderLayout()
      await user.click(screen.getByRole('button', { name: 'Mi cuenta' }))
      await screen.findByRole('menu')
      return user
    }
    const opcion = () => screen.queryByRole('menuitem', { name: 'Instalar app' })

    beforeEach(() => {
      vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Linux; Android 13) Chrome/140.0.0.0', maxTouchPoints: 5 })
    })
    afterEach(() => {
      vi.unstubAllGlobals()
      vi.restoreAllMocks()
    })

    test('ya no esta suelto en el encabezado y los pasos quedan abiertos al cerrarse el menu', async () => {
      const user = await abrirMenu()
      expect(screen.queryByRole('button', { name: 'Instalar app', hidden: true })).not.toBeInTheDocument()

      await user.click(opcion()!)

      expect(await screen.findByRole('dialog')).toHaveTextContent(/instalar en tu celular/i)
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    })

    test('si el navegador lo permite, instala directo', async () => {
      const prompt = vi.fn().mockResolvedValue(undefined)
      act(() => {
        window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'), { prompt }))
      })
      const user = await abrirMenu()

      await user.click(opcion()!)

      expect(prompt).toHaveBeenCalledOnce()
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })

    test('dentro de la app instalada no se ofrece', async () => {
      vi.spyOn(window, 'matchMedia').mockImplementation(
        (query) => ({ matches: query === '(display-mode: standalone)', media: query }) as MediaQueryList,
      )
      await abrirMenu()

      expect(opcion()).not.toBeInTheDocument()
    })
  })
})
