import { Check, X } from 'lucide-react'
import { REQUISITOS_PASSWORD } from '../lib/requisitosPassword'

/** Requisitos de la password, que pasan de rojo a verde a medida que se escribe. */
export function RequisitosPassword({ id, password }: { id: string; password: string }) {
  return (
    <ul id={id} aria-label="Requisitos de la contraseña" className="flex flex-col gap-1.5 text-sm">
      {REQUISITOS_PASSWORD.map(({ texto, cumple }) => {
        const cumplido = cumple(password)
        const Icono = cumplido ? Check : X
        return (
          <li
            key={texto}
            className={`flex items-center gap-2 ${cumplido ? 'text-success' : 'text-destructive'}`}
          >
            <Icono className="size-4 shrink-0" aria-hidden />
            <span>{texto}</span>
            {/* El color solo no alcanza para quien usa lector de pantalla. */}
            <span className="sr-only">{cumplido ? '(cumplido)' : '(falta)'}</span>
          </li>
        )
      })}
    </ul>
  )
}
