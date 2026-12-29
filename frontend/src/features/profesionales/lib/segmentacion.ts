/** Rango contiguo de paginas del PDF combinado que forma un documento. */
export type Segmento = {
  paginaInicio: number
  paginaFin: number
  tipoDocumentoNombre: string
}

export type Segmentacion = {
  /** Una por pagina, en orden. */
  miniaturas: string[]
  seleccionadas: number[]
  descartadas: number[]
  segmentos: Segmento[]
}

export type AccionSegmentacion =
  | { tipo: 'reiniciar' }
  | { tipo: 'cargar'; miniaturas: string[] }
  | { tipo: 'alternarSeleccion'; pagina: number }
  | { tipo: 'descartar'; pagina: number }
  | { tipo: 'recuperar'; pagina: number }
  | { tipo: 'armarSegmento' }
  | { tipo: 'quitarSegmento'; paginaInicio: number }
  | { tipo: 'cambiarTipo'; paginaInicio: number; tipoDocumentoNombre: string }

export type EstadoPagina = 'libre' | 'seleccionada' | 'descartada' | 'asignada'

export const SEGMENTACION_VACIA: Segmentacion = {
  miniaturas: [],
  seleccionadas: [],
  descartadas: [],
  segmentos: [],
}

/**
 * Un segmento es un rango contiguo: si hay huecos en la seleccion (ej. 1 y 4) el rango se
 * ensancharia en silencio y se tragaria paginas ajenas al documento.
 */
export function esSeleccionContigua(seleccionadas: number[]): boolean {
  return seleccionadas.every((pagina, i) => pagina === seleccionadas[0] + i)
}

export function segmentacionReducer(estado: Segmentacion, accion: AccionSegmentacion): Segmentacion {
  const { seleccionadas, descartadas, segmentos } = estado

  switch (accion.tipo) {
    case 'reiniciar':
      return SEGMENTACION_VACIA
    case 'cargar':
      return { ...SEGMENTACION_VACIA, miniaturas: accion.miniaturas }
    case 'alternarSeleccion':
      return {
        ...estado,
        seleccionadas: seleccionadas.includes(accion.pagina)
          ? seleccionadas.filter((p) => p !== accion.pagina)
          : [...seleccionadas, accion.pagina].sort((a, b) => a - b),
      }
    case 'descartar':
      return {
        ...estado,
        descartadas: [...descartadas, accion.pagina],
        seleccionadas: seleccionadas.filter((p) => p !== accion.pagina),
      }
    case 'recuperar':
      return { ...estado, descartadas: descartadas.filter((p) => p !== accion.pagina) }
    case 'armarSegmento': {
      if (seleccionadas.length === 0 || !esSeleccionContigua(seleccionadas)) return estado
      const nuevo: Segmento = {
        paginaInicio: seleccionadas[0],
        paginaFin: seleccionadas[seleccionadas.length - 1],
        tipoDocumentoNombre: '',
      }
      return { ...estado, segmentos: [...segmentos, nuevo], seleccionadas: [] }
    }
    case 'quitarSegmento':
      return { ...estado, segmentos: segmentos.filter((s) => s.paginaInicio !== accion.paginaInicio) }
    case 'cambiarTipo':
      return {
        ...estado,
        segmentos: segmentos.map((s) =>
          s.paginaInicio === accion.paginaInicio
            ? { ...s, tipoDocumentoNombre: accion.tipoDocumentoNombre }
            : s,
        ),
      }
  }
}

export function estadoDePagina(estado: Segmentacion, pagina: number): EstadoPagina {
  if (estado.descartadas.includes(pagina)) return 'descartada'
  if (estado.segmentos.some((s) => pagina >= s.paginaInicio && pagina <= s.paginaFin)) return 'asignada'
  return estado.seleccionadas.includes(pagina) ? 'seleccionada' : 'libre'
}

/** Se puede guardar cuando cada pagina se asigno o se descarto y cada segmento tiene su tipo. */
export function estaCompleta(estado: Segmentacion): boolean {
  const { miniaturas, segmentos } = estado
  return (
    segmentos.length > 0 &&
    segmentos.every((s) => s.tipoDocumentoNombre.trim() !== '') &&
    miniaturas.every((_, indice) => {
      const estadoPagina = estadoDePagina(estado, indice + 1)
      return estadoPagina === 'asignada' || estadoPagina === 'descartada'
    })
  )
}
