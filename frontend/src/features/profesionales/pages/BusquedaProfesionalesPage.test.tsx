import { describe, test, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '@/features/auth/context/AuthContext'
import { BusquedaProfesionalesPage } from './BusquedaProfesionalesPage'
import { api } from '@/lib/api'

vi.mock('@/lib/api', () => ({
  api: { get: vi.fn() },
}))

const respuestaConResultados = {
  items: [
    {
      id: '11111111-1111-1111-1111-111111111111',
      apellido: 'Perez',
      nombre: 'Ana',
      dni: '12.345.678',
      cuil: '27-12345678-3',
      matricula: 'MP-1234',
      cargo: 'Enfermera',
      nroExpediente: '1/2020',
      tipo: 'Asistencial',
    },
  ],
  porPagina: 20,
  hasNextPage: false,
  cursor: null,
}

function mockApiGet(respuestaProfesionales: unknown) {
  vi.mocked(api.get).mockImplementation((url: string) => {
    if (url.includes('areas-operativas')) return Promise.resolve({ data: [] })
    return Promise.resolve({ data: respuestaProfesionales })
  })
}

function setUsuario(rol: 'Admin' | 'Administrativo' | 'Visor') {
  localStorage.setItem('auth_token', 'fake-token')
  localStorage.setItem('auth_usuario', JSON.stringify({ nombre: 'Ana', rol }))
}

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={['/profesionales']}>
          <Routes>
            <Route path="/profesionales" element={<BusquedaProfesionalesPage />} />
            <Route path="/profesionales/:id" element={<div>Pantalla Perfil</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  )
}

describe('BusquedaProfesionalesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  test('muestra los resultados devueltos por la API', async () => {
    setUsuario('Administrativo')
    mockApiGet(respuestaConResultados)

    renderPage()

    expect(await screen.findByText('Perez, Ana')).toBeInTheDocument()
  })

  test('sin resultados, muestra el mensaje de vacio', async () => {
    setUsuario('Administrativo')
    mockApiGet({ items: [], porPagina: 20, hasNextPage: false, cursor: null })

    renderPage()

    expect(
      await screen.findByText(/no se encontraron profesionales con esa busqueda/i),
    ).toBeInTheDocument()
  })

  test('boton Nuevo profesional visible solo para admin', async () => {
    setUsuario('Admin')
    mockApiGet(respuestaConResultados)
    renderPage()
    await screen.findByText('Perez, Ana')

    expect(screen.getByRole('button', { name: /nuevo profesional/i })).toBeInTheDocument()
  })

  test('boton Nuevo profesional tambien visible para administrativo', async () => {
    setUsuario('Administrativo')
    mockApiGet(respuestaConResultados)
    renderPage()
    await screen.findByText('Perez, Ana')

    expect(screen.getByRole('button', { name: /nuevo profesional/i })).toBeInTheDocument()
  })

  test('visor ve los resultados pero no el boton Nuevo profesional', async () => {
    setUsuario('Visor')
    mockApiGet(respuestaConResultados)
    renderPage()
    await screen.findByText('Perez, Ana')

    expect(screen.getByRole('button', { name: /ver legajo/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /nuevo profesional/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Agregar' })).not.toBeInTheDocument()
  })

  test('escribir en el buscador filtra por apellido o expediente tras el debounce', async () => {
    setUsuario('Administrativo')
    mockApiGet(respuestaConResultados)
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Perez, Ana')

    await user.type(screen.getByLabelText(/apellido o expediente/i), 'Perez')

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(
        '/profesionales',
        expect.objectContaining({ params: expect.objectContaining({ busqueda: 'Perez' }) }),
      )
    })
  })

  test('click en Ver legajo navega al perfil del profesional', async () => {
    setUsuario('Administrativo')
    mockApiGet(respuestaConResultados)
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Perez, Ana')

    await user.click(screen.getByRole('button', { name: /ver legajo/i }))

    expect(await screen.findByText('Pantalla Perfil')).toBeInTheDocument()
  })

  test('elegir un filtro de tipo lo manda como param y resetea la paginacion', async () => {
    setUsuario('Administrativo')
    mockApiGet(respuestaConResultados)
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Perez, Ana')

    await user.click(screen.getByRole('button', { name: /^filtros$/i }))
    await user.click(screen.getByRole('combobox', { name: /tipo de legajo/i }))
    await user.click(await screen.findByRole('option', { name: /^asistencial$/i }))

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(
        '/profesionales',
        expect.objectContaining({
          params: expect.objectContaining({ tipo: 'Asistencial', cursor: undefined }),
        }),
      )
    })
  })

  test('elegir un filtro de estado lo manda como param y resetea la paginacion', async () => {
    setUsuario('Administrativo')
    mockApiGet(respuestaConResultados)
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Perez, Ana')

    await user.click(screen.getByRole('button', { name: /^filtros$/i }))
    await user.click(screen.getByRole('combobox', { name: /estado/i }))
    await user.click(await screen.findByRole('option', { name: /^inactivos$/i }))

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(
        '/profesionales',
        expect.objectContaining({
          params: expect.objectContaining({ estado: 'Inactivos', cursor: undefined }),
        }),
      )
    })
  })

  test('Siguiente pide la proxima pagina con el cursor devuelto', async () => {
    setUsuario('Administrativo')
    mockApiGet({ ...respuestaConResultados, hasNextPage: true, cursor: 'cursor-pagina-2' })
    const user = userEvent.setup()
    renderPage()
    await screen.findByText('Perez, Ana')

    await user.click(screen.getByRole('button', { name: /siguiente/i }))

    await waitFor(() => {
      expect(api.get).toHaveBeenCalledWith(
        '/profesionales',
        expect.objectContaining({ params: expect.objectContaining({ cursor: 'cursor-pagina-2' }) }),
      )
    })
  })

  test('Anterior esta deshabilitado en la primera pagina', async () => {
    setUsuario('Administrativo')
    mockApiGet(respuestaConResultados)
    renderPage()
    await screen.findByText('Perez, Ana')

    expect(screen.getByRole('button', { name: /anterior/i })).toBeDisabled()
  })

  test('si la API falla lo dice y permite reintentar, en vez de mostrar una lista vacia', async () => {
    setUsuario('Administrativo')
    vi.mocked(api.get).mockImplementation((url: string) =>
      url.includes('areas-operativas') ? Promise.resolve({ data: [] }) : Promise.reject(new Error('sin red')),
    )
    const user = userEvent.setup()
    renderPage()

    expect(await screen.findByText(/no se pudieron cargar los profesionales/i)).toBeInTheDocument()
    expect(screen.queryByText(/comenza tu busqueda/i)).not.toBeInTheDocument()

    mockApiGet(respuestaConResultados)
    await user.click(screen.getByRole('button', { name: /reintentar/i }))

    expect(await screen.findByText(/perez, ana/i)).toBeInTheDocument()
  })
})
