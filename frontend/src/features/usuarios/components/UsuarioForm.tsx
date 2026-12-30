import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { FieldGroup } from '@/components/ui/field'
import { CampoTexto } from '@/components/CampoTexto'
import { SelectField } from '@/components/SelectField'
import { useUnsavedChangesWarning } from '@/hooks/useUnsavedChangesWarning'
import { ROLES } from '@/features/auth/lib/roles'
import { OPCIONES_ROL } from '../lib/opcionesRol'
import type { CrearUsuarioPayload } from '../api/crearUsuario'

const usuarioSchema = z.object({
  nombre: z.string().min(1, 'Nombre requerido'),
  email: z.email('Email invalido'),
  password: z.string().regex(/^(?=.*\d).{8,}$/, 'Minimo 8 caracteres y al menos 1 numero'),
  rol: z.enum(ROLES, { message: 'Rol requerido' }),
})

export type UsuarioFormValues = z.infer<typeof usuarioSchema>

const valoresPorDefecto: UsuarioFormValues = {
  nombre: '',
  email: '',
  password: '',
  rol: '' as never,
}

type UsuarioFormProps = {
  onSubmit: (payload: CrearUsuarioPayload) => void | Promise<void>
}

export function UsuarioForm({ onSubmit }: UsuarioFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<UsuarioFormValues>({
    resolver: zodResolver(usuarioSchema),
    defaultValues: valoresPorDefecto,
  })

  useUnsavedChangesWarning(isDirty)

  const valores = watch()

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <FieldGroup className="rounded-xl border bg-card p-4">
        <CampoTexto id="nombre" label="Nombre" error={errors.nombre?.message} {...register('nombre')} />
        <CampoTexto id="email" label="Email" type="email" error={errors.email?.message} {...register('email')} />
        <CampoTexto
          id="password"
          label="Password temporal" autoComplete="off"
          error={errors.password?.message}
          {...register('password')}
        />
        <SelectField
          id="rol"
          label="Rol"
          placeholder="Elegir rol"
          value={valores.rol}
          onValueChange={(v) => setValue('rol', v as UsuarioFormValues['rol'], { shouldValidate: true, shouldDirty: true })}
          options={OPCIONES_ROL}
          error={errors.rol?.message}
        />
      </FieldGroup>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Creando...' : 'Crear usuario'}
      </Button>
    </form>
  )
}
