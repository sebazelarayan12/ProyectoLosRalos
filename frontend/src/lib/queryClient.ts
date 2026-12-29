import { QueryClient } from '@tanstack/react-query'
import { extraerStatusError } from './extraerMensajeError'

const MAX_REINTENTOS = 2

/** Un 4xx no se arregla repitiendo el request: solo se reintentan fallas de red y del servidor. */
export function debeReintentar(fallosPrevios: number, error: unknown): boolean {
  const status = extraerStatusError(error)
  if (status !== undefined && status < 500) return false
  return fallosPrevios < MAX_REINTENTOS
}

export const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: debeReintentar } },
})
