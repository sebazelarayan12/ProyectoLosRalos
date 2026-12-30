import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { api } from '@/lib/api'
import { extraerMensajeError } from '@/lib/extraerMensajeError'
import { PasswordTemporal } from '../components/PasswordTemporal'
import { UsuarioForm } from '../components/UsuarioForm'
import { crearUsuario, type CrearUsuarioPayload, type UsuarioCreado } from '../api/crearUsuario'

export function CrearUsuarioPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [creado, setCreado] = useState<UsuarioCreado | null>(null)
  const volverALaLista = () => navigate('/usuarios')

  const handleSubmit = async (payload: CrearUsuarioPayload) => {
    try {
      const usuario = await crearUsuario(api, payload)
      queryClient.invalidateQueries({ queryKey: ['usuarios'] })
      setCreado(usuario)
    } catch (error) {
      toast.error(extraerMensajeError(error, 'No se pudo crear el usuario'))
    }
  }

  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4 p-4">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link to="/usuarios" className="hover:text-foreground hover:underline">
            Gestion de usuarios
          </Link>
          <ChevronRight className="size-3.5 opacity-50" />
          <span className="font-medium text-foreground">Nuevo usuario</span>
        </div>
        <h1 className="font-heading text-xl font-semibold sm:text-2xl">Nuevo usuario</h1>
        <p className="text-sm text-muted-foreground">Al crearlo se genera una contraseña temporal para que se la pases.</p>
      </div>
      <UsuarioForm onSubmit={handleSubmit} />
      {creado ? (
        <Dialog open onOpenChange={volverALaLista}>
          <DialogContent aria-describedby={undefined} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader>
              <DialogTitle>Usuario creado</DialogTitle>
            </DialogHeader>
            <PasswordTemporal nombre={creado.nombre} password={creado.passwordTemporal} />
            <DialogFooter>
              <Button onClick={volverALaLista}>Listo</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  )
}
