import { Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useInstalarApp } from '@/hooks/useInstalarApp'
import { GuiaInstalacion } from './GuiaInstalacion'

export function BotonInstalarApp() {
  const { modo, instalar, guiaAbierta, setGuiaAbierta } = useInstalarApp()

  if (!modo) return null

  return (
    <>
      <Button type="button" variant="outline" className="w-full" onClick={instalar}>
        <Smartphone />
        Instalar app
      </Button>
      <GuiaInstalacion modo={modo} abierta={guiaAbierta} onAbiertaChange={setGuiaAbierta} />
    </>
  )
}
