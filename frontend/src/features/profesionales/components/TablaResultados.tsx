import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import { EncabezadoTabla } from '@/components/EncabezadoTabla'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import type { ProfesionalResumen } from '../api/buscarProfesionales'
import { TipoLegajoBadge } from './TipoLegajoBadge'

const COLUMNAS = ['Apellido y Nombre', 'DNI', 'CUIL', 'Cargo', 'N. Expediente', 'Tipo']

type TablaResultadosProps = {
  profesionales: ProfesionalResumen[]
  onVerLegajo: (id: string) => void
}

function TipoBadge({ tipo }: { tipo: ProfesionalResumen['tipo'] }) {
  return tipo ? <TipoLegajoBadge tipo={tipo} /> : <span className="text-sm text-muted-foreground">-</span>
}

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline gap-2.5">
      <span className="w-[86px] shrink-0 text-xs text-muted-foreground">{etiqueta}</span>
      <span className="tabular-nums">{children}</span>
    </div>
  )
}

export function TablaResultados({ profesionales, onVerLegajo }: TablaResultadosProps) {
  const esDesktop = useMediaQuery('(min-width: 768px)')

  if (!esDesktop) {
    return (
      <div className="flex flex-col divide-y overflow-hidden rounded-xl border">
        {profesionales.map((profesional) => (
          <div key={profesional.id} className="flex flex-col gap-3 p-3.5">
            <div className="flex items-start justify-between gap-2.5">
              <span className="font-heading font-semibold">
                {profesional.apellido}, {profesional.nombre}
              </span>
              <TipoBadge tipo={profesional.tipo} />
            </div>
            <div className="flex flex-col gap-1.5 text-sm">
              <Dato etiqueta="DNI">{profesional.dni}</Dato>
              <Dato etiqueta="CUIL">{profesional.cuil ?? '-'}</Dato>
              <Dato etiqueta="Cargo">{profesional.cargo}</Dato>
              <Dato etiqueta="Expediente">{profesional.nroExpediente || '-'}</Dato>
            </div>
            <Button variant="outline-info" size="sm" className="w-full" onClick={() => onVerLegajo(profesional.id)}>
              Ver legajo
            </Button>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border">
      <Table>
        <EncabezadoTabla columnas={COLUMNAS} />
        <TableBody>
          {profesionales.map((profesional) => (
            <TableRow key={profesional.id}>
              <TableCell className="font-medium">
                {profesional.apellido}, {profesional.nombre}
              </TableCell>
              <TableCell className="tabular-nums text-muted-foreground">{profesional.dni}</TableCell>
              <TableCell className="tabular-nums text-muted-foreground">{profesional.cuil ?? '-'}</TableCell>
              <TableCell className="text-muted-foreground">{profesional.cargo}</TableCell>
              <TableCell className="tabular-nums">
                {profesional.nroExpediente || '-'}
              </TableCell>
              <TableCell>
                <TipoBadge tipo={profesional.tipo} />
              </TableCell>
              <TableCell className="text-right">
                <Button variant="outline-info" size="sm" onClick={() => onVerLegajo(profesional.id)}>
                  Ver legajo
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
