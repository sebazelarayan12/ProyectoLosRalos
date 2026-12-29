import type { ReactNode } from 'react'

/** Pantalla completa centrada, usada fuera del layout principal (login y error global). */
export function FondoPunteado({ children }: { children: ReactNode }) {
  return (
    <div
      className="flex min-h-svh items-center justify-center p-4"
      style={{
        backgroundColor: 'oklch(0.972 0.008 240)',
        backgroundImage: 'radial-gradient(oklch(0.45 0.09 240 / 0.05) 1px, transparent 1.4px)',
        backgroundSize: '22px 22px',
      }}
    >
      {children}
    </div>
  )
}
