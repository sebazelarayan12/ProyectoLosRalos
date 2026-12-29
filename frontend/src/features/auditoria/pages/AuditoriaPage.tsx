import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { History } from 'lucide-react'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { EstadoVacio } from '@/components/EstadoVacio'
import { ListadoPaginado } from '@/components/ListadoPaginado'
import { useCursorPagination } from '@/hooks/useCursorPagination'
import { useAuditoria } from '../hooks/useAuditoria'
import { TablaAuditoria } from '../components/TablaAuditoria'

export function AuditoriaPage() {
  const navigate = useNavigate()
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const paginacion = useCursorPagination()

  const consulta = useAuditoria({
    desde: desde || undefined,
    hasta: hasta || undefined,
    cursor: paginacion.cursor,
    porPagina: 50,
  })

  const handleDesdeChange = (value: string) => {
    setDesde(value)
    paginacion.reiniciar()
  }

  const handleHastaChange = (value: string) => {
    setHasta(value)
    paginacion.reiniciar()
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <div>
        <h1 className="font-heading text-xl font-semibold sm:text-2xl">Auditoria</h1>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Registro de acciones sobre legajos y usuarios del sistema
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Field className="max-w-[200px]">
          <FieldLabel htmlFor="desde">Desde</FieldLabel>
          <Input id="desde" type="date" value={desde} onChange={(e) => handleDesdeChange(e.target.value)} />
        </Field>
        <Field className="max-w-[200px]">
          <FieldLabel htmlFor="hasta">Hasta</FieldLabel>
          <Input id="hasta" type="date" value={hasta} onChange={(e) => handleHastaChange(e.target.value)} />
        </Field>
      </div>

      <ListadoPaginado
        consulta={consulta}
        paginacion={paginacion}
        mensajeError="No se pudo cargar la auditoria"
        vacio={<EstadoVacio icono={History} titulo="No hay eventos registrados en este rango" />}
      >
        {(items) => (
          <TablaAuditoria eventos={items} onVerProfesional={(id) => navigate(`/profesionales/${id}`)} />
        )}
      </ListadoPaginado>
    </div>
  )
}
