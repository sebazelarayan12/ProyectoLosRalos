import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BotonInstalarApp } from './BotonInstalarApp'
import { instalarApp } from '@/lib/instalacionApp'

const UA_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const UA_ANDROID =
  'Mozilla/5.0 (Linux; Android 13; SM-G981B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
const UA_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15'

function simularDispositivo(userAgent: string, puntosTactiles = 0) {
  vi.stubGlobal('navigator', { userAgent, maxTouchPoints: puntosTactiles })
}

function ofrecerInstalacion() {
  const prompt = vi.fn().mockResolvedValue({ outcome: 'accepted' })
  const evento = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt })
  act(() => {
    window.dispatchEvent(evento)
  })
  return { evento, prompt }
}

const boton = () => screen.queryByRole('button', { name: /instalar app/i })

describe('BotonInstalarApp', () => {
  // El estado de la instalacion es del modulo: ofrecer y consumir el aviso lo deja como recien abierto.
  beforeEach(async () => {
    ofrecerInstalacion()
    await instalarApp()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  test('no aparece si el navegador no permite instalar', () => {
    render(<BotonInstalarApp />)

    expect(boton()).not.toBeInTheDocument()
  })

  test('aparece aunque el navegador haya ofrecido instalar antes de mostrar la pantalla', () => {
    const { evento } = ofrecerInstalacion()
    render(<BotonInstalarApp />)

    expect(boton()).toBeInTheDocument()
    expect(evento.defaultPrevented).toBe(true)
  })

  test('abre el cartel del sistema una sola vez y despues se oculta', async () => {
    const user = userEvent.setup()
    const { prompt } = ofrecerInstalacion()
    render(<BotonInstalarApp />)

    await user.click(boton()!)

    expect(prompt).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(boton()).not.toBeInTheDocument())
  })

  test('se oculta cuando la app queda instalada', () => {
    ofrecerInstalacion()
    render(<BotonInstalarApp />)

    act(() => {
      window.dispatchEvent(new Event('appinstalled'))
    })

    expect(boton()).not.toBeInTheDocument()
  })

  test('en iPhone muestra los pasos para agregarla a inicio', async () => {
    simularDispositivo(UA_IPHONE, 5)
    const user = userEvent.setup()
    render(<BotonInstalarApp />)

    await user.click(boton()!)

    const dialogo = await screen.findByRole('dialog')
    expect(dialogo).toHaveTextContent(/compartir/i)
    expect(dialogo).toHaveTextContent(/agregar a inicio/i)
  })

  test('en Android sin aviso del navegador muestra los pasos', async () => {
    simularDispositivo(UA_ANDROID, 5)
    const user = userEvent.setup()
    render(<BotonInstalarApp />)

    await user.click(boton()!)

    const dialogo = await screen.findByRole('dialog')
    expect(dialogo).toHaveTextContent(/agregar a pantalla principal/i)
    expect(dialogo).not.toHaveTextContent(/safari/i)
  })

  test('en Android con aviso del navegador instala directo, sin mostrar pasos', async () => {
    simularDispositivo(UA_ANDROID, 5)
    const user = userEvent.setup()
    const { prompt } = ofrecerInstalacion()
    render(<BotonInstalarApp />)

    await user.click(boton()!)

    expect(prompt).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  test('en Android se oculta despues de instalar', () => {
    simularDispositivo(UA_ANDROID, 5)
    render(<BotonInstalarApp />)

    act(() => {
      window.dispatchEvent(new Event('appinstalled'))
    })

    expect(boton()).not.toBeInTheDocument()
  })

  test('reconoce un iPad, que se presenta como Mac', () => {
    simularDispositivo(UA_MAC, 5)
    render(<BotonInstalarApp />)

    expect(boton()).toBeInTheDocument()
  })

  test('no muestra los pasos de iPhone en una Mac', () => {
    simularDispositivo(UA_MAC)
    render(<BotonInstalarApp />)

    expect(boton()).not.toBeInTheDocument()
  })

  test('no aparece dentro de la app ya instalada', () => {
    simularDispositivo(UA_IPHONE, 5)
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) => ({ matches: query === '(display-mode: standalone)', media: query }) as MediaQueryList,
    )
    render(<BotonInstalarApp />)

    expect(boton()).not.toBeInTheDocument()
  })
})
