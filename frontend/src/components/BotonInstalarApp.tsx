import { useState, useSyncExternalStore } from 'react'
import { CircleCheck, Ellipsis, EllipsisVertical, Share, Smartphone, SquarePlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { instalarApp, obtenerModoInstalacion, suscribirInstalacion } from '@/lib/instalacionApp'

const GUIA_IOS = {
  titulo: 'Instalar en tu iPhone o iPad',
  navegador: 'Safari',
  pasos: [
    { icono: Share, texto: 'Toca Compartir en la barra del navegador.' },
    { icono: Ellipsis, texto: 'Si no ves Compartir, toca primero los tres puntos.' },
    { icono: SquarePlus, texto: 'Elegi Agregar a inicio y confirma con Agregar.' },
  ],
}

const GUIA_ANDROID = {
  titulo: 'Instalar en tu celular',
  navegador: 'Chrome',
  pasos: [
    { icono: EllipsisVertical, texto: 'Abri el menu del navegador (tres puntos o tres rayas).' },
    { icono: SquarePlus, texto: 'Elegi Instalar app o Agregar a pantalla principal.' },
    { icono: CircleCheck, texto: 'Confirma con Instalar o Agregar.' },
  ],
}

type Props = {
  /** Solo el icono en pantallas chicas, para el encabezado. */
  compacto?: boolean
}

export function BotonInstalarApp({ compacto = false }: Props) {
  const modo = useSyncExternalStore(suscribirInstalacion, obtenerModoInstalacion)
  const [mostrarPasos, setMostrarPasos] = useState(false)

  if (!modo) return null

  const guia = modo === 'pasos-ios' ? GUIA_IOS : GUIA_ANDROID

  return (
    <>
      <Button
        type="button"
        variant={compacto ? 'ghost' : 'outline'}
        size={compacto ? 'sm' : 'default'}
        className={compacto ? undefined : 'w-full'}
        aria-label="Instalar app"
        onClick={() => (modo === 'directa' ? void instalarApp() : setMostrarPasos(true))}
      >
        <Smartphone />
        <span className={compacto ? 'hidden sm:inline' : undefined}>Instalar app</span>
      </Button>
      <Dialog open={mostrarPasos} onOpenChange={setMostrarPasos}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>{guia.titulo}</DialogTitle>
            <DialogDescription>
              Vas a tener el icono en la pantalla de inicio, como cualquier otra app.
            </DialogDescription>
          </DialogHeader>
          <ol className="flex flex-col gap-3">
            {guia.pasos.map(({ icono: Icono, texto }) => (
              <li key={texto} className="flex items-center gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <Icono className="size-[18px]" aria-hidden />
                </span>
                {texto}
              </li>
            ))}
          </ol>
          <p className="text-xs text-muted-foreground">
            Si abriste el link desde WhatsApp u otra app, abrilo primero en {guia.navegador}.
          </p>
          <DialogClose asChild>
            <Button className="w-full">Entendido</Button>
          </DialogClose>
        </DialogContent>
      </Dialog>
    </>
  )
}
