import { useState, type ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'

type ConfirmarAccionDialogProps = {
  /** Boton que abre el dialog. */
  trigger: ReactNode
  titulo: string
  descripcion: string
  pendiente: boolean
  /** Ejecuta la accion. Llamar a cerrar solo si salio bien. */
  onConfirmar: (cerrar: () => void) => void
}

// AlertDialogAction cierra el dialog al hacer click (comportamiento de Radix). Se controla a mano
// para que quede abierto si la accion falla y se pueda reintentar.
export function ConfirmarAccionDialog({
  trigger,
  titulo,
  descripcion,
  pendiente,
  onConfirmar,
}: ConfirmarAccionDialogProps) {
  const [open, setOpen] = useState(false)

  return (
    <AlertDialog
      open={open}
      onOpenChange={(siguiente) => {
        if (!pendiente) setOpen(siguiente)
      }}
    >
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription>{descripcion}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pendiente}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={pendiente}
            onClick={(e) => {
              e.preventDefault()
              onConfirmar(() => setOpen(false))
            }}
          >
            {pendiente ? <Loader2 className="animate-spin" /> : null}
            Confirmar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
