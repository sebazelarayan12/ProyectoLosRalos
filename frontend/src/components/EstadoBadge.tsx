import { Badge } from '@/components/ui/badge'

export function EstadoBadge({ activo }: { activo: boolean }) {
  return activo ? (
    <Badge className="gap-1.5 border-success/30 bg-success/10 font-normal text-success">
      <span className="size-1.5 rounded-full bg-success" />
      Activo
    </Badge>
  ) : (
    <Badge variant="outline" className="gap-1.5 font-normal text-muted-foreground">
      <span className="size-1.5 rounded-full bg-muted-foreground" />
      Inactivo
    </Badge>
  )
}
