import { Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EstadoBadge } from '@/components/EstadoBadge'
import type { TipoLegajo } from '../api/buscarProfesionales'
import { DesactivarReactivarProfesionalAction, EliminarProfesionalDefinitivoAction } from './AccionesProfesional'
import { TipoLegajoBadge } from './TipoLegajoBadge'
import { VolverBusquedaButton } from './VolverBusquedaButton'

type PerfilTopbarProps = {
  id: string
  apellido: string
  nombre: string
  nroExpediente: string | null
  puedeEscribir: boolean
  onEditar: () => void
  tipo?: TipoLegajo | null
  activo?: boolean
}

export function PerfilTopbar({
  id,
  apellido,
  nombre,
  nroExpediente,
  puedeEscribir,
  onEditar,
  tipo,
  activo,
}: PerfilTopbarProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
      <div className="flex min-w-0 flex-col gap-2">
        <VolverBusquedaButton />
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-heading text-xl font-semibold sm:text-2xl">
            {apellido}, {nombre}
          </h1>
          {activo !== undefined ? <EstadoBadge activo={activo} /> : null}
        </div>
        {nroExpediente || tipo ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {nroExpediente ? (
              <span className="font-medium tabular-nums text-foreground">{nroExpediente}</span>
            ) : null}
            {nroExpediente && tipo ? <span className="size-[3px] rounded-full bg-border" /> : null}
            {tipo ? <TipoLegajoBadge tipo={tipo} /> : null}
          </div>
        ) : null}
      </div>
      {puedeEscribir ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={onEditar}>
            <Pencil />
            Editar
          </Button>
          {activo !== undefined ? (
            <DesactivarReactivarProfesionalAction id={id} activo={activo} />
          ) : null}
          <EliminarProfesionalDefinitivoAction id={id} />
        </div>
      ) : null}
    </div>
  )
}
