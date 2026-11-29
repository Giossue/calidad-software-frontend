import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { api, type MonitoringLog } from '@/lib/api'
import { MonitoringPage } from './monitoring-page'

const log: MonitoringLog = {
  id: 1,
  type: 'warning',
  action: 'deleted',
  message: 'Tema «Guía 1» eliminado',
  affected_table: 'tema',
  affected_record_id: 42,
  user: 'Ana Pérez',
  ip: '127.0.0.1',
  http_status: 200,
  context: { data: { nombre: 'Guía 1' } },
  occurred_at: '2026-11-20T15:30:00Z',
}
const meta = { current_page: 1, last_page: 1, per_page: 15, total: 1, from: 1, to: 1, active_count: 0, inactive_count: 0 }

beforeEach(() => {
  vi.spyOn(api, 'listMonitoringLogs').mockResolvedValue({ data: [log], meta })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('Monitoreo', () => {
  it('lista los registros con su tipo, mensaje y fecha', async () => {
    render(<MemoryRouter><MonitoringPage /></MemoryRouter>)

    const row = await screen.findByRole('row', { name: /Tema «Guía 1» eliminado/ })
    expect(within(row).getByText('Advertencia')).toBeInTheDocument()
    expect(within(row).getByText(/Ana Pérez/)).toBeInTheDocument()
  })

  it('filtra por tipo', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><MonitoringPage /></MemoryRouter>)
    await screen.findByRole('row', { name: /Tema «Guía 1» eliminado/ })

    await user.click(screen.getByRole('combobox', { name: 'Filtrar por Tipo' }))
    await user.click(screen.getByRole('option', { name: 'Advertencia' }))

    expect(api.listMonitoringLogs).toHaveBeenLastCalledWith(expect.objectContaining({ type: 'warning' }))
  })

  it('abre el detalle del registro en su propia pantalla, con el contexto en un acordeón plegable', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })

    render(<MemoryRouter><MonitoringPage /></MemoryRouter>)
    await user.click(await screen.findByRole('row', { name: /Tema «Guía 1» eliminado/ }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Registro #1' })).toBeInTheDocument()
    expect(screen.getByText('tema #42')).toBeInTheDocument()
    const toggle = screen.getByRole('button', { name: /Contexto adicional/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText(/"nombre": "Guía 1"/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Copiar' }))
    expect(writeText).toHaveBeenCalledWith(JSON.stringify(log.context, null, 2))

    // El contexto se puede colapsar y volver a expandir.
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText(/"nombre": "Guía 1"/)).not.toBeInTheDocument()
    await user.click(toggle)
    expect(screen.getByText(/"nombre": "Guía 1"/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Volver a monitoreo' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Monitoreo' })).toBeInTheDocument()
  })
})
