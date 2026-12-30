import { useState, useSyncExternalStore } from 'react'
import { instalarApp, obtenerModoInstalacion, suscribirInstalacion } from '@/lib/instalacionApp'

/** Instala directo si el navegador lo permite; si no, abre los pasos de GuiaInstalacion. */
export function useInstalarApp() {
  const modo = useSyncExternalStore(suscribirInstalacion, obtenerModoInstalacion)
  const [guiaAbierta, setGuiaAbierta] = useState(false)

  const instalar = () => {
    if (modo === 'directa') void instalarApp()
    else setGuiaAbierta(true)
  }

  return { modo, instalar, guiaAbierta, setGuiaAbierta }
}
