import { describe, test, expect } from 'vitest'
import { debeReintentar } from './queryClient'

const conStatus = (status: number) => ({ response: { status } })

describe('debeReintentar', () => {
  test.each([400, 401, 403, 404, 429])('no reintenta un %i: repetir el request no lo arregla', (status) => {
    expect(debeReintentar(0, conStatus(status))).toBe(false)
  })

  test('reintenta errores de servidor y de red hasta 2 veces', () => {
    expect(debeReintentar(0, conStatus(503))).toBe(true)
    expect(debeReintentar(1, new Error('Network Error'))).toBe(true)
    expect(debeReintentar(2, new Error('Network Error'))).toBe(false)
  })
})
