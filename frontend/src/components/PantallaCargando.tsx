import { Skeleton } from '@/components/ui/skeleton'

/** Fallback mientras se descarga el codigo de una pantalla. */
export function PantallaCargando() {
  return (
    <div className="flex flex-col gap-4 p-4" role="status" aria-label="Cargando pantalla">
      <Skeleton className="h-8 w-1/3" />
      <Skeleton className="h-64 w-full" />
    </div>
  )
}
