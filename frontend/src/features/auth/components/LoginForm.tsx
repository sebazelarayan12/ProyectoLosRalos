import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CampoPassword } from '@/components/CampoPassword'
import { Field, FieldGroup, FieldLabel, FieldError } from '@/components/ui/field'
import { useAuth } from '@/features/auth/context/AuthContext'
import { rutaInicial, type RolUsuario } from '../lib/roles'
import { api } from '@/lib/api'
import { extraerMensajeError, extraerStatusError } from '@/lib/extraerMensajeError'

const loginSchema = z.object({
  email: z.string().min(1, 'Email requerido').pipe(z.email('Email invalido')),
  password: z.string().min(1, 'Contraseña requerida'),
})

type LoginFormValues = z.infer<typeof loginSchema>

type LoginResponse = {
  token: string
  nombre: string
  rol: RolUsuario
  expiraEn: string
  debeCambiarPassword: boolean
}

export function LoginForm() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [errorApi, setErrorApi] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) })

  const onSubmit = async (values: LoginFormValues) => {
    setErrorApi(null)
    try {
      const { data } = await api.post<LoginResponse>('/auth/login', values)
      login(data.token, {
        nombre: data.nombre,
        rol: data.rol,
        debeCambiarPassword: data.debeCambiarPassword,
      })
      navigate(rutaInicial(data.rol))
    } catch (error) {
      setErrorApi(
        extraerStatusError(error) !== undefined
          ? extraerMensajeError(error, 'No se pudo iniciar sesion. Intenta de nuevo.')
          : 'No se pudo conectar con el servidor. Verifica tu conexion e intenta de nuevo.',
      )
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" type="email" autoComplete="username" aria-invalid={!!errors.email} {...register('email')} />
          {errors.email && <FieldError>{errors.email.message}</FieldError>}
        </Field>
        <CampoPassword
          id="password"
          label="Contraseña"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        {errorApi && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{errorApi}</span>
          </div>
        )}
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />}
          {isSubmitting ? 'Ingresando...' : 'Ingresar'}
        </Button>
      </FieldGroup>
    </form>
  )
}
