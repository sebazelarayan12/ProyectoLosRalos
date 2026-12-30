import { createApiClient } from './client'
import {
  AUTH_TOKEN_KEY,
  AUTH_USUARIO_KEY,
  RUTA_CAMBIAR_PASSWORD,
  marcarPasswordTemporal,
} from '@/lib/authStorage'

export const api = createApiClient({
  getToken: () => localStorage.getItem(AUTH_TOKEN_KEY),
  onUnauthorized: () => {
    localStorage.removeItem(AUTH_TOKEN_KEY)
    localStorage.removeItem(AUTH_USUARIO_KEY)
    if (window.location.pathname !== '/login') {
      window.location.href = '/login'
    }
  },
  onPasswordTemporal: () => {
    marcarPasswordTemporal()
    if (window.location.pathname !== RUTA_CAMBIAR_PASSWORD) {
      window.location.href = RUTA_CAMBIAR_PASSWORD
    }
  },
})
