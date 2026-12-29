import { useRef, useState, type DragEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Loader2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Field, FieldLabel } from '@/components/ui/field'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { validarTamanio } from '@/lib/archivos'
import { extraerMensajeError } from '@/lib/extraerMensajeError'
import { subirDocumento } from '../api/subirDocumento'
import { ComboboxTipoDocumento } from './ComboboxTipoDocumento'
import { useTiposDocumento } from '../hooks/useTiposDocumento'

type SubirDocumentoDropzoneProps = {
  profesionalId: string
  onSubido: () => void
}

// Mismo limite que Storage:MaxFileSizeBytes en la API.
const MAXIMO_MB = 10

export function SubirDocumentoDropzone({ profesionalId, onSubido }: SubirDocumentoDropzoneProps) {
  const [tipoDocumentoNombre, setTipoDocumentoNombre] = useState('')
  const [dragActive, setDragActive] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const { data: tipos } = useTiposDocumento()
  const sinTipoElegido = tipoDocumentoNombre.trim() === ''

  const mutation = useMutation({
    mutationFn: (archivo: File) => subirDocumento(api, profesionalId, archivo, tipoDocumentoNombre),
    onSuccess: () => {
      onSubido()
      // El tipo elegido pudo haberse creado con esta subida.
      queryClient.invalidateQueries({ queryKey: ['tipos-documento'] })
      setTipoDocumentoNombre('')
      toast.success('Documento subido correctamente')
    },
    onError: (error) => {
      toast.error(extraerMensajeError(error, 'No se pudo subir el documento'))
    },
  })

  const deshabilitado = sinTipoElegido || mutation.isPending

  const subir = (archivo: File | undefined) => {
    // Sin vaciar el input, volver a elegir el mismo archivo tras un error no dispara onChange.
    if (inputRef.current) inputRef.current.value = ''
    if (!archivo || deshabilitado) return
    const error = validarTamanio(archivo, MAXIMO_MB)
    if (error) {
      toast.error(error)
      return
    }
    mutation.mutate(archivo)
  }

  const abrirSelector = () => inputRef.current?.click()

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    // Siempre: sin esto, soltar un archivo hace que el navegador lo abra y salga de la app.
    e.preventDefault()
    setDragActive(!deshabilitado)
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setDragActive(false)
    subir(e.dataTransfer.files[0])
  }

  return (
    <div className="flex flex-col gap-3.5 rounded-xl border bg-card p-4">
      <div className="flex items-center gap-2">
        <span className="flex size-[26px] items-center justify-center rounded-[7px] bg-accent text-accent-foreground">
          <Upload className="size-[15px]" />
        </span>
        <h2 className="font-heading text-[15px] font-semibold">Subir documento</h2>
      </div>

      <Field>
        <FieldLabel htmlFor="tipoDocumentoNombre">Tipo de documento</FieldLabel>
        <ComboboxTipoDocumento
          id="tipoDocumentoNombre"
          value={tipoDocumentoNombre}
          onChange={setTipoDocumentoNombre}
          tipos={tipos ?? []}
          disabled={mutation.isPending}
        />
        {sinTipoElegido && (
          <p className="text-[12.5px] text-muted-foreground">
            Elegi o escribi un tipo de documento para habilitar la subida
          </p>
        )}
      </Field>

      <div
        data-testid="zona-arrastre"
        data-active={dragActive}
        onDragOver={handleDragOver}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className="rounded-xl border-2 border-dashed border-input bg-muted/30 transition-colors data-[active=true]:border-primary data-[active=true]:bg-accent/40"
      >
        <button
          type="button"
          disabled={deshabilitado}
          onClick={abrirSelector}
          className="flex w-full cursor-pointer flex-col items-center gap-2 rounded-xl p-5 text-center outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="flex size-[38px] items-center justify-center rounded-full bg-accent text-accent-foreground">
            <Upload className="size-[19px]" />
          </span>
          <span className="text-[13.5px]">
            Arrastra un archivo aca o <span className="font-semibold text-primary">hace click</span> para elegirlo
          </span>
          <span className="text-[11.5px] text-muted-foreground">PDF, JPG o PNG - hasta {MAXIMO_MB} MB</span>
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        aria-label="Seleccionar archivo"
        accept="application/pdf,image/jpeg,image/png"
        className="hidden"
        disabled={deshabilitado}
        onChange={(e) => subir(e.target.files?.[0])}
      />
      <Button type="button" className="w-full" disabled={deshabilitado} onClick={abrirSelector}>
        {mutation.isPending ? <Loader2 className="animate-spin" /> : <Upload />}
        {mutation.isPending ? 'Subiendo...' : 'Subir documento'}
      </Button>
    </div>
  )
}
