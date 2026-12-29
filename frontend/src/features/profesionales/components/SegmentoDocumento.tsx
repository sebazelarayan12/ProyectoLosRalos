import type { Dispatch } from 'react'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import type { TipoDocumento } from '../api/listarTiposDocumento'
import type { AccionSegmentacion, Segmento } from '../lib/segmentacion'
import { ComboboxTipoDocumento } from './ComboboxTipoDocumento'

type SegmentoDocumentoProps = {
  segmento: Segmento
  tipos: TipoDocumento[]
  disabled: boolean
  dispatch: Dispatch<AccionSegmentacion>
}

export function SegmentoDocumento({ segmento, tipos, disabled, dispatch }: SegmentoDocumentoProps) {
  const { paginaInicio, paginaFin, tipoDocumentoNombre } = segmento
  const id = `tipo-segmento-${paginaInicio}`

  return (
    <Field>
      <FieldLabel htmlFor={id}>
        Paginas {paginaInicio}-{paginaFin}
      </FieldLabel>
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <ComboboxTipoDocumento
            id={id}
            value={tipoDocumentoNombre}
            onChange={(nombre) => dispatch({ tipo: 'cambiarTipo', paginaInicio, tipoDocumentoNombre: nombre })}
            tipos={tipos}
            disabled={disabled}
          />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled}
          aria-label={`Quitar segmento paginas ${paginaInicio}-${paginaFin}`}
          onClick={() => dispatch({ tipo: 'quitarSegmento', paginaInicio })}
        >
          Quitar segmento
        </Button>
      </div>
    </Field>
  )
}
