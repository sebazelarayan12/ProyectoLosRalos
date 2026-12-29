import { Badge } from '@/components/ui/badge'
import type { TipoLegajo } from '../api/buscarProfesionales'
import { etiquetaDe, OPCIONES_TIPO_LEGAJO } from '../lib/opciones'

const COLORES: Record<TipoLegajo, string> = {
  Asistencial: 'bg-success',
  NoAsistencial: 'bg-primary',
  CP: 'bg-warning',
}

export function TipoLegajoBadge({ tipo }: { tipo: TipoLegajo }) {
  return (
    <Badge variant="secondary" className="gap-1.5 font-normal">
      <span className={`size-1.5 rounded-full ${COLORES[tipo]}`} />
      {etiquetaDe(OPCIONES_TIPO_LEGAJO, tipo)}
    </Badge>
  )
}
