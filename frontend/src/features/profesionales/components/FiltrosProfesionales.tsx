import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { SelectField, type SelectFieldOption } from '@/components/SelectField'
import { useAreasOperativas } from '../hooks/useAreasOperativas'
import { OPCIONES_TIPO_EFECTOR, OPCIONES_TIPO_LEGAJO } from '../lib/opciones'
import type { EstadoProfesionalFiltro, TipoEfector, TipoLegajo } from '../api/buscarProfesionales'

export type Filtros = {
  tipo?: TipoLegajo
  areaOperativaId?: string
  tipoEfector?: TipoEfector
  estado?: EstadoProfesionalFiltro
}

type FiltrosProfesionalesProps = {
  filtros: Filtros
  onFiltrosChange: (filtros: Filtros) => void
}

const OPCIONES_ESTADO = [
  { value: 'Activos', label: 'Activos' },
  { value: 'Inactivos', label: 'Inactivos' },
  { value: 'Todos', label: 'Todos' },
]

/**
 * Valor de la opcion "Todos". No puede ser undefined ni vacio: el Select mantiene lo ultimo
 * elegido cuando su value pasa a undefined, y no acepta opciones con valor vacio.
 */
const SIN_FILTRO = 'sin-filtro'

const conTodos = (label: string, opciones: SelectFieldOption[]) => [{ value: SIN_FILTRO, label }, ...opciones]

function valorFiltro<T extends string>(valor: string): T | undefined {
  return valor === SIN_FILTRO ? undefined : (valor as T)
}

export function FiltrosProfesionales({ filtros, onFiltrosChange }: FiltrosProfesionalesProps) {
  const { data: areasOperativas = [] } = useAreasOperativas()
  const opcionesAreaOperativa = areasOperativas.map((a) => ({ value: a.id, label: a.nombre }))

  // De estado solo cuenta Inactivos: Activos es el valor inicial y Todos no filtra nada.
  const cantidadActivos = [
    filtros.tipo,
    filtros.areaOperativaId,
    filtros.tipoEfector,
    filtros.estado === 'Inactivos',
  ].filter(Boolean).length

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">
          Filtros
          {cantidadActivos > 0 ? (
            <span className="ml-1 flex size-4 items-center justify-center rounded-full bg-primary text-[10.5px] font-semibold text-primary-foreground">
              {cantidadActivos}
            </span>
          ) : null}
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Filtros</SheetTitle>
        </SheetHeader>
        <FieldGroup className="px-4">
          <SelectField
            id="filtro-tipo"
            label="Tipo de legajo"
            placeholder="Todos"
            value={filtros.tipo ?? SIN_FILTRO}
            onValueChange={(tipo) => onFiltrosChange({ ...filtros, tipo: valorFiltro<TipoLegajo>(tipo) })}
            options={conTodos('Todos', OPCIONES_TIPO_LEGAJO)}
          />
          <SelectField
            id="filtro-area-operativa"
            label="Area operativa"
            placeholder="Todas"
            value={filtros.areaOperativaId ?? SIN_FILTRO}
            onValueChange={(area) => onFiltrosChange({ ...filtros, areaOperativaId: valorFiltro(area) })}
            options={conTodos('Todas', opcionesAreaOperativa)}
          />
          <SelectField
            id="filtro-tipo-efector"
            label="Tipo de efector"
            placeholder="Todos"
            value={filtros.tipoEfector ?? SIN_FILTRO}
            onValueChange={(tipoEfector) =>
              onFiltrosChange({ ...filtros, tipoEfector: valorFiltro<TipoEfector>(tipoEfector) })
            }
            options={conTodos('Todos', OPCIONES_TIPO_EFECTOR)}
          />
          <SelectField
            id="filtro-estado"
            label="Estado"
            placeholder="Activos"
            value={filtros.estado ?? 'Activos'}
            onValueChange={(estado) => onFiltrosChange({ ...filtros, estado: estado as EstadoProfesionalFiltro })}
            options={OPCIONES_ESTADO}
          />
          <Button variant="ghost" onClick={() => onFiltrosChange({})}>
            Limpiar filtros
          </Button>
        </FieldGroup>
      </SheetContent>
    </Sheet>
  )
}
