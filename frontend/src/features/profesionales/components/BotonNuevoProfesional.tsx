import { Plus, UserPlus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

/** En PC es un boton comun. En el celular es un + flotante que muestra la opcion al tocarlo. */
export function BotonNuevoProfesional() {
  const navigate = useNavigate()
  const irANuevo = () => navigate('/profesionales/nuevo')

  return (
    <>
      <Button className="hidden sm:inline-flex" onClick={irANuevo}>
        <Plus />
        Nuevo profesional
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size="icon"
            aria-label="Agregar"
            className="group fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 size-14 rounded-full shadow-lg sm:hidden"
          >
            <Plus className="size-6 transition-transform duration-200 group-data-[state=open]:rotate-45 motion-reduce:transition-none" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" sideOffset={12} className="min-w-0">
          <DropdownMenuItem className="min-h-11 pr-4 font-medium" onSelect={irANuevo}>
            <UserPlus aria-hidden />
            Nuevo profesional
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
