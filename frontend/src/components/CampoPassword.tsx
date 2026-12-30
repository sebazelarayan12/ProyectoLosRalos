import { forwardRef, useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

type CampoPasswordProps = Omit<ComponentProps<'input'>, 'id' | 'ref' | 'className' | 'type'> & {
  id: string
  label: string
  /** Nombre del campo para el boton de mostrar, distinto en cada uno si hay varios en la pantalla. */
  nombreClave?: string
  error?: string
}

/** Como CampoTexto, con un boton para ver lo que se escribio. */
export const CampoPassword = forwardRef<HTMLInputElement, CampoPasswordProps>(
  ({ id, label, nombreClave = 'ingresada', error, ...inputProps }, ref) => {
    const [visible, setVisible] = useState(false)

    return (
      <Field data-invalid={!!error}>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <div className="relative flex items-center">
          <Input
            ref={ref}
            id={id}
            type={visible ? 'text' : 'password'}
            className="pr-10"
            aria-invalid={!!error}
            {...inputProps}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-1 text-muted-foreground hover:text-foreground"
            onClick={() => setVisible((v) => !v)}
            aria-label={`${visible ? 'Ocultar' : 'Mostrar'} clave ${nombreClave}`}
          >
            {visible ? <EyeOff /> : <Eye />}
          </Button>
        </div>
        {error ? <FieldError>{error}</FieldError> : null}
      </Field>
    )
  },
)
CampoPassword.displayName = 'CampoPassword'
