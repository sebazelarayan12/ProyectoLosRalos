import { useState, type ReactNode } from 'react'
import { Loader2, TriangleAlert } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'

type ConfirmarAccionDialogProps = {
  /** Boton que abre el dialog. Sin el, se abre desde afuera con abierto y onAbiertoChange. */
  trigger?: ReactNode
  abierto?: boolean
  onAbiertoChange?: (abierto: boolean) => void
  titulo: string
  descripcion: string
  pendiente: boolean
  textoConfirmar?: string
  /** Muestra el dialog como un aviso en rojo, para lo que no se puede deshacer. */
  peligrosa?: boolean
  /** Ejecuta la accion. Llamar a cerrar solo si salio bien. */
  onConfirmar: (cerrar: () => void) => void
}

// AlertDialogAction cierra el dialog al hacer click (comportamiento de Radix). Se controla a mano
// para que quede abierto si la accion falla y se pueda reintentar.
export function ConfirmarAccionDialog({
  trigger,
  abierto,
  onAbiertoChange,
  titulo,
  descripcion,
  pendiente,
  textoConfirmar = 'Confirmar',
  peligrosa = false,
  onConfirmar,
}: ConfirmarAccionDialogProps) {
  const [openInterno, setOpenInterno] = useState(false)
  const open = abierto ?? openInterno
  const setOpen = onAbiertoChange ?? setOpenInterno

  return (
    <AlertDialog
      open={open}
      onOpenChange={(siguiente) => {
        if (!pendiente) setOpen(siguiente)
      }}
    >
      {trigger ? <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger> : null}
      <AlertDialogContent className={peligrosa ? 'border-t-4 border-destructive ring-destructive/40' : undefined}>
        <AlertDialogHeader>
          {peligrosa ? (
            <AlertDialogMedia className="bg-destructive/10 text-destructive">
              <TriangleAlert aria-hidden />
            </AlertDialogMedia>
          ) : null}
          <AlertDialogTitle className={peligrosa ? 'font-semibold text-destructive' : undefined}>{titulo}</AlertDialogTitle>
          <AlertDialogDescription>{descripcion}</AlertDialogDescription>
        </AlertDialogHeader>
        {/* En lo peligroso, Cancelar ocupa mas lugar para que sea el boton facil de tocar. */}
        <AlertDialogFooter className={peligrosa ? 'flex-row' : undefined}>
          <AlertDialogCancel disabled={pendiente} className={peligrosa ? 'flex-1' : undefined}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={pendiente}
            variant={peligrosa ? 'destructive-solid' : 'default'}
            onClick={(e) => {
              e.preventDefault()
              onConfirmar(() => setOpen(false))
            }}
          >
            {pendiente ? <Loader2 className="animate-spin" /> : null}
            {textoConfirmar}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
