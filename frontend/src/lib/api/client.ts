import axios, { type AxiosInstance } from 'axios'

type CreateApiClientOptions = {
  getToken: () => string | null
  onUnauthorized: () => void
  onPasswordTemporal: () => void
}

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1'

export function createApiClient({ getToken, onUnauthorized, onPasswordTemporal }: CreateApiClientOptions): AxiosInstance {
  const client = axios.create({ baseURL: API_BASE_URL })

  client.interceptors.request.use((config) => {
    const token = getToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  })

  client.interceptors.response.use(
    (response) => response,
    (error) => {
      // Un 401 tardio de una sesion anterior no debe cerrar la que se abrio despues.
      const token = getToken()
      const enviado = error.config?.headers?.Authorization
      const esDeEstaSesion = !token || enviado === `Bearer ${token}`
      if (error.response?.status === 401 && esDeEstaSesion) {
        onUnauthorized()
      }
      if (error.response?.data?.type === 'PasswordChangeRequired' && esDeEstaSesion) {
        onPasswordTemporal()
      }
      return Promise.reject(error)
    },
  )

  return client
}
