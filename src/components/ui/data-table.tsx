import { flexRender, getCoreRowModel, useReactTable, type ColumnDef, type TableMeta } from '@tanstack/react-table'
import { ChevronRightIcon } from 'lucide-react'

import { cn } from '@/lib/utils'
import { TableRowsSkeleton } from '@/components/ui/loading-skeletons'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

type DataTableProps<TData, TValue> = Readonly<{
  columns: ColumnDef<TData, TValue>[]
  data: readonly TData[]
  getRowId?: (row: TData) => string
  emptyMessage?: string
  // Clases del contenedor (ej. altura máxima con scroll interno).
  className?: string
  // Hace clicable toda la fila (el control interactivo de la fila debe frenar la propagación).
  onRowClick?: (row: TData) => void
  // Indica la acción cuando la fila cambia un valor en lugar de abrir un detalle.
  rowActionLabel?: string
  // Muestra filas de carga (Skeleton) en vez de los datos mientras se consultan.
  loading?: boolean
  // Filas más bajas, para listas largas.
  dense?: boolean
  // Estado compartido con las celdas (table.options.meta). Permite que `columns` sea estable:
  // si cambiaran en cada render, React remontaría las celdas y se perdería el foco del teclado.
  meta?: TableMeta<TData>
}>

// Data Table de shadcn/ui (TanStack Table): tabla declarativa a partir de la definición de columnas.
export function DataTable<TData, TValue>({ columns, data, getRowId, emptyMessage = 'Sin resultados.', className, onRowClick, rowActionLabel, loading = false, dense, meta }: DataTableProps<TData, TValue>) {
  const table = useReactTable({ data: data as TData[], columns, getCoreRowModel: getCoreRowModel(), getRowId, meta })

  return (
    <div className={cn('max-md:overflow-visible', className)} data-tour="page-table">
      <Table stacked>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <TableHead key={header.id}>{header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}</TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRowsSkeleton columns={columns.length} rows={4} />
          ) : table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                className={cn(onRowClick && 'cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring')}
                tabIndex={onRowClick ? 0 : undefined}
                onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                onKeyDown={onRowClick ? (event) => {
                  // Solo cuando el foco está en la fila, no en un control interno.
                  if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                    event.preventDefault()
                    onRowClick(row.original)
                  }
                } : undefined}
              >
                {row.getVisibleCells().map((cell, index, cells) => (
                  <TableCell key={cell.id} className={cn('whitespace-normal', dense && 'py-2')}>
                    {onRowClick && index === cells.length - 1 ? <div className="flex flex-wrap items-center justify-between gap-2">{flexRender(cell.column.columnDef.cell, cell.getContext())}{rowActionLabel ? <span className="text-xs text-muted-foreground">{rowActionLabel}</span> : <ChevronRightIcon data-row-indicator="" aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />}</div> : flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">{emptyMessage}</TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}
