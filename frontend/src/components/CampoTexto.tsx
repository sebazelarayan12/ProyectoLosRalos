import { forwardRef, type ComponentProps } from 'react'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

type CampoTextoProps = Omit<ComponentProps<'input'>, 'id' | 'ref' | 'className'> & {
  id: string
  label: string
  error?: string
  /** Clase del contenedor (ej: para ocupar dos columnas). */
  className?: string
}

/** Label + input + error, para usar con register de react-hook-form. */
export const CampoTexto = forwardRef<HTMLInputElement, CampoTextoProps>(
  ({ id, label, error, className, ...inputProps }, ref) => (
    <Field className={className} data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input ref={ref} id={id} aria-invalid={!!error} {...inputProps} />
      {error ? <FieldError>{error}</FieldError> : null}
    </Field>
  ),
)
CampoTexto.displayName = 'CampoTexto'
