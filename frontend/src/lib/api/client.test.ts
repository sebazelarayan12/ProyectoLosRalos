import { describe, test, expect, vi } from 'vitest'
import MockAdapter from 'axios-mock-adapter'
import { createApiClient } from './client'

describe('createApiClient', () => {
  test('agrega Authorization header con el token cuando hay uno', async () => {
    const client = createApiClient({ getToken: () => 'fake-token', onUnauthorized: vi.fn(), onPasswordTemporal: vi.fn() })
    const mock = new MockAdapter(client)
    mock.onGet('/algo').reply((config) => {
      expect(config.headers?.Authorization).toBe('Bearer fake-token')
      return [200, {}]
    })

    await client.get('/algo')
  })

  test('sin token, no agrega Authorization header', async () => {
    const client = createApiClient({ getToken: () => null, onUnauthorized: vi.fn(), onPasswordTemporal: vi.fn() })
    const mock = new MockAdapter(client)
    mock.onGet('/algo').reply((config) => {
      expect(config.headers?.Authorization).toBeUndefined()
      return [200, {}]
    })

    await client.get('/algo')
  })

  test('respuesta 401 dispara onUnauthorized', async () => {
    const onUnauthorized = vi.fn()
    const client = createApiClient({ getToken: () => 'fake-token', onUnauthorized, onPasswordTemporal: vi.fn() })
    const mock = new MockAdapter(client)
    mock.onGet('/protegido').reply(401)

    await expect(client.get('/protegido')).rejects.toBeDefined()
    expect(onUnauthorized).toHaveBeenCalledOnce()
  })

  test('un 403 por password temporal avisa sin cerrar la sesion; otro 403 no', async () => {
    const onUnauthorized = vi.fn()
    const onPasswordTemporal = vi.fn()
    const client = createApiClient({ getToken: () => 'fake-token', onUnauthorized, onPasswordTemporal })
    const mock = new MockAdapter(client)
    mock.onGet('/sin-permiso').reply(403)
    mock.onGet('/protegido').reply(403, { type: 'PasswordChangeRequired' })

    await expect(client.get('/sin-permiso')).rejects.toBeDefined()
    expect(onPasswordTemporal).not.toHaveBeenCalled()

    await expect(client.get('/protegido')).rejects.toBeDefined()
    expect(onPasswordTemporal).toHaveBeenCalledOnce()
    expect(onUnauthorized).not.toHaveBeenCalled()
  })

  test('un 401 de un request con un token anterior no cierra la sesion actual', async () => {
    const onUnauthorized = vi.fn()
    let token = 'token-viejo'
    const client = createApiClient({ getToken: () => token, onUnauthorized, onPasswordTemporal: vi.fn() })
    const mock = new MockAdapter(client)
    mock.onGet('/protegido').reply(() => {
      token = 'token-nuevo'
      return [401]
    })

    await expect(client.get('/protegido')).rejects.toBeDefined()

    expect(onUnauthorized).not.toHaveBeenCalled()
  })
})
