import { lazy, Suspense, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { FileStack } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { extraerStatusError } from '@/lib/extraerMensajeError'
import { useAuth } from '@/features/auth/context/AuthContext'
import { puedeEscribir } from '@/features/auth/lib/roles'
import { useProfesionalDetalle } from '../hooks/useProfesionalDetalle'
import { PerfilTopbar } from '../components/PerfilTopbar'
import { DatosProfesional } from '../components/DatosProfesional'
import { GridDocumentos } from '../components/GridDocumentos'
import { VisorDocumentoModal } from '../components/VisorDocumentoModal'
import { SubirDocumentoDropzone } from '../components/SubirDocumentoDropzone'
import type { DocumentoResumen } from '../api/obtenerProfesional'

const SubirLegajoCombinadoModal = lazy(() =>
  import('../components/SubirLegajoCombinadoModal').then((m) => ({ default: m.SubirLegajoCombinadoModal })),
)

export function PerfilProfesionalPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { usuario } = useAuth()
  const { data: profesional, isLoading, error } = useProfesionalDetalle(id!)
  const [documentoVisor, setDocumentoVisor] = useState<DocumentoResumen | null>(null)
  const [modalLegajoAbierto, setModalLegajoAbierto] = useState(false)
  const conEscritura = puedeEscribir(usuario?.rol)
  const invalidarProfesional = () => queryClient.invalidateQueries({ queryKey: ['profesional', id] })

  if (isLoading) {
    return (
      <div className="p-4">
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (extraerStatusError(error) === 404) {
    return <p className="p-4">Profesional no encontrado</p>
  }

  if (!profesional) {
    return <p className="p-4">No se pudo cargar el profesional</p>
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <PerfilTopbar
        id={id!}
        apellido={profesional.apellido}
        nombre={profesional.nombre}
        nroExpediente={profesional.nroExpediente}
        puedeEscribir={conEscritura}
        onEditar={() => navigate(`/profesionales/${id}/editar`)}
        tipo={profesional.tipo}
        activo={profesional.activo}
      />

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-[minmax(0,340px)_minmax(0,1fr)] md:gap-6">
        <DatosProfesional profesional={profesional} />
        <div className="flex flex-col gap-4">
          {conEscritura ? (
            <>
              <SubirDocumentoDropzone profesionalId={id!} onSubido={invalidarProfesional} />
              <Button type="button" variant="outline" onClick={() => setModalLegajoAbierto(true)}>
                <FileStack />
                Subir legajo combinado (PDF)
              </Button>
            </>
          ) : null}
          <GridDocumentos documentos={profesional.documentos} onVerDocumento={setDocumentoVisor} />
        </div>
      </div>

      <VisorDocumentoModal
        documento={documentoVisor}
        open={documentoVisor !== null}
        onOpenChange={(open) => {
          if (!open) setDocumentoVisor(null)
        }}
        puedeEscribir={conEscritura}
        onEliminado={invalidarProfesional}
      />

      {modalLegajoAbierto ? (
        <Suspense fallback={null}>
          <SubirLegajoCombinadoModal
            profesionalId={id!}
            open
            onOpenChange={setModalLegajoAbierto}
            onSubido={invalidarProfesional}
          />
        </Suspense>
      ) : null}
    </div>
  )
}
