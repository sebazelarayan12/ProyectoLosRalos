import { Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

type PasswordTemporalProps = {
  nombre: string
  password: string
}

/** Muestra la password generada, que el admin tiene que pasarle a la persona antes de cerrar. */
export function PasswordTemporal({ nombre, password }: PasswordTemporalProps) {
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(password)
      toast.success('Contraseña copiada')
    } catch {
      // El portapapeles solo existe en https o localhost.
      toast.error('No se pudo copiar. Seleccionala y copiala a mano.')
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm leading-relaxed">
        Pasale esta contraseña temporal a {nombre}. Al entrar va a tener que elegir una propia.
      </p>
      <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted p-3">
        <code className="text-lg font-semibold break-all select-all">{password}</code>
        <Button type="button" variant="outline" size="sm" onClick={copiar}>
          <Copy />
          Copiar
        </Button>
      </div>
      <p className="text-sm font-medium">No se vuelve a mostrar. Si se pierde, hay que resetearla.</p>
    </div>
  )
}
