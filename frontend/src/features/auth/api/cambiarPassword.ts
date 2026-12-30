import type { AxiosInstance } from 'axios'

export type CambiarPasswordPayload = {
  passwordActual: string
  passwordNueva: string
}

export function cambiarPassword(client: AxiosInstance, payload: CambiarPasswordPayload): Promise<void> {
  return client.post('/auth/cambiar-password', payload).then(() => undefined)
}
