import { useState } from 'react'

const PRIMERA_PAGINA: (string | undefined)[] = [undefined]

/**
 * Paginacion por cursor en memoria. La API solo entrega el cursor de la pagina siguiente, asi que
 * se guarda la pila de cursores visitados para poder volver.
 */
export function useCursorPagination() {
  const [cursores, setCursores] = useState(PRIMERA_PAGINA)

  return {
    cursor: cursores[cursores.length - 1],
    hayAnterior: cursores.length > 1,
    irASiguiente: (cursor: string) => setCursores((previos) => [...previos, cursor]),
    irAAnterior: () => setCursores((previos) => (previos.length > 1 ? previos.slice(0, -1) : previos)),
    reiniciar: () => setCursores(PRIMERA_PAGINA),
  }
}

export type CursorPagination = ReturnType<typeof useCursorPagination>
