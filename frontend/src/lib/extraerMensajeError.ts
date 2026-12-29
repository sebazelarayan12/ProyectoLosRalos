type ErrorDeApi = { response?: { status?: number; data?: { message?: string } } }

export function extraerMensajeError(error: unknown, fallback: string): string {
  return (error as ErrorDeApi | null)?.response?.data?.message ?? fallback
}

/** Status HTTP de un error de la API. undefined si el servidor no llego a responder. */
export function extraerStatusError(error: unknown): number | undefined {
  return (error as ErrorDeApi | null)?.response?.status
}
