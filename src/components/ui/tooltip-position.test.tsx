import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('radix-ui', async () => {
  const React = await import('react')
  return { Tooltip: {
    Provider: ({ children }: React.PropsWithChildren) => children,
    Root: ({ children }: React.PropsWithChildren) => children,
    Trigger: ({ children, asChild: _asChild, ...props }: React.PropsWithChildren<Record<string, unknown>>) => React.cloneElement(children as React.ReactElement<Record<string, unknown>>, props),
    Portal: ({ children }: React.PropsWithChildren) => children,
    Content: ({ children, align, alignOffset, sideOffset }: React.PropsWithChildren<{ align?: string; alignOffset?: number; sideOffset?: number }>) => <div role="tooltip" data-align={align} data-offset={alignOffset} data-gap={sideOffset}>{children}</div>,
    Arrow: () => null,
  } }
})

import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip'

describe('Posición de tooltips', () => {
  it('ancla elementos anchos cerca del puntero y vuelve al inicio al enfocar con teclado', () => {
    render(<Tooltip followPointer><TooltipTrigger asChild><button>Fila</button></TooltipTrigger><TooltipContent>Abrir fila</TooltipContent></Tooltip>)
    const trigger = screen.getByRole('button', { name: 'Fila' })
    vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({ left: 100, top: 30, right: 900, bottom: 80, width: 800, height: 50, x: 100, y: 30, toJSON: () => ({}) })
    fireEvent.pointerMove(trigger, { clientX: 230, clientY: 55, pointerType: 'mouse' })
    expect(screen.getByRole('tooltip')).toHaveAttribute('data-offset', '130')
    expect(screen.getByRole('tooltip')).toHaveAttribute('data-align', 'start')
    expect(screen.getByRole('tooltip')).toHaveAttribute('data-gap', '8')
    fireEvent.focus(trigger)
    expect(screen.getByRole('tooltip')).toHaveAttribute('data-offset', '8')
  })
})
