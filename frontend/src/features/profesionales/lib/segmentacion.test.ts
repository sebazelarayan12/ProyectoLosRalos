import { describe, expect, it } from 'vitest'
import { estaCompleta, type Segmentacion } from './segmentacion'

const conPaginas = (cantidad: number, resto: Partial<Segmentacion>): Segmentacion => ({
  miniaturas: Array.from({ length: cantidad }, (_, i) => `pagina-${i + 1}`),
  seleccionadas: [],
  descartadas: [],
  segmentos: [],
  ...resto,
})

const segmento = (paginaInicio: number, paginaFin: number) => ({
  paginaInicio,
  paginaFin,
  tipoDocumentoNombre: 'TITULO',
})

describe('estaCompleta', () => {
  it('acepta cuando cada pagina esta asignada o descartada', () => {
    expect(estaCompleta(conPaginas(3, { segmentos: [segmento(1, 2)], descartadas: [3] }))).toBe(true)
  })

  it('no cuenta dos veces una pagina asignada y descartada a la vez', () => {
    expect(estaCompleta(conPaginas(3, { segmentos: [segmento(1, 2)], descartadas: [1] }))).toBe(false)
  })

  it('no cuenta dos veces una pagina que esta en dos segmentos', () => {
    expect(estaCompleta(conPaginas(4, { segmentos: [segmento(1, 2), segmento(2, 3)] }))).toBe(false)
  })
})
