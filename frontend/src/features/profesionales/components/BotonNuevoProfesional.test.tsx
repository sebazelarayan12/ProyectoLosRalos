import { describe, test, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { BotonNuevoProfesional } from './BotonNuevoProfesional'

function renderBoton() {
  render(
    <MemoryRouter initialEntries={['/profesionales']}>
      <Routes>
        <Route path="/profesionales" element={<BotonNuevoProfesional />} />
        <Route path="/profesionales/nuevo" element={<p>Pantalla nuevo</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('BotonNuevoProfesional', () => {
  test('en el celular el + muestra la opcion, que lleva a la carga', async () => {
    const user = userEvent.setup()
    renderBoton()
    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Agregar' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Nuevo profesional' }))

    expect(await screen.findByText('Pantalla nuevo')).toBeInTheDocument()
  })

  test('en PC el boton lleva directo a la carga', async () => {
    renderBoton()

    await userEvent.setup().click(screen.getByRole('button', { name: 'Nuevo profesional' }))

    expect(await screen.findByText('Pantalla nuevo')).toBeInTheDocument()
  })
})
