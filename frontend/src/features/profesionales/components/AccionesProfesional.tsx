import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Power, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ConfirmarAccionDialog } from '@/components/ConfirmarAccionDialog'
import { api } from '@/lib/api'
import { extraerMensajeError } from '@/lib/extraerMensajeError'
import { desactivarProfesional } from '../api/desactivarProfesional'
import { reactivarProfesional } from '../api/reactivarProfesional'
import { eliminarProfesionalDefinitivo } from '../api/eliminarProfesionalDefinitivo'

export function DesactivarReactivarProfesionalAction({ id, activo }: { id: string; activo: boolean }) {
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
      trigger={
        <Button variant="outline" size="sm">
          <Power />
          {activo ? 'Desactivar' : 'Reactivar'}
        </Button>
      }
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

export function EliminarProfesionalDefinitivoAction({ id }: { id: string }) {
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
      trigger={
        <Button variant="destructive" size="sm">
          <Trash2 />
          Eliminar definitivamente
        </Button>
      }
      titulo="Eliminar profesional"
      descripcion="Esta accion no se puede deshacer. Se borra el legajo completo. Si el profesional tiene documentos cargados, hay que eliminarlos primero."
      pendiente={mutation.isPending}
      onConfirmar={() => mutation.mutate()}
    />
  )
}
