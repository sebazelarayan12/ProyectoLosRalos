import { FileText, Image as ImageIcon } from 'lucide-react'
import { formatearTamanio } from '@/lib/archivos'
import { formatearFecha } from '@/lib/fechas'
import type { DocumentoResumen } from '../api/obtenerProfesional'

type DocumentoCardProps = {
  documento: DocumentoResumen
  onVer: (documento: DocumentoResumen) => void
}

function extension(nombreOriginal: string) {
  const partes = nombreOriginal.split('.')
  return partes.length > 1 ? partes[partes.length - 1].toUpperCase() : ''
}

export function DocumentoCard({ documento, onVer }: DocumentoCardProps) {
  const esImagen = documento.contentType.startsWith('image/')
  const ext = extension(documento.nombreOriginal)

  return (
    <button
      type="button"
      onClick={() => onVer(documento)}
      className="flex w-full cursor-pointer items-center gap-3 rounded-xl bg-card px-3 py-4 text-left text-sm text-card-foreground ring-1 ring-foreground/10 transition-colors outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="flex size-[38px] shrink-0 items-center justify-center rounded-[9px] bg-muted text-muted-foreground">
        {esImagen ? <ImageIcon className="size-[19px]" /> : <FileText className="size-[19px]" />}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-[13.5px] font-semibold">{documento.tipoDocumento}</span>
        <span className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
          {ext ? (
            <span
              className={`inline-flex h-[15px] items-center rounded px-1 text-[10px] font-bold tracking-wide ${
                esImagen ? 'bg-accent text-accent-foreground' : 'bg-destructive/10 text-destructive'
              }`}
            >
              {ext}
            </span>
          ) : null}
          {formatearFecha(documento.fechaCarga)} - {formatearTamanio(documento.tamanioBytes)}
        </span>
      </span>
    </button>
  )
}
