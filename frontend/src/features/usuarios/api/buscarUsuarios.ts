import type { AxiosInstance } from 'axios'
import type { PaginatedResponse } from '@/lib/apiTypes'

export type RolUsuario = 'Admin' | 'Administrativo'

export type Usuario = {
  id: string
  nombre: string
  email: string
  rol: RolUsuario
  activo: boolean
  ultimoAcceso: string | null
  fechaCreacion: string
}

export type BuscarUsuariosParams = {
  cursor?: string
  porPagina: number
}

export function buscarUsuarios(
  client: AxiosInstance,
  params: BuscarUsuariosParams,
): Promise<PaginatedResponse<Usuario>> {
  return client.get<PaginatedResponse<Usuario>>('/usuarios', { params }).then((res) => res.data)
}
