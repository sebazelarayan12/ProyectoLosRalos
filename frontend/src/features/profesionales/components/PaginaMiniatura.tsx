import type { Dispatch } from 'react'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { AccionSegmentacion, EstadoPagina } from '../lib/segmentacion'

type PaginaMiniaturaProps = {
  pagina: number
  miniatura: string
  estado: EstadoPagina
  disabled: boolean
  dispatch: Dispatch<AccionSegmentacion>
}

export function PaginaMiniatura({ pagina, miniatura, estado, disabled, dispatch }: PaginaMiniaturaProps) {
  const asignada = estado === 'asignada'

  return (
    <div
      className={cn(
        'flex flex-col items-center gap-1 rounded-lg border p-2',
        asignada && 'border-primary bg-primary/5',
      )}
    >
      <div className="relative w-full">
        <img
          src={miniatura}
          alt={`Pagina ${pagina}`}
          className={cn('h-20 w-full object-contain', asignada && 'opacity-60')}
        />
        {asignada && (
          <span className="absolute top-0 right-0 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="size-3.5" />
          </span>
        )}
      </div>
      {asignada ? (
        <span className="text-xs font-medium text-primary">Pag. {pagina} (asignada)</span>
      ) : estado === 'descartada' ? (
        <>
          <span className="text-xs text-muted-foreground">Pag. {pagina} (descartada)</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            aria-label={`Recuperar pagina ${pagina}`}
            onClick={() => dispatch({ tipo: 'recuperar', pagina })}
          >
            Recuperar
          </Button>
        </>
      ) : (
        <>
          <label className="flex items-center gap-1 text-xs">
            <input
              type="checkbox"
              aria-label={`Pagina ${pagina}`}
              checked={estado === 'seleccionada'}
              disabled={disabled}
              onChange={() => dispatch({ tipo: 'alternarSeleccion', pagina })}
            />
            Pag. {pagina}
          </label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            aria-label={`Descartar pagina ${pagina}`}
            onClick={() => dispatch({ tipo: 'descartar', pagina })}
          >
            Descartar
          </Button>
        </>
      )}
    </div>
  )
}
