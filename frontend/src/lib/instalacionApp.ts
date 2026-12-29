type EventoInstalacion = Event & { prompt: () => Promise<unknown> }

// El navegador avisa una sola vez y muy temprano, antes de que carguen las paginas diferidas:
// por eso main.tsx importa este modulo y el aviso se guarda aca.
let eventoPendiente: EventoInstalacion | null = null
const suscriptores = new Set<() => void>()

function guardarEvento(evento: EventoInstalacion | null) {
  eventoPendiente = evento
  suscriptores.forEach((avisar) => avisar())
}

window.addEventListener('beforeinstallprompt', (evento) => {
  evento.preventDefault()
  guardarEvento(evento as EventoInstalacion)
})
window.addEventListener('appinstalled', () => guardarEvento(null))

export function suscribirInstalacion(avisar: () => void) {
  suscriptores.add(avisar)
  return () => {
    suscriptores.delete(avisar)
  }
}

export type ModoInstalacion = 'directa' | 'pasos-ios' | 'pasos-android' | 'pasos-pc'

/**
 * Como se puede instalar en este dispositivo, o null si no corresponde ofrecerlo.
 * Apple no deja instalar desde un boton, y en el resto el aviso no siempre llega (si la persona lo
 * rechazo, o si borro el icono pero la app sigue instalada): en esos casos se muestran los pasos.
 * Solo se oculta dentro de la app: desde el navegador no se puede saber si el icono todavia existe.
 */
export function obtenerModoInstalacion(): ModoInstalacion | null {
  if (window.matchMedia('(display-mode: standalone)').matches) return null
  if (eventoPendiente) return 'directa'

  const { userAgent, maxTouchPoints } = navigator
  // El iPad se presenta como Mac.
  if (/iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes('Macintosh') && maxTouchPoints > 1)) {
    return 'pasos-ios'
  }
  if (userAgent.includes('Android')) return 'pasos-android'
  return userAgent.includes('Chrome/') ? 'pasos-pc' : null
}

/** Abre el cartel de instalacion del sistema. El navegador permite usar cada aviso una sola vez. */
export async function instalarApp() {
  const evento = eventoPendiente
  guardarEvento(null)
  await evento?.prompt()
}
