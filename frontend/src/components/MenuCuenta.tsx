import { useRef } from 'react'
import { ChevronDown, KeyRound, LogOut, Moon, Smartphone, Sun } from 'lucide-react'
import { Link } from 'react-router-dom'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { GuiaInstalacion } from '@/components/GuiaInstalacion'
import { useInstalarApp } from '@/hooks/useInstalarApp'
import { useTemaOscuro } from '@/hooks/useTemaOscuro'
import { RUTA_CAMBIAR_PASSWORD } from '@/lib/authStorage'
import { alternarTemaDesde } from '@/lib/tema'

type MenuCuentaProps = {
  nombre: string
  rol: string
  iniciales: string
  onCerrarSesion: () => void
}

/** Menu que se abre desde las iniciales del encabezado. */
export function MenuCuenta({ nombre, rol, iniciales, onCerrarSesion }: MenuCuentaProps) {
  const oscuro = useTemaOscuro()
  const botonRef = useRef<HTMLButtonElement>(null)
  const { modo, instalar, guiaAbierta, setGuiaAbierta } = useInstalarApp()

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={botonRef}
            variant="outline"
            aria-label="Mi cuenta"
            title="Mi cuenta"
            className="group h-10 gap-2 rounded-full pr-2.5 pl-1"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] font-semibold text-accent-foreground">
              {iniciales}
            </span>
            <span className="hidden max-w-40 flex-col text-left leading-[1.15] sm:flex">
              <span className="truncate text-[12.5px] font-semibold">{nombre}</span>
              <span className="text-[11px] font-normal text-muted-foreground">{rol}</span>
            </span>
            <ChevronDown className="text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel className="flex max-w-64 flex-col px-2.5 py-2">
            <span className="text-sm font-semibold break-words">{nombre}</span>
            <span className="text-xs text-muted-foreground">{rol}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link to={RUTA_CAMBIAR_PASSWORD}>
              <KeyRound aria-hidden />
              Cambiar mi contraseña
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => alternarTemaDesde(botonRef.current)}>
            {oscuro ? <Sun aria-hidden /> : <Moon aria-hidden />}
            {oscuro ? 'Activar modo claro' : 'Activar modo oscuro'}
          </DropdownMenuItem>
          {modo ? (
            <DropdownMenuItem onSelect={instalar}>
              <Smartphone aria-hidden />
              Instalar app
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={onCerrarSesion}>
            <LogOut aria-hidden />
            Cerrar sesion
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {/* Fuera del menu, que se desmonta al elegir una opcion. */}
      <GuiaInstalacion modo={modo} abierta={guiaAbierta} onAbiertaChange={setGuiaAbierta} />
    </>
  )
}
