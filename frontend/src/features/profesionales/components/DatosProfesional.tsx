import { Briefcase, Phone, User } from 'lucide-react'
import { Accordion } from '@/components/ui/accordion'
import { formatearFechaSinHora } from '@/lib/fechas'
import { etiquetaDe, OPCIONES_PLANTA } from '../lib/opciones'
import { SeccionAcordeon } from './SeccionAcordeon'
import type { ProfesionalDetalle } from '../api/obtenerProfesional'

type DatosProfesionalProps = {
  profesional: ProfesionalDetalle
}

function Campo({ label, valor, mono }: { label: string; valor: string | null; mono?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={mono ? 'text-sm tabular-nums' : 'text-sm'}>{valor ?? '-'}</span>
    </div>
  )
}

export function DatosProfesional({ profesional }: DatosProfesionalProps) {
  return (
    <Accordion type="multiple" className="gap-4">
      <SeccionAcordeon icon={User} titulo="Datos personales" subtitulo="Identificacion del profesional" value="personales">
        <div className="flex flex-col gap-2.5">
          <Campo label="DNI" valor={profesional.dni} mono />
          <Campo label="CUIL" valor={profesional.cuil} mono />
          <Campo label="Matricula" valor={profesional.matricula} mono />
          <Campo label="Fecha de nacimiento" valor={formatearFechaSinHora(profesional.fechaNacimiento)} />
          <Campo label="Sexo" valor={profesional.sexo} />
          <Campo label="Estado civil" valor={profesional.estadoCivil} />
        </div>
      </SeccionAcordeon>

      <SeccionAcordeon icon={Phone} titulo="Contacto" subtitulo="Telefono, correo y domicilio" value="contacto">
        <div className="flex flex-col gap-2.5">
          <Campo label="Telefono" valor={profesional.telefono} mono />
          <Campo label="Domicilio" valor={profesional.domicilio} />
          <Campo label="Barrio" valor={profesional.barrio} />
          <Campo label="Localidad" valor={profesional.localidad} />
          <Campo label="Provincia" valor={profesional.provincia} />
          <Campo label="Codigo postal" valor={profesional.codigoPostal} />
          <Campo label="Email" valor={profesional.email} />
        </div>
      </SeccionAcordeon>

      <SeccionAcordeon icon={Briefcase} titulo="Cargo" subtitulo="Area, planta y antiguedad" value="cargo">
        <div className="flex flex-col gap-2.5">
          <Campo label="Cargo" valor={profesional.cargo} />
          <Campo label="Area operativa" valor={profesional.areaOperativa} />
          <Campo label="Tipo de efector" valor={profesional.tipoEfector} />
          <Campo label="Nivel" valor={profesional.nivel} />
          <Campo label="Planta" valor={profesional.planta && etiquetaDe(OPCIONES_PLANTA, profesional.planta)} />
          <Campo
            label="Fecha de ingreso"
            valor={profesional.fechaIngreso && formatearFechaSinHora(profesional.fechaIngreso)}
          />
          <Campo
            label="Antiguedad"
            valor={
              profesional.antiguedadAnios === null
                ? null
                : `${profesional.antiguedadAnios} ${profesional.antiguedadAnios === 1 ? 'año' : 'años'}`
            }
          />
        </div>
      </SeccionAcordeon>
    </Accordion>
  )
}
