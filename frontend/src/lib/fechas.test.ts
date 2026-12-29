import { describe, test, expect } from 'vitest'
import { formatearFechaSinHora } from './fechas'

describe('formatearFechaSinHora', () => {
  test('no corre el dia por zona horaria', () => {
    expect(formatearFechaSinHora('1980-01-01')).toBe('01/01/1980')
  })
})
