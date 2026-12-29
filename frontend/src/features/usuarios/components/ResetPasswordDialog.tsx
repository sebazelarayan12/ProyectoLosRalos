import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { CampoTexto } from '@/components/CampoTexto'
import { api } from '@/lib/api'
import { extraerMensajeError } from '@/lib/extraerMensajeError'
import { resetearPassword } from '../api/resetearPassword'
import type { Usuario } from '../api/buscarUsuarios'

const resetPasswordSchema = z.object({
  nuevaPassword: z
    .string()
    .regex(/^(?=.*\d).{8,}$/, 'Minimo 8 caracteres y al menos 1 numero'),
})

type ResetPasswordValues = z.infer<typeof resetPasswordSchema>

type ResetPasswordDialogProps = {
  usuario: Usuario | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ResetPasswordDialog({ usuario, open, onOpenChange }: ResetPasswordDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { nuevaPassword: '' },
  })

  const mutation = useMutation({
    mutationFn: (values: ResetPasswordValues) =>
      resetearPassword(api, usuario!.id, values.nuevaPassword),
    onSuccess: () => {
      reset()
      onOpenChange(false)
      toast.success('Password reseteada correctamente')
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo resetear la password'))
    },
  })

  if (!usuario) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Resetear contraseña</DialogTitle>
          <p className="text-xs text-muted-foreground">
            {usuario.nombre} - {usuario.email}
          </p>
        </DialogHeader>
        <form onSubmit={handleSubmit((values) => mutation.mutate(values))} noValidate>
          <FieldGroup>
            <p className="rounded-lg border bg-muted p-3 text-sm leading-relaxed">
              Se va a asignar una <strong className="font-semibold">nueva contraseña temporal</strong> a{' '}
              {usuario.nombre}. Debera cambiarla en su proximo inicio de sesion.
            </p>
            <CampoTexto
              id="nuevaPassword"
              label="Nueva password temporal"
              type="text"
              error={errors.nuevaPassword?.message}
              {...register('nuevaPassword')}
            />
          </FieldGroup>

          <DialogFooter className="mt-4">
            <Button type="submit" disabled={mutation.isPending}>
              Resetear password
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
