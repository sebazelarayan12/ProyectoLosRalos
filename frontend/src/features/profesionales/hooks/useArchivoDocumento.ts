import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { obtenerArchivoDocumento } from '../api/obtenerArchivoDocumento'

export function useArchivoDocumento(id: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['documento-archivo', id],
    queryFn: () => obtenerArchivoDocumento(api, id!),
    enabled: enabled && !!id,
    // El archivo de un documento no cambia, y cada descarga registra VerDocumento en la auditoria.
    staleTime: Infinity,
    // El blob puede pesar varios MB y es un dato sensible: no queda en memoria tras cerrar el visor.
    gcTime: 0,
  })
}
