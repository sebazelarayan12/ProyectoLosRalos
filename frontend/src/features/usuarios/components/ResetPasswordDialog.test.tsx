import { describe, test, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ResetPasswordDialog } from './ResetPasswordDialog'
import { api } from '@/lib/api'
import { toast } from 'sonner'
import type { Usuario } from '../api/buscarUsuarios'

vi.mock('@/lib/api', () => ({
  api: { post: vi.fn() },
}))

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

function wrapper({ children }: { children: ReactNode }) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

const usuario: Usuario = {
  id: 'u1',
  nombre: 'Juan Perez',
  email: 'juan@test.com',
  rol: 'Administrativo',
  activo: true,
  ultimoAcceso: null,
  fechaCreacion: '2026-01-01T00:00:00Z',
}

describe('ResetPasswordDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  test('no renderiza contenido si usuario es null', () => {
    render(<ResetPasswordDialog usuario={null} open={false} onOpenChange={vi.fn()} />, { wrapper })
    expect(screen.queryByText(/resetear password/i)).not.toBeInTheDocument()
  })

  test('resetea y muestra la password temporal hasta que se cierra', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { passwordTemporal: 'Temporal2345' } })
    const onOpenChange = vi.fn()
    const user = userEvent.setup()
    render(<ResetPasswordDialog usuario={usuario} open={true} onOpenChange={onOpenChange} />, { wrapper })

    await user.click(screen.getByRole('button', { name: /^resetear password$/i }))

    expect(await screen.findByText('Temporal2345')).toBeInTheDocument()
    expect(api.post).toHaveBeenCalledWith('/usuarios/u1/reset-password')
    expect(screen.queryByRole('button', { name: /^resetear password$/i })).not.toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: /copiar/i }))
    expect(await navigator.clipboard.readText()).toBe('Temporal2345')

    await user.click(screen.getByRole('button', { name: /listo/i }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  test('la password de una persona no aparece al abrir el dialog de otra', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { passwordTemporal: 'Temporal2345' } })
    const user = userEvent.setup()
    const { rerender } = render(<ResetPasswordDialog usuario={usuario} open={true} onOpenChange={vi.fn()} />, { wrapper })
    await user.click(screen.getByRole('button', { name: /^resetear password$/i }))
    await user.click(await screen.findByRole('button', { name: /listo/i }))

    rerender(<ResetPasswordDialog usuario={{ ...usuario, id: 'u2', nombre: 'Otra' }} open={true} onOpenChange={vi.fn()} />)

    expect(await screen.findByRole('button', { name: /^resetear password$/i })).toBeInTheDocument()
    expect(screen.queryByText('Temporal2345')).not.toBeInTheDocument()
  })

  test('si falla, muestra un toast de error y no cierra el dialog', async () => {
    vi.mocked(api.post).mockRejectedValue({ response: { data: { message: 'Usuario no encontrado' } } })
    const onOpenChange = vi.fn()
    const user = userEvent.setup()
    render(<ResetPasswordDialog usuario={usuario} open={true} onOpenChange={onOpenChange} />, { wrapper })

    await user.click(screen.getByRole('button', { name: /^resetear password$/i }))

    await screen.findByRole('button', { name: /^resetear password$/i })
    expect(toast.error).toHaveBeenCalledWith('Usuario no encontrado')
    expect(onOpenChange).not.toHaveBeenCalledWith(false)
  })
})
