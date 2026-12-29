import type { ReactNode } from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { EstadoVacio } from '@/components/EstadoVacio'
import { PaginacionResultados } from '@/components/PaginacionResultados'
import type { CursorPagination } from '@/hooks/useCursorPagination'
import type { PaginatedResponse } from '@/lib/apiTypes'

type ListadoPaginadoProps<T> = {
  consulta: UseQueryResult<PaginatedResponse<T>>
  paginacion: CursorPagination
  mensajeError: string
  vacio: ReactNode
  children: (items: T[]) => ReactNode
}

const FILAS_SKELETON = [1, 2, 3, 4, 5]

function SkeletonListado() {
  return (
    <div className="flex flex-col divide-y overflow-hidden rounded-xl border" aria-hidden>
      {FILAS_SKELETON.map((fila) => (
        <div key={fila} className="flex items-center justify-between gap-4 p-3.5">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-7 w-20 rounded-md" />
        </div>
      ))}
    </div>
  )
}

/** Estados de un listado paginado: cargando, error con reintento, vacio y con resultados. */
export function ListadoPaginado<T>({
  consulta,
  paginacion,
  mensajeError,
  vacio,
  children,
}: ListadoPaginadoProps<T>) {
  const { data, isPending, isPlaceholderData, refetch } = consulta

  let contenido: ReactNode
  if (isPending) {
    contenido = <SkeletonListado />
  } else if (!data) {
    contenido = (
      <EstadoVacio icono={TriangleAlert} titulo={mensajeError} descripcion="Revisa tu conexion e intenta de nuevo.">
        <Button variant="outline" size="sm" onClick={() => void refetch()}>
          Reintentar
        </Button>
      </EstadoVacio>
    )
  } else {
    contenido = data.items.length > 0 ? children(data.items) : vacio
  }

  return (
    <>
      {contenido}
      <PaginacionResultados
        canGoPrev={paginacion.hayAnterior}
        // Mientras se ve la pagina anterior, data.cursor es el de esa pagina: avanzar la repetiria.
        canGoNext={!!data?.hasNextPage && !isPlaceholderData}
        onPrev={paginacion.irAAnterior}
        onNext={() => {
          if (data?.cursor) paginacion.irASiguiente(data.cursor)
        }}
      />
    </>
  )
}
