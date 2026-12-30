import { describe, test, expect, vi } from 'vitest'
import type { AxiosInstance } from 'axios'
import { resetearPassword } from './resetearPassword'

describe('resetearPassword', () => {
  test('hace POST a /usuarios/{id}/reset-password y devuelve la password temporal', async () => {
    const client = { post: vi.fn().mockResolvedValue({ data: { passwordTemporal: 'Temporal2345' } }) } as unknown as AxiosInstance

    const password = await resetearPassword(client, 'u1')

    expect(client.post).toHaveBeenCalledWith('/usuarios/u1/reset-password')
    expect(password).toBe('Temporal2345')
  })
})
