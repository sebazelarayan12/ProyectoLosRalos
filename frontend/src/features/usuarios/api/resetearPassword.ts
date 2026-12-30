import type { AxiosInstance } from 'axios'

/** Devuelve la password temporal generada, que no se puede volver a consultar. */
export function resetearPassword(client: AxiosInstance, id: string): Promise<string> {
  return client
    .post<{ passwordTemporal: string }>(`/usuarios/${id}/reset-password`)
    .then((res) => res.data.passwordTemporal)
}
