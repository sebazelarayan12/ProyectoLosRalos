import { useMutation, useQueryClient } from '@tanstack/react-query'
import { FileStack, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { extraerMensajeError, extraerStatusError } from '@/lib/extraerMensajeError'
import { subirLoteDocumentos } from '../api/subirLoteDocumentos'
import { useLegajoCombinado } from '../hooks/useLegajoCombinado'
import { useTiposDocumento } from '../hooks/useTiposDocumento'
import { esSeleccionContigua, estaCompleta, estadoDePagina } from '../lib/segmentacion'
import { PaginaMiniatura } from './PaginaMiniatura'
import { SegmentoDocumento } from './SegmentoDocumento'
import { SelectorPdfCombinado } from './SelectorPdfCombinado'

type SubirLegajoCombinadoModalProps = {
  profesionalId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubido: () => void
}

export function SubirLegajoCombinadoModal({
  profesionalId,
  open,
  onOpenChange,
  onSubido,
}: SubirLegajoCombinadoModalProps) {
  const queryClient = useQueryClient()
  const { data: tipos = [] } = useTiposDocumento()
  const { archivo, cargando, segmentacion, dispatch, cargarArchivo, reiniciar } = useLegajoCombinado()
  const { miniaturas, seleccionadas, segmentos } = segmentacion

  const mutation = useMutation({
    mutationFn: (pdf: File) => subirLoteDocumentos(api, profesionalId, pdf, segmentos),
    onSuccess: () => {
      onOpenChange(false)
      reiniciar()
      // Los tipos escritos a mano pudieron haberse creado con esta subida.
      queryClient.invalidateQueries({ queryKey: ['tipos-documento'] })
      toast.success('Legajo combinado subido correctamente')
    },
    onError: (error) => {
      toast.error(
        extraerMensajeError(
          error,
          extraerStatusError(error) === undefined
            ? 'No hubo respuesta del servidor. Revisa si los documentos ya aparecen en el legajo antes de reintentar'
            : 'No se pudo subir el legajo combinado. Intenta de nuevo',
        ),
      )
    },
    // El lote se guarda entero o no se guarda. Se refresca igual ante un error porque, si se corto
    // la conexion, la API pudo haberlo guardado sin que llegue la respuesta.
    onSettled: onSubido,
  })

  const ocupado = cargando || mutation.isPending

  const armarSegmento = () => {
    if (!esSeleccionContigua(seleccionadas)) {
      toast.error('Las paginas seleccionadas deben ser consecutivas')
      return
    }
    dispatch({ tipo: 'armarSegmento' })
  }

  const handleOpenChange = (siguiente: boolean) => {
    if (ocupado) return
    if (!siguiente) reiniciar()
    onOpenChange(siguiente)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Subir legajo combinado (PDF)</DialogTitle>
        </DialogHeader>

        <div className="flex flex-1 flex-col gap-3.5 overflow-x-hidden overflow-y-auto">
          <SelectorPdfCombinado
            nombreArchivo={archivo?.name}
            cargando={cargando}
            disabled={ocupado}
            onElegir={(pdf) => void cargarArchivo(pdf)}
          />

          {miniaturas.length > 0 && (
            <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {miniaturas.map((miniatura, indice) => {
                  const pagina = indice + 1
                  return (
                    <PaginaMiniatura
                      key={`pagina-${pagina}`}
                      pagina={pagina}
                      miniatura={miniatura}
                      estado={estadoDePagina(segmentacion, pagina)}
                      disabled={mutation.isPending}
                      dispatch={dispatch}
                    />
                  )
                })}
              </div>

              <Button
                type="button"
                variant="secondary"
                disabled={seleccionadas.length === 0 || mutation.isPending}
                onClick={armarSegmento}
              >
                Armar segmento con paginas seleccionadas
              </Button>

              {segmentos.map((segmento) => (
                <SegmentoDocumento
                  key={segmento.paginaInicio}
                  segmento={segmento}
                  tipos={tipos}
                  disabled={mutation.isPending}
                  dispatch={dispatch}
                />
              ))}
            </>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            disabled={!archivo || !estaCompleta(segmentacion) || mutation.isPending}
            onClick={() => archivo && mutation.mutate(archivo)}
          >
            {mutation.isPending ? <Loader2 className="animate-spin" /> : <FileStack />}
            {mutation.isPending ? 'Subiendo...' : 'Guardar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
