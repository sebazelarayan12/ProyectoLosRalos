export const AUTH_TOKEN_KEY = 'auth_token'
export const AUTH_USUARIO_KEY = 'auth_usuario'

export const RUTA_CAMBIAR_PASSWORD = '/cambiar-password'

/** La API aviso que la password es temporal (ej: un admin la reseteo con la sesion abierta). */
export function marcarPasswordTemporal() {
  const guardado = localStorage.getItem(AUTH_USUARIO_KEY)
  if (!guardado) return
  localStorage.setItem(AUTH_USUARIO_KEY, JSON.stringify({ ...JSON.parse(guardado), debeCambiarPassword: true }))
}
