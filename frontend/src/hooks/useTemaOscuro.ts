import { useSyncExternalStore } from 'react'
import { esTemaOscuro, suscribirTema } from '@/lib/tema'

export function useTemaOscuro() {
  return useSyncExternalStore(suscribirTema, esTemaOscuro)
}
