import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, Search, SearchX } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Field, FieldLabel } from '@/components/ui/field'
import { useAuth } from '@/features/auth/context/AuthContext'
import { puedeEscribir } from '@/features/auth/lib/roles'
import { useDebounce } from '@/hooks/useDebounce'
import { useProfesionales } from '../hooks/useProfesionales'
import { BotonNuevoProfesional } from '../components/BotonNuevoProfesional'
import { TablaResultados } from '../components/TablaResultados'
import { FiltrosProfesionales, type Filtros } from '../components/FiltrosProfesionales'
import { OrdenarProfesionales } from '../components/OrdenarProfesionales'
import { EstadoVacio } from '@/components/EstadoVacio'
import { ListadoPaginado } from '@/components/ListadoPaginado'
import { useCursorPagination } from '@/hooks/useCursorPagination'
import type { OrdenarPor } from '../api/buscarProfesionales'

export function BusquedaProfesionalesPage() {
  const { usuario } = useAuth()
  const navigate = useNavigate()
  const [busqueda, setBusqueda] = useState('')
  const [filtros, setFiltros] = useState<Filtros>({})
  const [ordenarPor, setOrdenarPor] = useState<OrdenarPor | undefined>(undefined)
  const paginacion = useCursorPagination()
  const debouncedBusqueda = useDebounce(busqueda, 300)

  const consulta = useProfesionales({
    busqueda: debouncedBusqueda.trim() || undefined,
    tipo: filtros.tipo,
    areaOperativaId: filtros.areaOperativaId,
    tipoEfector: filtros.tipoEfector,
    estado: filtros.estado,
    ordenarPor,
    cursor: paginacion.cursor,
    porPagina: 20,
  })

  const handleBusquedaChange = (value: string) => {
    setBusqueda(value)
    paginacion.reiniciar()
  }

  const handleFiltrosChange = (nuevosFiltros: Filtros) => {
    setFiltros(nuevosFiltros)
    paginacion.reiniciar()
  }

  const handleOrdenarPorChange = (nuevoOrden: OrdenarPor) => {
    setOrdenarPor(nuevoOrden)
    paginacion.reiniciar()
  }

  const conEscritura = puedeEscribir(usuario?.rol)

  return (
    // El espacio de abajo evita que el boton flotante tape la paginacion.
    <div className={`flex flex-col gap-4 p-4 ${conEscritura ? 'max-sm:pb-24' : ''}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <Field className="sm:max-w-[420px] sm:flex-1">
          <FieldLabel htmlFor="busqueda">Apellido o expediente</FieldLabel>
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-2.5 size-4 text-muted-foreground" />
            <Input
              id="busqueda"
              value={busqueda}
              onChange={(e) => handleBusquedaChange(e.target.value)}
              placeholder="Buscar por apellido o N. de expediente..."
              className="pl-8"
            />
            {consulta.isFetching ? (
              <Loader2 className="absolute right-2.5 size-4 animate-spin text-muted-foreground" />
            ) : null}
          </div>
        </Field>
        <div className="flex flex-wrap items-end gap-2">
          <FiltrosProfesionales filtros={filtros} onFiltrosChange={handleFiltrosChange} />
          <OrdenarProfesionales ordenarPor={ordenarPor} onOrdenarPorChange={handleOrdenarPorChange} />
          {conEscritura ? <BotonNuevoProfesional /> : null}
        </div>
      </div>

      <ListadoPaginado
        consulta={consulta}
        paginacion={paginacion}
        mensajeError="No se pudieron cargar los profesionales"
        vacio={
          <EstadoVacio
            icono={SearchX}
            titulo="Sin coincidencias"
            descripcion="No se encontraron profesionales con esa busqueda o esos filtros."
          />
        }
      >
        {(items) => (
          <TablaResultados profesionales={items} onVerLegajo={(id) => navigate(`/profesionales/${id}`)} />
        )}
      </ListadoPaginado>
    </div>
  )
}
