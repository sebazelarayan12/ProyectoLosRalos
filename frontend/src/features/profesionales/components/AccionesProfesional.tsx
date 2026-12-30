import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { MoreHorizontal, Power, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ConfirmarAccionDialog } from '@/components/ConfirmarAccionDialog'
import { api } from '@/lib/api'
import { extraerMensajeError } from '@/lib/extraerMensajeError'
import { desactivarProfesional } from '../api/desactivarProfesional'
import { reactivarProfesional } from '../api/reactivarProfesional'
import { eliminarProfesionalDefinitivo } from '../api/eliminarProfesionalDefinitivo'

type DialogProps = {
  id: string
  abierto: boolean
  onAbiertoChange: (abierto: boolean) => void
}

/** Acciones poco frecuentes del legajo, detras del boton de tres puntos. */
export function MenuAccionesProfesional({ id, activo }: { id: string; activo?: boolean }) {
  // Los dialogs van fuera del menu: su contenido se desmonta al elegir una opcion.
  const [dialogo, setDialogo] = useState<'estado' | 'eliminar' | null>(null)
  const cerrarDialogo = () => setDialogo(null)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" aria-label="Mas acciones" title="Mas acciones">
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {activo !== undefined ? (
            <DropdownMenuItem onSelect={() => setDialogo('estado')}>
              <Power aria-hidden />
              {activo ? 'Desactivar' : 'Reactivar'}
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem
            className="text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive"
            onSelect={() => setDialogo('eliminar')}
          >
            <Trash2 aria-hidden />
            Eliminar definitivamente
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {activo !== undefined ? (
        <EstadoProfesionalDialog
          id={id}
          activo={activo}
          abierto={dialogo === 'estado'}
          onAbiertoChange={cerrarDialogo}
        />
      ) : null}
      <EliminarProfesionalDialog id={id} abierto={dialogo === 'eliminar'} onAbiertoChange={cerrarDialogo} />
    </>
  )
}

function EstadoProfesionalDialog({ id, activo, abierto, onAbiertoChange }: DialogProps & { activo: boolean }) {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (desactivar: boolean) =>
      desactivar ? desactivarProfesional(api, id) : reactivarProfesional(api, id),
    onSuccess: (_, desactivar) => {
      queryClient.invalidateQueries({ queryKey: ['profesional', id] })
      queryClient.invalidateQueries({ queryKey: ['profesionales'] })
      toast.success(desactivar ? 'Profesional desactivado' : 'Profesional reactivado')
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo completar la accion'))
    },
  })

  return (
    <ConfirmarAccionDialog
      abierto={abierto}
      onAbiertoChange={onAbiertoChange}
      titulo={activo ? 'Desactivar profesional' : 'Reactivar profesional'}
      descripcion={
        activo
          ? 'El legajo queda marcado como inactivo. Se puede reactivar en cualquier momento.'
          : 'El legajo vuelve a aparecer como activo en la busqueda.'
      }
      pendiente={mutation.isPending}
      onConfirmar={(cerrar) => mutation.mutate(activo, { onSuccess: cerrar })}
    />
  )
}

function EliminarProfesionalDialog({ id, abierto, onAbiertoChange }: DialogProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: () => eliminarProfesionalDefinitivo(api, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profesionales'] })
      toast.success('Profesional eliminado')
      navigate('/profesionales')
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo eliminar'))
    },
  })

  return (
    <ConfirmarAccionDialog
      abierto={abierto}
      onAbiertoChange={onAbiertoChange}
      peligrosa
      textoConfirmar="Eliminar"
      titulo="Eliminar profesional"
      descripcion="Esta accion no se puede deshacer. Se borra el legajo completo. Si el profesional tiene documentos cargados, hay que eliminarlos primero."
      pendiente={mutation.isPending}
      onConfirmar={() => mutation.mutate()}
    />
  )
}
