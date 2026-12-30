/** La clave y los colores de la barra se repiten en public/tema.js, que aplica el tema antes de dibujar la pagina. */
export const TEMA_KEY = 'tema'
const COLOR_BARRA = { claro: '#ffffff', oscuro: '#11171b' }

const suscriptores = new Set<() => void>()

export function suscribirTema(avisar: () => void) {
  suscriptores.add(avisar)
  return () => {
    suscriptores.delete(avisar)
  }
}

export function esTemaOscuro() {
  return document.documentElement.classList.contains('dark')
}

function alternarTema() {
  const oscuro = !esTemaOscuro()
  document.documentElement.classList.toggle('dark', oscuro)
  const tema = oscuro ? 'oscuro' : 'claro'
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute('content', COLOR_BARRA[tema])
  localStorage.setItem(TEMA_KEY, tema)
  suscriptores.forEach((avisar) => avisar())
}

/**
 * Cambia el tema con un circulo que se expande desde el centro de `origen`.
 * Sin soporte del navegador (Chrome 109) o con movimiento reducido, cambia de golpe.
 */
export function alternarTemaDesde(origen: Element | null) {
  const sinMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!origen || !('startViewTransition' in document) || sinMovimiento) {
    alternarTema()
    return
  }

  const { left, top, width, height } = origen.getBoundingClientRect()
  const x = left + width / 2
  const y = top + height / 2
  const radio = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))

  document
    .startViewTransition(alternarTema)
    .ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radio}px at ${x}px ${y}px)`] },
        { duration: 500, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' },
      )
    })
    // El navegador puede saltear la animacion (doble toque, pestania oculta): el tema ya cambio.
    .catch(() => {})
}
