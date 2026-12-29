import postcss, { type Rule } from 'postcss'
import type { Plugin } from 'vite'

const COLOR_CON_TRANSPARENCIA = /^color-mix\(in \w+,\s*var\((--[\w-]+)\)\s+([\d.]+)%,\s*transparent\)$/

function hexARgba(hex: string, opacidad: number) {
  const digitos = hex.length <= 5 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1)
  const [r, g, b, a = 255] = digitos.match(/../g)!.map((par) => parseInt(par, 16))
  return `rgba(${r},${g},${b},${Number(((a / 255) * opacidad).toFixed(3))})`
}

/**
 * Tailwind resuelve `bg-destructive/10` con color-mix(), que Chrome 109 (el ultimo en Windows 7) no
 * entiende: ahi usa el color pleno y el texto encima queda ilegible. Antes de cada color-mix() se agrega
 * el rgba() equivalente. Los navegadores modernos siguen usando color-mix().
 */
export function agregarColoresDeRespaldo(css: string) {
  const raiz = postcss.parse(css)

  const variables = new Map<string, string>()
  raiz.each((nodo) => {
    if (nodo.type !== 'rule' && nodo.type !== 'atrule') return
    nodo.walkDecls(/^--/, (decl) => {
      const regla = decl.parent as Rule
      const esValorBase = regla.selector?.split(',').includes(':root') && !decl.value.includes('(')
      if (esValorBase && /^#[\da-f]{3,8}$/i.test(decl.value)) variables.set(decl.prop, decl.value)
    })
  })

  raiz.walkAtRules('supports', (soporte) => {
    if (!soporte.params.includes('color-mix')) return
    soporte.each((regla) => {
      if (regla.type !== 'rule') return
      const respaldo = regla.clone({ nodes: [] })
      regla.each((decl) => {
        if (decl.type !== 'decl') return
        const [, variable, porcentaje] = COLOR_CON_TRANSPARENCIA.exec(decl.value) ?? []
        const hex = variable && variables.get(variable)
        if (hex) respaldo.append(decl.clone({ value: hexARgba(hex, Number(porcentaje) / 100) }))
      })
      if (respaldo.nodes.length > 0) soporte.before(respaldo)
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
