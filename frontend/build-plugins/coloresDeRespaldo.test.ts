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

  test('agrega tambien el equivalente del modo oscuro, sin sumarle prioridad al selector', () => {
    const css = agregarColoresDeRespaldo(
      ':root{--muted:#f5f5f5}.dark{--muted:#262626}' +
        soporte('.a,.b{background-color:color-mix(in oklab,var(--muted) 50%,transparent)}'),
    )

    expect(css).toContain(
      '.a,.b{background-color:rgba(245,245,245,0.5)}:where(.dark) .a,:where(.dark) .b{background-color:rgba(38,38,38,0.5)}',
    )
  })

  test('las reglas exclusivas del modo oscuro usan solo sus colores', () => {
    const css = agregarColoresDeRespaldo(
      ':root{--input:#e5e5e5}.dark{--input:#ffffff26}' +
        soporte('.x:is(.dark *){background-color:color-mix(in oklab,var(--input) 30%,transparent)}'),
    )

    expect(css).toContain('.x:is(.dark *){background-color:rgba(255,255,255,0.045)}')
    expect(css).not.toContain('229')
  })

  test('deja igual lo que no puede resolver', () => {
    const original =
      RAIZ +
      soporte('::placeholder{color:color-mix(in oklab,currentcolor 50%,transparent)}') +
      soporte('.x{color:color-mix(in oklab,var(--no-existe) 50%,transparent)}')

    expect(agregarColoresDeRespaldo(original)).toBe(original)
  })
})
