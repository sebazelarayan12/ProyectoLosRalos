import type { ReactNode } from 'react'
import { BotonTema } from '@/components/BotonTema'

/** Pantalla completa centrada, usada fuera del layout principal (login y error global). */
export function FondoPunteado({ children }: { children: ReactNode }) {
  return (
    <div
      className="relative flex min-h-svh items-center justify-center p-4"
      style={{
        backgroundColor: 'var(--fondo-punteado)',
        backgroundImage: 'radial-gradient(var(--fondo-punteado-punto) 1px, transparent 1.4px)',
        backgroundSize: '22px 22px',
      }}
    >
      <div className="absolute top-3 right-3">
        <BotonTema />
      </div>
      {children}
    </div>
  )
}
