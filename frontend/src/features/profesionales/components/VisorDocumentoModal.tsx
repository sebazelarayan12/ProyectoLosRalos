import { useMutation } from '@tanstack/react-query'
import { Download, FileText, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { ConfirmarAccionDialog } from '@/components/ConfirmarAccionDialog'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useObjectUrl } from '@/hooks/useObjectUrl'
import { api } from '@/lib/api'
import { extraerMensajeError } from '@/lib/extraerMensajeError'
import { formatearFecha } from '@/lib/fechas'
import { useArchivoDocumento } from '../hooks/useArchivoDocumento'
import { eliminarDocumento } from '../api/eliminarDocumento'
import type { DocumentoResumen } from '../api/obtenerProfesional'

type VisorDocumentoModalProps = {
  documento: DocumentoResumen | null
  open: boolean
  onOpenChange: (open: boolean) => void
  puedeEscribir?: boolean
  onEliminado?: () => void
}

function VistaPrevia({ documento, url }: { documento: DocumentoResumen; url: string }) {
  const isMobile = useMediaQuery('(max-width: 768px)')

  if (documento.contentType.startsWith('image/')) {
    return (
      <img
        src={url}
        alt={documento.tipoDocumento}
        className="max-h-[70vh] w-full rounded-lg border bg-card object-contain"
      />
    )
  }

  if (isMobile) {
    return (
      <a href={url} download={documento.nombreOriginal} className="text-primary underline">
        Abrir PDF
      </a>
    )
  }

  // Sin sandbox a proposito: el visor de PDF de Chromium no carga en un iframe con sandbox. El
  // contenido es un blob propio de un archivo que la API ya valido. Ver frontend/CLAUDE.md.
  // react-doctor-disable-next-line react-doctor/iframe-missing-sandbox
  return <iframe src={url} title="Documento" className="h-[70vh] w-full rounded-lg border bg-card" />
}

export function VisorDocumentoModal({
  documento,
  open,
  onOpenChange,
  puedeEscribir = false,
  onEliminado,
}: VisorDocumentoModalProps) {
  const { data: blob, isLoading, isError } = useArchivoDocumento(documento?.id, open)
  const url = useObjectUrl(blob)

  // Invalidacion de cache delegada al caller via onEliminado: este modal no conoce la query key
  // ['profesional', id] del perfil, solo notifica que se elimino.
  const eliminarMutation = useMutation({
    mutationFn: (id: string) => eliminarDocumento(api, id),
    onSuccess: () => {
      onEliminado?.()
      onOpenChange(false)
      toast.success('Documento eliminado')
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo eliminar el documento'))
    },
  })

  if (!documento) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0 sm:max-w-2xl">
        <DialogHeader className="flex-row items-center gap-2.5 space-y-0 border-b px-4.5 py-4">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <FileText className="size-[17px]" />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <DialogTitle className="text-[15.5px]">{documento.tipoDocumento}</DialogTitle>
            <p className="truncate text-xs text-muted-foreground">
              {documento.nombreOriginal} - {formatearFecha(documento.fechaCarga)}
            </p>
          </div>
        </DialogHeader>

        <div className="bg-muted/40 p-4.5">
          {isLoading && <p className="py-8 text-center text-sm text-muted-foreground">Cargando documento...</p>}
          {isError && <p className="py-8 text-center text-sm text-destructive">No se pudo cargar el documento</p>}
          {url ? <VistaPrevia documento={documento} url={url} /> : null}
        </div>

        <DialogFooter className="mx-0 mb-0 border-t px-4.5 py-3.5 sm:justify-between">
          {puedeEscribir ? (
            <ConfirmarAccionDialog
              trigger={
                <Button variant="destructive">
                  <Trash2 />
                  Eliminar
                </Button>
              }
              titulo="Eliminar documento"
              descripcion="Esta accion no se puede deshacer. El archivo se eliminara del legajo."
              pendiente={eliminarMutation.isPending}
              onConfirmar={(cerrar) => eliminarMutation.mutate(documento.id, { onSuccess: cerrar })}
            />
          ) : (
            <span />
          )}
          {url ? (
            <Button asChild>
              <a href={url} download={documento.nombreOriginal}>
                <Download />
                Descargar
              </a>
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
