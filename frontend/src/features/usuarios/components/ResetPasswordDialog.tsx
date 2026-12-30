import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { extraerMensajeError } from '@/lib/extraerMensajeError'
import { resetearPassword } from '../api/resetearPassword'
import { PasswordTemporal } from './PasswordTemporal'
import type { Usuario } from '../api/buscarUsuarios'

type ResetPasswordDialogProps = {
  usuario: Usuario | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ResetPasswordDialog({ usuario, open, onOpenChange }: ResetPasswordDialogProps) {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (id: string) => resetearPassword(api, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['usuarios'] }),
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo resetear la password'))
    },
  })

  if (!usuario) return null

  const cerrar = () => {
    // Sin esto, la password de una persona apareceria al abrir el dialog de otra.
    mutation.reset()
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={cerrar}>
      <DialogContent aria-describedby={undefined} onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Resetear contraseña</DialogTitle>
          <p className="text-xs text-muted-foreground">
            {usuario.nombre} - {usuario.email}
          </p>
        </DialogHeader>
        {mutation.data ? (
          <PasswordTemporal nombre={usuario.nombre} password={mutation.data} />
        ) : (
          <p className="rounded-lg border bg-muted p-3 text-sm leading-relaxed">
            Se va a generar una <strong className="font-semibold">contraseña temporal</strong> para {usuario.nombre}.
            La actual deja de servir y va a tener que elegir una nueva al entrar.
          </p>
        )}
        <DialogFooter>
          {mutation.data ? (
            <Button onClick={cerrar}>Listo</Button>
          ) : (
            <Button onClick={() => mutation.mutate(usuario.id)} disabled={mutation.isPending}>
              Resetear password
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
