import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

type EstadoVacioProps = {
  icono: LucideIcon
  titulo: string
  descripcion?: string
  children?: ReactNode
}

export function EstadoVacio({ icono: Icono, titulo, descripcion, children }: EstadoVacioProps) {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-xl border px-4 py-11 text-center">
      <div className="mb-2 flex size-13 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icono className="size-6" />
      </div>
      <h2 className="font-heading font-semibold">{titulo}</h2>
      {descripcion ? <p className="max-w-[320px] text-sm text-muted-foreground">{descripcion}</p> : null}
      {children}
    </div>
  )
}
