import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EstadoVacio } from '@/components/EstadoVacio'
import { ListadoPaginado } from '@/components/ListadoPaginado'
import { useCursorPagination } from '@/hooks/useCursorPagination'
import { useUsuarios } from '../hooks/useUsuarios'
import { TablaUsuarios } from '../components/TablaUsuarios'
import { EditarUsuarioDialog } from '../components/EditarUsuarioDialog'
import { ResetPasswordDialog } from '../components/ResetPasswordDialog'
import type { Usuario } from '../api/buscarUsuarios'

export function GestionUsuariosPage() {
  const navigate = useNavigate()
  const paginacion = useCursorPagination()
  const [usuarioAEditar, setUsuarioAEditar] = useState<Usuario | null>(null)
  const [usuarioAResetear, setUsuarioAResetear] = useState<Usuario | null>(null)

  const consulta = useUsuarios({ cursor: paginacion.cursor, porPagina: 20 })

  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-xl font-semibold sm:text-2xl">Gestion de usuarios</h1>
          <p className="mt-0.5 text-xs text-muted-foreground">Cuentas con acceso al sistema de legajos</p>
        </div>
        <Button onClick={() => navigate('/usuarios/nuevo')}>
          <Plus />
          Nuevo usuario
        </Button>
      </div>

      <ListadoPaginado
        consulta={consulta}
        paginacion={paginacion}
        mensajeError="No se pudieron cargar los usuarios"
        vacio={<EstadoVacio icono={Users} titulo="No hay usuarios cargados" />}
      >
        {(items) => (
          <TablaUsuarios
            usuarios={items}
            onEditar={setUsuarioAEditar}
            onResetearPassword={setUsuarioAResetear}
          />
        )}
      </ListadoPaginado>

      <EditarUsuarioDialog
        usuario={usuarioAEditar}
        open={usuarioAEditar !== null}
        onOpenChange={(open) => !open && setUsuarioAEditar(null)}
      />
      <ResetPasswordDialog
        usuario={usuarioAResetear}
        open={usuarioAResetear !== null}
        onOpenChange={(open) => !open && setUsuarioAResetear(null)}
      />
    </div>
  )
}
