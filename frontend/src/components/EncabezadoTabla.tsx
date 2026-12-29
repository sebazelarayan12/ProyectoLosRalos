import { TableHead, TableHeader, TableRow } from '@/components/ui/table'

/** Encabezado comun de las tablas de listado. La ultima columna siempre es la de acciones. */
export function EncabezadoTabla({ columnas }: { columnas: string[] }) {
  return (
    <TableHeader>
      <TableRow className="bg-muted/40 hover:bg-muted/40">
        {columnas.map((columna) => (
          <TableHead key={columna}>{columna}</TableHead>
        ))}
        <TableHead>
          <span className="sr-only">Acciones</span>
        </TableHead>
      </TableRow>
    </TableHeader>
  )
}
