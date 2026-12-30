import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { api } from '@/lib/api'
import { AUTH_TOKEN_KEY, AUTH_USUARIO_KEY } from '@/lib/authStorage'
import { cerrarSesion } from '../api/cerrarSesion'
import type { RolUsuario } from '../lib/roles'

export type Usuario = {
  nombre: string
  rol: RolUsuario
  /** Entro con una password temporal: PrivateRoute lo lleva a elegir la suya. */
  debeCambiarPassword?: boolean
}

type AuthContextValue = {
  token: string | null
  usuario: Usuario | null
  login: (token: string, usuario: Usuario) => void
  logout: () => void
  passwordCambiada: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

type AuthProviderProps = {
  children: ReactNode
  /** Se llama al cerrar sesion, para limpiar datos del usuario que viven fuera de este contexto. */
  onSesionCerrada?: () => void
}

export function AuthProvider({ children, onSesionCerrada }: AuthProviderProps) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(AUTH_TOKEN_KEY))
  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    const raw = localStorage.getItem(AUTH_USUARIO_KEY)
    if (!raw) return null
    try {
      return JSON.parse(raw) as Usuario
    } catch {
      localStorage.removeItem(AUTH_USUARIO_KEY)
      return null
    }
  })

  const login = useCallback((newToken: string, newUsuario: Usuario) => {
    localStorage.setItem(AUTH_TOKEN_KEY, newToken)
    localStorage.setItem(AUTH_USUARIO_KEY, JSON.stringify(newUsuario))
    setToken(newToken)
    setUsuario(newUsuario)
  }, [])

  const logout = useCallback(() => {
    // Mejor esfuerzo: solo deja el registro en la auditoria, no condiciona el cierre local.
    if (token) cerrarSesion(api, token).catch(() => undefined)
    localStorage.removeItem(AUTH_TOKEN_KEY)
    localStorage.removeItem(AUTH_USUARIO_KEY)
    setToken(null)
    setUsuario(null)
    onSesionCerrada?.()
  }, [token, onSesionCerrada])

  const passwordCambiada = useCallback(() => {
    if (!usuario) return
    const actualizado = { ...usuario, debeCambiarPassword: false }
    localStorage.setItem(AUTH_USUARIO_KEY, JSON.stringify(actualizado))
    setUsuario(actualizado)
  }, [usuario])

  const value = useMemo(
    () => ({ token, usuario, login, logout, passwordCambiada }),
    [token, usuario, login, logout, passwordCambiada],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return ctx
}
