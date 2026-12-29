const BYTES_POR_MB = 1024 * 1024

/** Mensaje de error si el archivo supera el maximo que acepta la API, o null si entra. */
export function validarTamanio(archivo: File, maximoMb: number): string | null {
  return archivo.size > maximoMb * BYTES_POR_MB ? `El archivo supera el maximo de ${maximoMb} MB` : null
}

export function formatearTamanio(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < BYTES_POR_MB) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / BYTES_POR_MB).toFixed(1)} MB`
}
