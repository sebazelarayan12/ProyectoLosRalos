import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { obtenerProfesional } from '../api/obtenerProfesional'

export function useProfesionalDetalle(id: string) {
  return useQuery({
    queryKey: ['profesional', id],
    queryFn: () => obtenerProfesional(api, id),
    staleTime: 1000 * 60 * 2,
    // Cada GET registra VerLegajo en la auditoria: volver a la pestania no es ver el legajo de nuevo.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
