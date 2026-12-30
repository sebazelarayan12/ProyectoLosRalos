import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { alternarTemaDesde, esTemaOscuro } from './tema'

const documento = document as unknown as { startViewTransition?: unknown }

function boton() {
  const elemento = document.createElement('button')
  elemento.getBoundingClientRect = () => ({ left: 100, top: 20, width: 40, height: 20 }) as DOMRect
  return elemento
}

describe('alternarTemaDesde', () => {
  const animar = vi.fn()
  const iniciar = vi.fn((cambiar: () => void) => {
    cambiar()
    return { ready: Promise.resolve() }
  })

  beforeEach(() => {
    vi.clearAllMocks()
    document.documentElement.classList.remove('dark')
    document.documentElement.animate = animar
    documento.startViewTransition = iniciar
  })
  afterEach(() => {
    delete documento.startViewTransition
    vi.restoreAllMocks()
    localStorage.clear()
  })

  test('el tema nuevo se expande en un circulo desde el centro del boton', async () => {
    alternarTemaDesde(boton())

    expect(esTemaOscuro()).toBe(true)
    await vi.waitFor(() => expect(animar).toHaveBeenCalledOnce())
    const [cuadros, opciones] = animar.mock.calls[0]
    const radio = Math.hypot(Math.max(120, innerWidth - 120), Math.max(30, innerHeight - 30))
    expect(cuadros.clipPath).toEqual(['circle(0px at 120px 30px)', `circle(${radio}px at 120px 30px)`])
    expect(opciones.pseudoElement).toBe('::view-transition-new(root)')
  })

  test('en un navegador sin soporte (Chrome 109) cambia igual, sin efecto', () => {
    delete documento.startViewTransition

    alternarTemaDesde(boton())

    expect(esTemaOscuro()).toBe(true)
    expect(animar).not.toHaveBeenCalled()
  })

  test('respeta a quien pidio menos movimiento', () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)

    alternarTemaDesde(boton())

    expect(esTemaOscuro()).toBe(true)
    expect(iniciar).not.toHaveBeenCalled()
  })

  test('si el navegador saltea la animacion, el tema queda cambiado', async () => {
    iniciar.mockImplementationOnce((cambiar) => {
      cambiar()
      return { ready: Promise.reject(new Error('salteada')) }
    })

    alternarTemaDesde(boton())
    await Promise.resolve()

    expect(esTemaOscuro()).toBe(true)
    expect(animar).not.toHaveBeenCalled()
  })
})
