import { describe, test, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DatosProfesional } from './DatosProfesional'
import type { ProfesionalDetalle } from '../api/obtenerProfesional'

const profesional: ProfesionalDetalle = {
  id: 'abc-1',
  apellido: 'Perez',
  nombre: 'Sara Gisela',
  dni: '12345678',
  cuil: '20-12345678-9',
  fechaNacimiento: '1980-01-01',
  sexo: 'Femenino',
  estadoCivil: 'Soltera',
  domicilio: 'Calle Falsa 123',
  barrio: 'Centro',
  localidad: 'Tucuman',
  provincia: 'Tucuman',
  codigoPostal: '4000',
  telefono: '3811234567',
  email: 'sara@example.com',
  matricula: 'MP-1234',
  cargo: 'Tec Estadisticas',
  areaOperativa: 'Los Ralos',
  tipoEfector: 'Hospital',
  nivel: 'Tecnico',
  planta: 'PermanenteEfectivo',
  nroExpediente: '123/2020',
  tipo: 'NoAsistencial',
  fechaIngreso: '2015-03-01',
  antiguedadAnios: 11,
  activo: true,
  fechaCreacion: '2026-01-01T00:00:00Z',
  fechaActualizacion: '2026-01-01T00:00:00Z',
  documentos: [],
}

async function desplegarTodo() {
  const user = userEvent.setup()
  for (const seccion of screen.getAllByRole('button')) await user.click(seccion)
}

describe('DatosProfesional', () => {
  test('las secciones arrancan cerradas y cada una se despliega por separado', async () => {
    const user = userEvent.setup()
    render(<DatosProfesional profesional={profesional} />)
    expect(screen.queryByText('12345678')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /datos personales/i }))
    expect(screen.getByText('12345678')).toBeInTheDocument()
    expect(screen.queryByText('3811234567')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /contacto/i }))
    expect(screen.getByText('12345678')).toBeInTheDocument()
    expect(screen.getByText('3811234567')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /datos personales/i }))
    expect(screen.queryByText('12345678')).not.toBeInTheDocument()
  })

  test('muestra identificacion, contacto y cargo', async () => {
    render(<DatosProfesional profesional={profesional} />)
    await desplegarTodo()

    expect(screen.getByText('12345678')).toBeInTheDocument()
    expect(screen.getByText('20-12345678-9')).toBeInTheDocument()
    expect(screen.getByText('Calle Falsa 123')).toBeInTheDocument()
    expect(screen.getByText('sara@example.com')).toBeInTheDocument()
    expect(screen.getByText('3811234567')).toBeInTheDocument()
    expect(screen.getByText('Tec Estadisticas')).toBeInTheDocument()
    expect(screen.getByText('Los Ralos')).toBeInTheDocument()
    expect(screen.getByText('01/03/2015')).toBeInTheDocument()
    expect(screen.getByText('11 años')).toBeInTheDocument()
  })

  test('muestra guion cuando no hay fecha de ingreso cargada', async () => {
    render(<DatosProfesional profesional={{ ...profesional, fechaIngreso: null, antiguedadAnios: null }} />)
    await desplegarTodo()

    expect(screen.getAllByText('-').length).toBeGreaterThan(0)
  })

  test('muestra guion cuando un campo opcional es null', async () => {
    render(<DatosProfesional profesional={{ ...profesional, matricula: null, telefono: null }} />)
    await desplegarTodo()

    expect(screen.getAllByText('-').length).toBeGreaterThan(0)
  })
})
