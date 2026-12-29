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

export function alternarTema() {
  const oscuro = !esTemaOscuro()
  document.documentElement.classList.toggle('dark', oscuro)
  const tema = oscuro ? 'oscuro' : 'claro'
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute('content', COLOR_BARRA[tema])
  localStorage.setItem(TEMA_KEY, tema)
  suscriptores.forEach((avisar) => avisar())
}
