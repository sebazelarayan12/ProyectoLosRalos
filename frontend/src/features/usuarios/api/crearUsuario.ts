import type { AxiosInstance } from 'axios'
import type { RolUsuario } from '@/features/auth/lib/roles'
import type { Usuario } from './buscarUsuarios'

export type CrearUsuarioPayload = {
  nombre: string
  email: string
  rol: RolUsuario
}

/** La password temporal viene solo en esta respuesta: despues no se puede volver a consultar. */
export type UsuarioCreado = Usuario & { passwordTemporal: string }

export function crearUsuario(client: AxiosInstance, payload: CrearUsuarioPayload): Promise<UsuarioCreado> {
  return client.post<UsuarioCreado>('/usuarios', payload).then((res) => res.data)
}
