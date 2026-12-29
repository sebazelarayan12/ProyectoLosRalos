import { useMutation, useQueryClient } from '@tanstack/react-query'
import { KeyRound, Pencil, Power } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ConfirmarAccionDialog } from '@/components/ConfirmarAccionDialog'
import { EstadoBadge } from '@/components/EstadoBadge'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import { EncabezadoTabla } from '@/components/EncabezadoTabla'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { api } from '@/lib/api'
import { extraerMensajeError } from '@/lib/extraerMensajeError'
import { formatearFechaHora } from '@/lib/fechas'
import { activarUsuario } from '../api/activarUsuario'
import { desactivarUsuario } from '../api/desactivarUsuario'
import type { Usuario } from '../api/buscarUsuarios'

const COLUMNAS = ['Nombre', 'Email', 'Rol', 'Estado', 'Ultimo acceso']

type TablaUsuariosProps = {
  usuarios: Usuario[]
  onEditar: (usuario: Usuario) => void
  onResetearPassword: (usuario: Usuario) => void
}

function RolBadge({ rol }: { rol: Usuario['rol'] }) {
  return (
    <Badge className={rol === 'Admin' ? 'gap-1.5 bg-accent font-normal text-accent-foreground' : 'gap-1.5 font-normal'} variant={rol === 'Admin' ? 'default' : 'secondary'}>
      <span className={`size-1.5 rounded-full ${rol === 'Admin' ? 'bg-primary' : 'bg-muted-foreground'}`} />
      {rol}
    </Badge>
  )
}

type ActivarDesactivarActionProps = {
  usuario: Usuario
  className?: string
}

function ActivarDesactivarAction({ usuario, className }: ActivarDesactivarActionProps) {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (desactivar: boolean) =>
      desactivar ? desactivarUsuario(api, usuario.id) : activarUsuario(api, usuario.id),
    onSuccess: (_, desactivar) => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] })
      toast.success(desactivar ? 'Usuario desactivado' : 'Usuario activado')
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo completar la accion'))
    },
  })

  return (
    <ConfirmarAccionDialog
      trigger={
        <Button variant="outline" size="sm" className={className}>
          <Power />
          {usuario.activo ? 'Desactivar' : 'Activar'}
        </Button>
      }
      titulo={usuario.activo ? 'Desactivar usuario' : 'Activar usuario'}
      descripcion={
        usuario.activo
          ? `${usuario.nombre} no va a poder iniciar sesion hasta que se reactive.`
          : `${usuario.nombre} va a poder volver a iniciar sesion.`
      }
      pendiente={mutation.isPending}
      onConfirmar={(cerrar) => mutation.mutate(usuario.activo, { onSuccess: cerrar })}
    />
  )
}

export function TablaUsuarios({ usuarios, onEditar, onResetearPassword }: TablaUsuariosProps) {
  const esDesktop = useMediaQuery('(min-width: 768px)')

  if (!esDesktop) {
    return (
      <div className="flex flex-col gap-2.5">
        {usuarios.map((usuario) => (
          <div key={usuario.id} className="flex flex-col gap-3 rounded-xl border bg-card p-3.5">
            <div className="flex flex-col gap-0.5">
              <span className="font-heading font-semibold">{usuario.nombre}</span>
              <span className="text-sm break-all text-muted-foreground">{usuario.email}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <RolBadge rol={usuario.rol} />
              <EstadoBadge activo={usuario.activo} />
            </div>
            <span className="text-xs text-muted-foreground">
              Ultimo acceso: {usuario.ultimoAcceso ? formatearFechaHora(usuario.ultimoAcceso) : 'nunca'}
            </span>
            <div className="flex gap-2 border-t pt-3">
              <Button variant="outline" size="sm" className="flex-1" onClick={() => onEditar(usuario)}>
                <Pencil />
                Editar
              </Button>
              <Button variant="outline" size="sm" className="flex-1" onClick={() => onResetearPassword(usuario)}>
                <KeyRound />
                Resetear password
              </Button>
              <ActivarDesactivarAction usuario={usuario} className="flex-1" />
            </div>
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
          {usuarios.map((usuario) => (
            <TableRow key={usuario.id}>
              <TableCell className="font-medium">{usuario.nombre}</TableCell>
              <TableCell className="text-muted-foreground">{usuario.email}</TableCell>
              <TableCell>
                <RolBadge rol={usuario.rol} />
              </TableCell>
              <TableCell>
                <EstadoBadge activo={usuario.activo} />
              </TableCell>
              <TableCell className="tabular-nums text-muted-foreground">
                {usuario.ultimoAcceso ? formatearFechaHora(usuario.ultimoAcceso) : '-'}
              </TableCell>
              <TableCell>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => onEditar(usuario)}>
                    <Pencil />
                    Editar
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => onResetearPassword(usuario)}>
                    <KeyRound />
                    Resetear password
                  </Button>
                  <ActivarDesactivarAction usuario={usuario} />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
