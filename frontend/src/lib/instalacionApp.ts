type EventoInstalacion = Event & { prompt: () => Promise<unknown> }

// El navegador avisa una sola vez y muy temprano, antes de que carguen las paginas diferidas:
// por eso main.tsx importa este modulo y el aviso se guarda aca.
let eventoPendiente: EventoInstalacion | null = null
let recienInstalada = false
const suscriptores = new Set<() => void>()

function guardarEvento(evento: EventoInstalacion | null) {
  eventoPendiente = evento
  suscriptores.forEach((avisar) => avisar())
}

window.addEventListener('beforeinstallprompt', (evento) => {
  evento.preventDefault()
  recienInstalada = false
  guardarEvento(evento as EventoInstalacion)
})
window.addEventListener('appinstalled', () => {
  recienInstalada = true
  guardarEvento(null)
})

export function suscribirInstalacion(avisar: () => void) {
  suscriptores.add(avisar)
  return () => {
    suscriptores.delete(avisar)
  }
}

export type ModoInstalacion = 'directa' | 'pasos-ios' | 'pasos-android'

/**
 * Como se puede instalar en este dispositivo, o null si no corresponde ofrecerlo.
 * Apple no deja instalar desde un boton, y en Android el aviso no siempre llega (Firefox, o si la
 * persona ya lo rechazo): en esos casos se muestran los pasos.
 */
export function obtenerModoInstalacion(): ModoInstalacion | null {
  if (recienInstalada || window.matchMedia('(display-mode: standalone)').matches) return null
  if (eventoPendiente) return 'directa'

  const { userAgent, maxTouchPoints } = navigator
  // El iPad se presenta como Mac.
  if (/iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes('Macintosh') && maxTouchPoints > 1)) {
    return 'pasos-ios'
  }
  return userAgent.includes('Android') ? 'pasos-android' : null
}

/** Abre el cartel de instalacion del sistema. El navegador permite usar cada aviso una sola vez. */
export async function instalarApp() {
  const evento = eventoPendiente
  guardarEvento(null)
  await evento?.prompt()
}
