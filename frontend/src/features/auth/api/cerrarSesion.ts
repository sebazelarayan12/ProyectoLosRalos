import type { AxiosInstance } from 'axios'

/**
 * El token viaja explicito: el interceptor lo lee de localStorage recien al despachar el request, y
 * para ese momento la sesion local ya se borro.
 */
export async function cerrarSesion(client: AxiosInstance, token: string): Promise<void> {
  await client.post('/auth/logout', null, { headers: { Authorization: `Bearer ${token}` } })
}
