import { useReducer, useState } from 'react'
import { toast } from 'sonner'
import { validarTamanio } from '@/lib/archivos'
import { segmentacionReducer, SEGMENTACION_VACIA } from '../lib/segmentacion'

// Mismo limite que Storage:MaxLoteFileSizeBytes en la API.
const MAXIMO_MB = 30

/** PDF combinado elegido, sus miniaturas y el armado de segmentos. */
export function useLegajoCombinado() {
  const [archivo, setArchivo] = useState<File | null>(null)
  const [cargando, setCargando] = useState(false)
  const [segmentacion, dispatch] = useReducer(segmentacionReducer, SEGMENTACION_VACIA)

  const reiniciar = () => {
    setArchivo(null)
    dispatch({ tipo: 'reiniciar' })
  }

  const cargarArchivo = async (nuevo: File) => {
    const errorTamanio = validarTamanio(nuevo, MAXIMO_MB)
    if (errorTamanio) {
      toast.error(errorTamanio)
      return
    }
    reiniciar()
    setCargando(true)
    try {
      // pdfjs pesa mas que el resto de la app: se descarga recien al elegir un PDF.
      const lector = await import('../lib/pdfMiniaturas').catch(() => null)
      if (!lector) {
        toast.error('No se pudo cargar el lector de PDF. Recarga la pagina e intenta de nuevo')
        return
      }
      const miniaturas = await lector.generarMiniaturas(nuevo)
      dispatch({ tipo: 'cargar', miniaturas })
      setArchivo(nuevo)
    } catch {
      toast.error('No se pudo leer el PDF. Verifica que el archivo no este danado')
    } finally {
      setCargando(false)
    }
  }

  return { archivo, cargando, segmentacion, dispatch, cargarArchivo, reiniciar }
}
