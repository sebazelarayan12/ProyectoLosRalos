import { describe, test, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { AuthProvider, useAuth } from './AuthContext'
import type { ReactNode } from 'react'
import { api } from '@/lib/api'

vi.mock('@/lib/api', () => ({
  api: { post: vi.fn().mockResolvedValue({ data: undefined }) },
}))

const wrapper = ({ children }: { children: ReactNode }) => (
  <AuthProvider>{children}</AuthProvider>
)

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  test('sin token en localStorage, arranca sin usuario autenticado', () => {
    const { result } = renderHook(() => useAuth(), { wrapper })

    expect(result.current.token).toBeNull()
    expect(result.current.usuario).toBeNull()
  })

  test('login guarda token y usuario en el estado y en localStorage', () => {
    const { result } = renderHook(() => useAuth(), { wrapper })

    act(() => {
      result.current.login('fake-jwt-token', { nombre: 'Ana', rol: 'Admin' })
    })

    expect(result.current.token).toBe('fake-jwt-token')
    expect(result.current.usuario).toEqual({ nombre: 'Ana', rol: 'Admin' })
    expect(localStorage.getItem('auth_token')).toBe('fake-jwt-token')
  })

  test('logout limpia token, usuario y localStorage', () => {
    const { result } = renderHook(() => useAuth(), { wrapper })

    act(() => {
      result.current.login('fake-jwt-token', { nombre: 'Ana', rol: 'Admin' })
    })
    act(() => {
      result.current.logout()
    })

    expect(result.current.token).toBeNull()
    expect(result.current.usuario).toBeNull()
    expect(localStorage.getItem('auth_token')).toBeNull()
  })

  test('restaura token y usuario desde localStorage al montar', () => {
    localStorage.setItem('auth_token', 'existing-token')
    localStorage.setItem('auth_usuario', JSON.stringify({ nombre: 'Beto', rol: 'Administrativo' }))

    const { result } = renderHook(() => useAuth(), { wrapper })

    expect(result.current.token).toBe('existing-token')
    expect(result.current.usuario).toEqual({ nombre: 'Beto', rol: 'Administrativo' })
  })

  test('usuario corrupto en localStorage no rompe el montaje, arranca sin usuario', () => {
    localStorage.setItem('auth_token', 'existing-token')
    localStorage.setItem('auth_usuario', '{esto no es json valido')

    const { result } = renderHook(() => useAuth(), { wrapper })

    expect(result.current.usuario).toBeNull()
  })

  test('logout avisa al servidor con el token que se esta cerrando y notifica onSesionCerrada', () => {
    vi.mocked(api.post).mockResolvedValue({ data: undefined })
    const onSesionCerrada = vi.fn()
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider onSesionCerrada={onSesionCerrada}>{children}</AuthProvider>,
    })
    act(() => {
      result.current.login('fake-jwt-token', { nombre: 'Ana', rol: 'Admin' })
    })

    act(() => {
      result.current.logout()
    })

    expect(api.post).toHaveBeenCalledWith('/auth/logout', null, {
      headers: { Authorization: 'Bearer fake-jwt-token' },
    })
    expect(onSesionCerrada).toHaveBeenCalledOnce()
  })

  test('si el servidor falla al cerrar sesion, la sesion local se cierra igual', async () => {
    vi.mocked(api.post).mockRejectedValue(new Error('sin red'))
    const { result } = renderHook(() => useAuth(), { wrapper })
    act(() => {
      result.current.login('fake-jwt-token', { nombre: 'Ana', rol: 'Admin' })
    })

    await act(async () => {
      result.current.logout()
    })

    expect(result.current.token).toBeNull()
    expect(localStorage.getItem('auth_token')).toBeNull()
  })
})
