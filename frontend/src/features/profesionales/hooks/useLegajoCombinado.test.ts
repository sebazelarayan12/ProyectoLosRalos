import { act, renderHook } from '@testing-library/react'
import { toast } from 'sonner'
import { expect, test, vi } from 'vitest'
import { useLegajoCombinado } from './useLegajoCombinado'

vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))

// Simula un chunk que no se pudo descargar: sin conexion o tras publicar una version nueva.
vi.mock('../lib/pdfMiniaturas', () => {
  throw new Error('Failed to fetch dynamically imported module')
})

test('si no se puede descargar el lector de PDF, no culpa al archivo', async () => {
  const { result } = renderHook(() => useLegajoCombinado())

  await act(() => result.current.cargarArchivo(new File(['x'], 'legajo.pdf', { type: 'application/pdf' })))

  expect(toast.error).toHaveBeenCalledWith('No se pudo cargar el lector de PDF. Recarga la pagina e intenta de nuevo')
  expect(result.current.cargando).toBe(false)
  expect(result.current.archivo).toBeNull()
})
