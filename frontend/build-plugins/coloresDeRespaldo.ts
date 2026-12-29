import postcss, { type Root, type Rule } from 'postcss'
import type { Plugin } from 'vite'

const COLOR_CON_TRANSPARENCIA = /^color-mix\(in \w+,\s*var\((--[\w-]+)\)\s+([\d.]+)%,\s*transparent\)$/

function hexARgba(hex: string, opacidad: number) {
  const digitos = hex.length <= 5 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1)
  const [r, g, b, a = 255] = (digitos.match(/../g) ?? []).map((par) => parseInt(par, 16))
  return `rgba(${r},${g},${b},${Number(((a / 255) * opacidad).toFixed(3))})`
}

/** Variables con valor hexadecimal declaradas para el selector dado. */
function leerVariables(raiz: Root, selector: string) {
  const variables = new Map<string, string>()
  raiz.walkRules((regla) => {
    if (!regla.selectors.includes(selector)) return
    regla.each((decl) => {
      if (decl.type === 'decl' && /^#[\da-f]{3,8}$/i.test(decl.value)) variables.set(decl.prop, decl.value)
    })
  })
  return variables
}

/** Copia la regla dejando solo los color-mix() que se pueden resolver, ya convertidos a rgba(). */
function crearRespaldo(regla: Rule, variables: Map<string, string>) {
  const respaldo = regla.clone({ nodes: [] })
  regla.each((decl) => {
    if (decl.type !== 'decl') return
    const [, variable, porcentaje] = COLOR_CON_TRANSPARENCIA.exec(decl.value) ?? []
    const hex = variable && variables.get(variable)
    if (hex) respaldo.append(decl.clone({ value: hexARgba(hex, Number(porcentaje) / 100) }))
  })
  return respaldo.nodes.length > 0 ? respaldo : null
}

/**
 * Tailwind resuelve `bg-destructive/10` con color-mix(), que Chrome 109 (el ultimo en Windows 7) no
 * entiende: ahi usa el color pleno y el texto encima queda ilegible. Antes de cada color-mix() se agrega
 * el rgba() equivalente, en claro y en oscuro. Los navegadores modernos siguen usando color-mix().
 */
export function agregarColoresDeRespaldo(css: string) {
  const raiz = postcss.parse(css)
  const claras = leerVariables(raiz, ':root')
  const oscuras = leerVariables(raiz, '.dark')

  raiz.walkAtRules('supports', (soporte) => {
    if (!soporte.params.includes('color-mix')) return
    soporte.each((regla) => {
      if (regla.type !== 'rule') return
      const soloOscuro = regla.selector.includes('.dark')

      const respaldo = crearRespaldo(regla, soloOscuro ? oscuras : claras)
      if (respaldo) soporte.before(respaldo)

      const respaldoOscuro = soloOscuro ? null : crearRespaldo(regla, oscuras)
      if (respaldoOscuro) {
        // :where() no suma especificidad: la regla con color-mix() que sigue tiene que poder ganarle.
        respaldoOscuro.selector = regla.selectors.map((selector) => `:where(.dark) ${selector}`).join(',')
        soporte.before(respaldoOscuro)
      }
    })
  })

  return raiz.toString()
}

export function coloresDeRespaldo(): Plugin {
  return {
    name: 'colores-de-respaldo',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, archivos) {
      for (const archivo of Object.values(archivos)) {
        if (archivo.type === 'asset' && archivo.fileName.endsWith('.css')) {
          archivo.source = agregarColoresDeRespaldo(archivo.source.toString())
        }
      }
    },
  }
}
