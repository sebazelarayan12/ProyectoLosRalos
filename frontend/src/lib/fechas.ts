const formatoFecha = new Intl.DateTimeFormat('es-AR')
const formatoFechaHora = new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short' })

/** Dia local de un instante ISO (ej: 1/5/2026). */
export function formatearFecha(instante: string): string {
  return formatoFecha.format(new Date(instante))
}

/** Dia y hora local de un instante ISO. */
export function formatearFechaHora(instante: string): string {
  return formatoFechaHora.format(new Date(instante))
}

/**
 * Fecha sin hora (yyyy-mm-dd) en formato dd/mm/yyyy. No pasa por Date: lo interpretaria como
 * medianoche UTC y en Argentina se mostraria el dia anterior.
 */
export function formatearFechaSinHora(fecha: string): string {
  return fecha.split('-').reverse().join('/')
}
