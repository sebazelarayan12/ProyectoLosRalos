import { CircleCheck, Ellipsis, EllipsisVertical, Share, SquarePlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { ModoInstalacion } from '@/lib/instalacionApp'

const EN_INICIO = 'Vas a tener el icono en la pantalla de inicio, como cualquier otra app.'

const GUIA_IOS = {
  titulo: 'Instalar en tu iPhone o iPad',
  descripcion: EN_INICIO,
  notas: ['Si abriste el link desde WhatsApp u otra app, abrilo primero en Safari.'],
  pasos: [
    { icono: Share, texto: 'Toca Compartir en la barra del navegador.' },
    { icono: Ellipsis, texto: 'Si no ves Compartir, toca primero los tres puntos.' },
    { icono: SquarePlus, texto: 'Elegi Agregar a inicio y confirma con Agregar.' },
  ],
}

const GUIA_ANDROID = {
  titulo: 'Instalar en tu celular',
  descripcion: EN_INICIO,
  notas: [
    'Si ya la instalaste y borraste el icono, puede seguir en tu celular: buscala en la lista de aplicaciones y arrastrala al inicio.',
    'Si abriste el link desde WhatsApp u otra app, abrilo primero en Chrome.',
  ],
  pasos: [
    { icono: EllipsisVertical, texto: 'Abri el menu del navegador (tres puntos o tres rayas).' },
    { icono: SquarePlus, texto: 'Elegi Instalar app o Agregar a pantalla principal.' },
    { icono: CircleCheck, texto: 'Confirma con Instalar o Agregar.' },
  ],
}

const GUIA_PC = {
  titulo: 'Instalar en tu computadora',
  descripcion: 'Vas a poder abrirla desde su propio icono, como cualquier otro programa.',
  notas: [
    'Si el menu ofrece abrir la app en lugar de instalarla, todavia esta instalada: abrila desde ahi, o desinstalala para volver a empezar.',
  ],
  pasos: [
    { icono: EllipsisVertical, texto: 'Abri el menu del navegador (tres puntos).' },
    { icono: SquarePlus, texto: 'Busca Instalar. Puede estar dentro de Guardar y compartir o de Aplicaciones.' },
    { icono: CircleCheck, texto: 'Confirma con Instalar.' },
  ],
}

const GUIAS = { 'pasos-ios': GUIA_IOS, 'pasos-android': GUIA_ANDROID, 'pasos-pc': GUIA_PC }

type GuiaInstalacionProps = {
  modo: ModoInstalacion | null
  abierta: boolean
  onAbiertaChange: (abierta: boolean) => void
}

/** Pasos para instalar la app a mano, cuando el navegador no deja hacerlo desde un boton. */
export function GuiaInstalacion({ modo, abierta, onAbiertaChange }: GuiaInstalacionProps) {
  if (!modo || modo === 'directa') return null

  const guia = GUIAS[modo]

  return (
    <Dialog open={abierta} onOpenChange={onAbiertaChange}>
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{guia.titulo}</DialogTitle>
          <DialogDescription>{guia.descripcion}</DialogDescription>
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
        {guia.notas.map((nota) => (
          <p key={nota} className="text-xs text-muted-foreground">
            {nota}
          </p>
        ))}
        <DialogClose asChild>
          <Button className="w-full">Entendido</Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
}
