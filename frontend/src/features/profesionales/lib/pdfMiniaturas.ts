// La version legacy incluye lo que le falta a Chrome 109 (Windows 7).
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

const ESCALA_MINIATURA = 0.3
const RENDERS_EN_PARALELO = 4

async function renderizarMiniatura(documento: PDFDocumentProxy, numeroPagina: number): Promise<string> {
  const pagina = await documento.getPage(numeroPagina)
  const viewport = pagina.getViewport({ scale: ESCALA_MINIATURA })
  const canvas = document.createElement('canvas')
  canvas.width = viewport.width
  canvas.height = viewport.height
  await pagina.render({ canvas, viewport }).promise
  pagina.cleanup()
  return canvas.toDataURL('image/jpeg', 0.8)
}

/**
 * Una miniatura por pagina, en orden. Renderiza de a pocas paginas y libera el PDF al terminar: un
 * legajo escaneado de decenas de paginas agota la memoria de un celular si se procesa todo junto.
 */
export async function generarMiniaturas(archivo: File): Promise<string[]> {
  const carga = pdfjsLib.getDocument({ data: await archivo.arrayBuffer() })
  try {
    const documento = await carga.promise
    const miniaturas = new Array<string>(documento.numPages)
    let siguiente = 1

    const renderizarPendientes = async (): Promise<void> => {
      const pagina = siguiente++
      if (pagina > documento.numPages) return
      miniaturas[pagina - 1] = await renderizarMiniatura(documento, pagina)
      return renderizarPendientes()
    }

    await Promise.all(Array.from({ length: RENDERS_EN_PARALELO }, renderizarPendientes))
    return miniaturas
  } finally {
    await carga.destroy()
  }
}
