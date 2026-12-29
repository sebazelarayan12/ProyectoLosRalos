import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useTemaOscuro } from '@/hooks/useTemaOscuro'
import { alternarTema } from '@/lib/tema'

export function BotonTema() {
  const oscuro = useTemaOscuro()
  const accion = oscuro ? 'Activar modo claro' : 'Activar modo oscuro'

  return (
    <Button type="button" variant="ghost" size="icon-sm" onClick={alternarTema} aria-label={accion} title={accion}>
      {oscuro ? <Sun /> : <Moon />}
    </Button>
  )
}
