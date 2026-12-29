import { describe, test, expect } from 'vitest'
import { agregarColoresDeRespaldo } from './coloresDeRespaldo'

const RAIZ = ':root{--destructive:#e40014;--ring:#1a5a8080}'
const soporte = (regla: string) => `@supports (color:color-mix(in lab,red,red)){${regla}}`

describe('agregarColoresDeRespaldo', () => {
  test('antes de cada color con transparencia agrega el equivalente que entiende un navegador viejo', () => {
    const moderna = soporte('.a{background-color:color-mix(in oklab,var(--destructive) 10%,transparent)}')

    const css = agregarColoresDeRespaldo(`${RAIZ}.a{background-color:var(--destructive)}${moderna}`)

    expect(css).toBe(
      `${RAIZ}.a{background-color:var(--destructive)}.a{background-color:rgba(228,0,20,0.1)}${moderna}`,
    )
  })

  test('combina la transparencia propia del color con la pedida', () => {
    const css = agregarColoresDeRespaldo(
      RAIZ + soporte('.r{--tw-ring-color:color-mix(in oklab, var(--ring) 50%, transparent)}'),
    )

    expect(css).toContain('.r{--tw-ring-color:rgba(26,90,128,0.251)}')
  })

  test('entiende colores hexadecimales cortos', () => {
    const css = agregarColoresDeRespaldo(
      ':root{--color-black:#000}' + soporte('.n{color:color-mix(in oklab,var(--color-black) 10%,transparent)}'),
    )

    expect(css).toContain('.n{color:rgba(0,0,0,0.1)}')
  })

  test('deja igual lo que no puede resolver', () => {
    const original =
      RAIZ +
      soporte('::placeholder{color:color-mix(in oklab,currentcolor 50%,transparent)}') +
      soporte('.x{color:color-mix(in oklab,var(--no-existe) 50%,transparent)}')

    expect(agregarColoresDeRespaldo(original)).toBe(original)
  })
})
