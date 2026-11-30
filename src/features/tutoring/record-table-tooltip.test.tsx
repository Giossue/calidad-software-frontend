import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { RecordTable } from './tutoring-shared'

describe('Información de filas', () => {
  it('muestra la indicación con el tooltip compartido al enfocar y permite abrir la fila', async () => {
    const user = userEvent.setup()
    const open = vi.fn()
    render(<RecordTable rows={[{ id: 1, name: 'Matemática' }]} columns={[{ label: 'Asignatura', render: (row) => row.name }]} loading={false} empty={null} onRowClick={open} rowTitle={(row) => `Abrir ${row.name}`} />)
    const row = screen.getByRole('row', { name: /Abrir Matemática/ })
    expect(row).not.toHaveAttribute('title')
    expect(row.querySelector('[data-row-indicator]')).toBeInTheDocument()
    row.focus()
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Abrir Matemática')
    await user.keyboard('{Enter}')
    expect(open).toHaveBeenCalledOnce()
  })

  it('no muestra una indicación ni permite abrir filas sin acción disponible', async () => {
    const open = vi.fn()
    render(<RecordTable rows={[{ id: 1, name: 'Sin contenido' }]} columns={[{ label: 'Informe', render: (row) => row.name }]} loading={false} empty={null} onRowClick={open} rowTitle={() => ''} />)
    const row = screen.getByRole('row', { name: 'Sin contenido' })
    expect(row.querySelector('[data-row-indicator]')).not.toBeInTheDocument()
    expect(row).not.toHaveAttribute('tabindex')
    await userEvent.click(row)
    expect(open).not.toHaveBeenCalled()
  })
})
