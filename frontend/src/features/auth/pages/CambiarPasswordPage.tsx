import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { FieldError, FieldGroup } from '@/components/ui/field'
import { CampoPassword } from '@/components/CampoPassword'
import { api } from '@/lib/api'
import { extraerMensajeError } from '@/lib/extraerMensajeError'
import { cambiarPassword } from '../api/cambiarPassword'
import { RequisitosPassword } from '../components/RequisitosPassword'
import { useAuth } from '../context/AuthContext'
import { cumpleRequisitos } from '../lib/requisitosPassword'
import { rutaInicial } from '../lib/roles'

const cambiarPasswordSchema = z
  .object({
    passwordActual: z.string().min(1, 'Completa este campo'),
    passwordNueva: z
      .string()
      .max(72, 'Maximo 72 caracteres')
      .refine(cumpleRequisitos, 'Falta cumplir algun requisito'),
    repetida: z.string(),
  })
  .refine((v) => v.passwordNueva !== v.passwordActual, {
    path: ['passwordNueva'],
    message: 'Tiene que ser distinta de la actual',
    when: ({ value }) => Boolean((value as { passwordNueva?: string }).passwordNueva),
  })
  .refine((v) => v.passwordNueva === v.repetida, {
    path: ['repetida'],
    message: 'Las contraseñas no coinciden',
    when: () => true,
  })

type CambiarPasswordValues = z.infer<typeof cambiarPasswordSchema>

export function CambiarPasswordPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { usuario, passwordCambiada } = useAuth()
  const esTemporal = usuario?.debeCambiarPassword === true

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CambiarPasswordValues>({
    resolver: zodResolver(cambiarPasswordSchema),
    defaultValues: { passwordActual: '', passwordNueva: '', repetida: '' },
  })

  const mutation = useMutation({
    mutationFn: ({ passwordActual, passwordNueva }: CambiarPasswordValues) =>
      cambiarPassword(api, { passwordActual, passwordNueva }),
    onSuccess: () => {
      passwordCambiada()
      // Lo que se pidio con la password temporal quedo rechazado.
      queryClient.invalidateQueries()
      toast.success('Contraseña cambiada correctamente')
      navigate(rutaInicial(usuario?.rol), { replace: true })
    },
  })

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4 p-4">
      <div className="flex flex-col gap-1.5">
        <h1 className="font-heading text-xl font-semibold sm:text-2xl">
          {esTemporal ? 'Elegi tu contraseña' : 'Cambiar mi contraseña'}
        </h1>
        {esTemporal ? (
          <p className="text-sm text-muted-foreground">
            Entraste con una contraseña temporal. Para continuar, elegi una que solo conozcas vos.
          </p>
        ) : null}
      </div>
      <form onSubmit={handleSubmit((values) => mutation.mutate(values))} noValidate className="flex flex-col gap-4">
        <FieldGroup className="rounded-xl border bg-card p-4">
          <CampoPassword
            id="passwordActual"
            label={esTemporal ? 'Contraseña temporal' : 'Contraseña actual'}
            nombreClave="actual"
            autoComplete="current-password"
            error={errors.passwordActual?.message}
            {...register('passwordActual')}
          />
          <CampoPassword
            id="passwordNueva"
            label="Contraseña nueva"
            nombreClave="nueva"
            autoComplete="new-password"
            aria-describedby="requisitos-password"
            error={errors.passwordNueva?.message}
            {...register('passwordNueva')}
          />
          <RequisitosPassword id="requisitos-password" password={watch('passwordNueva')} />
          <CampoPassword
            id="repetida"
            label="Repetir contraseña nueva"
            nombreClave="repetida"
            autoComplete="new-password"
            error={errors.repetida?.message}
            {...register('repetida')}
          />
          {mutation.isError ? (
            <FieldError>{extraerMensajeError(mutation.error, 'No se pudo cambiar la contraseña')}</FieldError>
          ) : null}
        </FieldGroup>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Guardando...' : 'Guardar contraseña'}
        </Button>
        {/* Con la temporal no hay a donde volver: PrivateRoute lo trae de nuevo a esta pantalla. */}
        {esTemporal ? null : (
          <Button variant="outline" asChild>
            <Link to="/profesionales">Volver al inicio</Link>
          </Button>
        )}
      </form>
    </div>
  )
}
