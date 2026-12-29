import { describe, test, expect } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { useCursorPagination } from './useCursorPagination'

describe('useCursorPagination', () => {
  test('avanza, vuelve por las paginas visitadas y reinicia', () => {
    const { result } = renderHook(() => useCursorPagination())
    expect(result.current.cursor).toBeUndefined()
    expect(result.current.hayAnterior).toBe(false)

    act(() => result.current.irASiguiente('a'))
    act(() => result.current.irASiguiente('b'))
    expect(result.current.cursor).toBe('b')

    act(() => result.current.irAAnterior())
    expect(result.current.cursor).toBe('a')
    expect(result.current.hayAnterior).toBe(true)

    act(() => result.current.reiniciar())
    expect(result.current.cursor).toBeUndefined()
  })
})
