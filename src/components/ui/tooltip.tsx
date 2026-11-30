import * as React from "react"
import { Tooltip as TooltipPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

function TooltipProvider({
  delayDuration = 0,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delayDuration={delayDuration}
      {...props}
    />
  )
}

const PointerTooltipContext = React.createContext<{ follow: boolean; point: { x: number; y: number } | null; setPoint: (point: { x: number; y: number } | null) => void }>({ follow: false, point: null, setPoint: () => {} })

function Tooltip({
  followPointer = false,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Root> & { followPointer?: boolean }) {
  const [point, setPoint] = React.useState<{ x: number; y: number } | null>(null)
  return (
    <PointerTooltipContext.Provider value={{ follow: followPointer, point, setPoint }}>
      <TooltipProvider>
        <TooltipPrimitive.Root data-slot="tooltip" {...props} />
      </TooltipProvider>
    </PointerTooltipContext.Provider>
  )
}

// Marca a los hijos de un TooltipTrigger: un botón de solo icono que ya tiene tooltip
// no crea otro propio (ver Button).
const InsideTooltipContext = React.createContext(false)

function useInsideTooltip() {
  return React.useContext(InsideTooltipContext)
}

function TooltipTrigger({
  onPointerMove,
  onFocus,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  const { follow, setPoint } = React.useContext(PointerTooltipContext)
  return (
    <InsideTooltipContext.Provider value={true}>
      <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props}
        onPointerMove={(event) => {
          if (follow && event.pointerType !== 'touch') {
            const rect = event.currentTarget.getBoundingClientRect()
            setPoint({ x: event.clientX - rect.left, y: event.clientY - rect.top })
          }
          onPointerMove?.(event)
        }}
        onFocus={(event) => { if (follow && event.target === event.currentTarget) setPoint(null); onFocus?.(event) }}
      />
    </InsideTooltipContext.Provider>
  )
}

function TooltipContent({
  className,
  sideOffset = 8,
  children,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content>) {
  const { follow, point } = React.useContext(PointerTooltipContext)
  const side = props.side ?? 'top'
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        sideOffset={sideOffset}
        {...(follow ? { align: 'start' as const, alignOffset: point ? (side === 'left' || side === 'right' ? point.y : point.x) : 8 } : {})}
        className={cn(
          "z-50 w-fit max-w-[min(20rem,calc(100vw-2rem))] break-words origin-(--radix-tooltip-content-transform-origin) animate-in rounded-md bg-foreground px-3 py-1.5 text-xs text-balance text-background fade-in-0 zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
          className
        )}
        {...props}
      >
        {children}
        <TooltipPrimitive.Arrow className="z-50 size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-[2px] bg-foreground fill-foreground" />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider, useInsideTooltip }
