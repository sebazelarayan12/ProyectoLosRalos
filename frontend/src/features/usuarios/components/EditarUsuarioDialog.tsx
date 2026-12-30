import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { CampoTexto } from '@/components/CampoTexto'
import { SelectField } from '@/components/SelectField'
import { api } from '@/lib/api'
import { extraerMensajeError } from '@/lib/extraerMensajeError'
import { editarUsuario } from '../api/editarUsuario'
import { ROLES } from '@/features/auth/lib/roles'
import { OPCIONES_ROL } from '../lib/opcionesRol'
import type { Usuario } from '../api/buscarUsuarios'

const editarUsuarioSchema = z.object({
  nombre: z.string().min(1, 'Nombre requerido'),
  email: z.email('Email invalido'),
  rol: z.enum(ROLES, { message: 'Rol requerido' }),
})

type EditarUsuarioValues = z.infer<typeof editarUsuarioSchema>

type EditarUsuarioDialogProps = {
  usuario: Usuario | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EditarUsuarioDialog({ usuario, open, onOpenChange }: EditarUsuarioDialogProps) {
  const queryClient = useQueryClient()

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<EditarUsuarioValues>({
    resolver: zodResolver(editarUsuarioSchema),
    values: usuario
      ? { nombre: usuario.nombre, email: usuario.email, rol: usuario.rol }
      : undefined,
  })

  const mutation = useMutation({
    mutationFn: (values: EditarUsuarioValues) => editarUsuario(api, usuario!.id, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] })
      reset()
      onOpenChange(false)
      toast.success('Usuario actualizado correctamente')
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo guardar los cambios'))
    },
  })

  if (!usuario) return null

  const valores = watch()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar usuario</DialogTitle>
          <p className="text-xs text-muted-foreground">
            {usuario.nombre} - {usuario.email}
          </p>
        </DialogHeader>
        <form onSubmit={handleSubmit((values) => mutation.mutate(values))} noValidate>
          <FieldGroup>
            <CampoTexto id="nombre" label="Nombre" error={errors.nombre?.message} {...register('nombre')} />
            <CampoTexto id="email" label="Email" type="email" error={errors.email?.message} {...register('email')} />
            <SelectField
              id="rol"
              label="Rol"
              placeholder="Elegir rol"
              value={valores.rol}
              onValueChange={(v) => setValue('rol', v as EditarUsuarioValues['rol'], { shouldValidate: true, shouldDirty: true })}
              options={OPCIONES_ROL}
              error={errors.rol?.message}
            />
          </FieldGroup>

          <DialogFooter className="mt-4">
            <Button type="submit" disabled={mutation.isPending}>
              Guardar cambios
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
