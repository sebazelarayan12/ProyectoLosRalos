/** Forma comun de los listados paginados por cursor de la API. */
export type PaginatedResponse<T> = {
  items: T[]
  porPagina: number
  hasNextPage: boolean
  cursor: string | null
}
