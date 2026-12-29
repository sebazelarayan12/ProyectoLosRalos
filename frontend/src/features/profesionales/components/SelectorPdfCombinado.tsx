import { useRef } from 'react'
import { Loader2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'

type SelectorPdfCombinadoProps = {
  nombreArchivo: string | undefined
  cargando: boolean
  disabled: boolean
  onElegir: (archivo: File) => void
}

export function SelectorPdfCombinado({ nombreArchivo, cargando, disabled, onElegir }: SelectorPdfCombinadoProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <Field>
      <FieldLabel htmlFor="pdf-combinado">PDF combinado</FieldLabel>
      <input
        ref={inputRef}
        id="pdf-combinado"
        type="file"
        accept="application/pdf"
        aria-label="Seleccionar PDF combinado"
        className="hidden"
        disabled={disabled}
        onChange={(e) => {
          const archivo = e.target.files?.[0]
          // Vaciarlo permite volver a elegir el mismo archivo si algo falla.
          e.target.value = ''
          if (archivo) onElegir(archivo)
        }}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" disabled={disabled} onClick={() => inputRef.current?.click()}>
          <Upload />
          Seleccionar PDF combinado
        </Button>
        {nombreArchivo ? (
          <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{nombreArchivo}</span>
        ) : null}
      </div>
      {cargando && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" />
          Procesando PDF y generando miniaturas...
        </p>
      )}
    </Field>
  )
}
