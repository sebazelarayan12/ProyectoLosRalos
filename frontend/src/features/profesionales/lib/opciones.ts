import type { SelectFieldOption } from '@/components/SelectField'

export const OPCIONES_TIPO_LEGAJO: SelectFieldOption[] = [
  { value: 'Asistencial', label: 'Asistencial' },
  { value: 'NoAsistencial', label: 'No asistencial' },
  { value: 'CP', label: 'Cobertura de servicio (CP)' },
]

export const OPCIONES_TIPO_EFECTOR: SelectFieldOption[] = [
  { value: 'Hospital', label: 'Hospital' },
  { value: 'CAPS', label: 'CAPS' },
]

export const OPCIONES_PLANTA: SelectFieldOption[] = [
  { value: 'Transitorio', label: 'Transitorio' },
  { value: 'PermanenteInterino', label: 'Permanente interino' },
  { value: 'PermanenteEfectivo', label: 'Permanente efectivo' },
]

/** Texto para mostrar de un valor de enum de la API. */
export function etiquetaDe(opciones: SelectFieldOption[], valor: string): string {
  return opciones.find((opcion) => opcion.value === valor)?.label ?? valor
}
