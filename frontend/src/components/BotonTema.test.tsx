import { readFileSync } from 'node:fs'
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BotonTema } from './BotonTema'
import { TEMA_KEY } from '@/lib/tema'

const raiz = document.documentElement
const abrirPagina = () => new Function(readFileSync('public/tema.js', 'utf8'))()

function simularSistemaOscuro(oscuro: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) => ({ matches: oscuro && query === '(prefers-color-scheme: dark)', media: query }) as MediaQueryList,
  )
}

describe('BotonTema', () => {
  beforeEach(() => {
    localStorage.clear()
    raiz.classList.remove('dark')
  })

  afterEach(() => vi.restoreAllMocks())

  test('alterna entre claro y oscuro', async () => {
    const user = userEvent.setup()
    render(<BotonTema />)

    await user.click(screen.getByRole('button', { name: 'Activar modo oscuro' }))
    expect(raiz).toHaveClass('dark')

    await user.click(screen.getByRole('button', { name: 'Activar modo claro' }))
    expect(raiz).not.toHaveClass('dark')
  })

  test('la eleccion se mantiene al volver a abrir, aunque el sistema use otra', async () => {
    const user = userEvent.setup()
    render(<BotonTema />)
    await user.click(screen.getByRole('button', { name: 'Activar modo oscuro' }))
    expect(localStorage.getItem(TEMA_KEY)).toBe('oscuro')

    raiz.classList.remove('dark')
    simularSistemaOscuro(false)
    abrirPagina()
    expect(raiz).toHaveClass('dark')

    await user.click(screen.getByRole('button', { name: 'Activar modo claro' }))
    simularSistemaOscuro(true)
    abrirPagina()
    expect(raiz).not.toHaveClass('dark')
  })

  test('la barra del celular acompania al tema, igual al alternar que al abrir', async () => {
    const barra = document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'theme-color' }))
    const user = userEvent.setup()
    render(<BotonTema />)

    for (const modo of ['oscuro', 'claro']) {
      await user.click(screen.getByRole('button'))
      const alAlternar = barra.content
      barra.content = ''
      abrirPagina()

      expect(alAlternar).toMatch(modo === 'claro' ? /^#ffffff$/ : /^#(?!ffffff)[0-9a-f]{6}$/)
      expect(barra.content).toBe(alAlternar)
    }
    barra.remove()
  })

  test('sin eleccion previa abre en claro, aunque el sistema use oscuro', () => {
    simularSistemaOscuro(true)

    abrirPagina()

    expect(raiz).not.toHaveClass('dark')
  })
})
