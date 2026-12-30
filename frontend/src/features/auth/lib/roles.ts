export const ROLES = ['Admin', 'Administrativo', 'Visor'] as const

export type RolUsuario = (typeof ROLES)[number]

/** Roles que pueden crear, editar y eliminar legajos y documentos. El Visor solo consulta. */
export const ROLES_ESCRITURA: RolUsuario[] = ['Admin', 'Administrativo']

export function puedeEscribir(rol: RolUsuario | undefined): boolean {
  return rol !== undefined && ROLES_ESCRITURA.includes(rol)
}

/** Primera pantalla despues de entrar. */
export function rutaInicial(rol: RolUsuario | undefined): string {
  return rol === 'Admin' ? '/dashboard' : '/profesionales'
}
