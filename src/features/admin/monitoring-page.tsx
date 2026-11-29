import { useCallback, useId, useState, type ComponentProps, type ReactNode } from 'react'
import { ArrowLeftIcon, ChevronDownIcon, CopyIcon, FileJsonIcon, ShieldAlertIcon } from 'lucide-react'
import { toast } from '@/lib/toast'

import { AdminListSkeleton } from '@/components/admin/admin-skeletons'
import { AdminSectionHeader } from '@/components/admin/admin-section-header'
import { CatalogPagination } from '@/components/admin/catalog-pagination'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DetailPageSkeleton } from '@/components/ui/loading-skeletons'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { ErrorNotice } from '@/components/ui/error-notice'
import { RefreshButton } from '@/components/ui/refresh-button'
import { useDetailParam } from '@/hooks/use-detail-param'
import { usePaginatedCatalog } from '@/hooks/use-paginated-catalog'
import { api, type MonitoringLog, type MonitoringLogType } from '@/lib/api'
import { cn } from '@/lib/utils'
import { FilterBar } from '@/features/tutoring/filter-bar'
import { RecordTable } from '@/features/tutoring/tutoring-shared'

type BadgeVariant = ComponentProps<typeof Badge>['variant']

const TYPE_BADGE: Record<MonitoringLogType, BadgeVariant> = {
  info: 'secondary',
  warning: 'warning',
  error: 'danger',
}

const TYPE_LABEL: Record<MonitoringLogType, string> = {
  info: 'Información',
  warning: 'Advertencia',
  error: 'Error',
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

/** Un status HTTP 4xx/5xx avisa de un problema; el resto es solo información. */
function statusVariant(status: number): BadgeVariant {
  if (status >= 500) return 'danger'
  if (status >= 400) return 'warning'
  return 'secondary'
}

function TypeBadge({ type }: Readonly<{ type: MonitoringLogType }>) {
  return <Badge variant={TYPE_BADGE[type]}>{TYPE_LABEL[type]}</Badge>
}

export function MonitoringPage() {
  const [typeFilter, setTypeFilter] = useState<'' | MonitoringLogType>('')
  const fetchLogs = useCallback(
    (page: number, search: string) => api.listMonitoringLogs({ page, search, type: typeFilter || undefined }),
    [typeFilter],
  )
  const {
    data: logs,
    meta,
    page,
    setPage,
    searchInput,
    setSearchInput,
    isInitialLoading,
    isFetching,
    error: pageError,
    reload,
  } = usePaginatedCatalog(fetchLogs, typeFilter)

  // El registro abierto vive en la URL (?monitoreo=<id>) para que "Atrás" vuelva a la lista.
  const detail = useDetailParam('monitoreo')
  const [openedLog, setOpenedLog] = useState<MonitoringLog | null>(null)
  const detailLog = detail.id === null
    ? null
    : (openedLog?.id === detail.id ? openedLog : null) ?? logs.find((log) => log.id === detail.id) ?? null

  function openLog(log: MonitoringLog) {
    setOpenedLog(log)
    detail.open(log.id)
  }

  const hasFilters = searchInput.trim() !== '' || typeFilter !== ''
  const logNotFound = detail.id !== null && !detailLog && !isFetching && !isInitialLoading

  if (isInitialLoading) {
    return <AdminListSkeleton label="Cargando bitácora de monitoreo" headers={['Tipo', 'Registro', 'Fecha']} />
  }

  if (detailLog) {
    return <MonitoringLogDetail log={detailLog} onBack={detail.close} />
  }

  if (detail.id !== null) {
    return logNotFound ? (
      <div className="flex flex-col items-start gap-4">
        <p className="text-sm text-muted-foreground">No encontramos este registro en la lista.</p>
        <Button type="button" variant="secondary" onClick={detail.close}>Volver a monitoreo</Button>
      </div>
    ) : <DetailPageSkeleton label="Cargando registro" />
  }

  return (
    <section className="flex flex-col gap-6" aria-labelledby="monitoring-title">
      <AdminSectionHeader
        title="Monitoreo"
        titleId="monitoring-title"
        description="Registro de creaciones, ediciones, eliminaciones e inicios de sesión en todo el sistema."
        actions={<RefreshButton onClick={() => void reload()} loading={isFetching} />}
      />

      <ErrorNotice title="No se pudo cargar el monitoreo" message={pageError} retry={reload} />

      <div className="flex flex-col gap-4">
        <FilterBar
          id="monitoring"
          search={searchInput}
          onSearch={setSearchInput}
          searchLabel="Buscar en el monitoreo"
          searchPlaceholder="Mensaje, usuario o dirección IP…"
          filters={[
            {
              id: 'type',
              label: 'Tipo',
              value: typeFilter,
              onChange: (value) => setTypeFilter(value as '' | MonitoringLogType),
              allLabel: 'Todos los tipos',
              options: [
                { value: 'info', label: TYPE_LABEL.info },
                { value: 'warning', label: TYPE_LABEL.warning },
                { value: 'error', label: TYPE_LABEL.error },
              ],
            },
          ]}
          onClear={() => { setSearchInput(''); setTypeFilter('') }}
        />

        <RecordTable
          rows={logs}
          loading={isInitialLoading}
          onRowClick={openLog}
          rowTitle={(log) => `Abrir registro #${log.id}`}
          empty={
            <Empty className="border border-dashed">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ShieldAlertIcon />
                </EmptyMedia>
                <EmptyTitle>{hasFilters ? 'Ningún registro coincide' : 'Sin registros todavía'}</EmptyTitle>
                <EmptyDescription>
                  {hasFilters ? 'Prueba con otra búsqueda o quita el filtro de tipo.' : 'Las acciones del sistema irán quedando registradas aquí.'}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          }
          columns={[
            { label: 'Tipo', render: (log) => <TypeBadge type={log.type} /> },
            {
              label: 'Registro',
              render: (log) => (
                <div className="flex min-w-0 flex-col gap-0.5 leading-tight">
                  <span className="font-medium">{log.message}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {log.user ?? 'Sistema'}{log.ip && ` · ${log.ip}`}
                  </span>
                </div>
              ),
            },
            { label: 'Fecha', render: (log) => <span className="text-muted-foreground tabular-nums">{formatDateTime(log.occurred_at)}</span> },
          ]}
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Mostrando {logs.length} de {meta?.total ?? logs.length} {(meta?.total ?? logs.length) === 1 ? 'registro' : 'registros'}
          </p>
          <CatalogPagination label="monitoreo" page={page} lastPage={meta?.last_page ?? 1} disabled={isFetching} onChange={setPage} />
        </div>
      </div>
    </section>
  )
}

function Datum({ label, full = false, children }: Readonly<{ label: string; full?: boolean; children: ReactNode }>) {
  const id = useId()
  return (
    <div className={cn('flex min-w-0 flex-col gap-0.5', full && 'sm:col-span-2')}>
      <dt id={id} className="text-muted-foreground">{label}</dt>
      <dd aria-labelledby={id} className="[overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

/** Pantalla de un registro de monitoreo: se abre al pulsar su fila. Arriba, el mensaje y su tipo; debajo, sus datos y el contexto JSON. */
function MonitoringLogDetail({ log, onBack }: Readonly<{ log: MonitoringLog; onBack: () => void }>) {
  const [contextOpen, setContextOpen] = useState(true)

  async function copyContext() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(log.context ?? {}, null, 2))
      toast.success('Contexto copiado.')
    } catch {
      toast.error('No se pudo copiar el contexto.')
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button type="button" variant="secondary" onClick={onBack}>
          <ArrowLeftIcon data-icon="inline-start" />
          Volver a monitoreo
        </Button>
      </div>

      <AdminSectionHeader title={`Registro #${log.id}`} description={log.message} actions={<TypeBadge type={log.type} />} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="gap-4 py-5">
          <CardHeader className="px-5">
            <CardTitle className="text-base">Detalle</CardTitle>
          </CardHeader>
          <CardContent className="px-5">
            <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
              <Datum label="Fecha y hora"><span className="tabular-nums">{formatDateTime(log.occurred_at)}</span></Datum>
              <Datum label="Acción">{log.action}</Datum>
              <Datum label="Usuario">{log.user ?? <span className="text-muted-foreground">Sistema</span>}</Datum>
              <Datum label="Dirección IP"><span className="font-mono text-xs">{log.ip ?? '—'}</span></Datum>
              {log.http_status !== null && (
                <Datum label="Respuesta HTTP">
                  <Badge variant={statusVariant(log.http_status)}>{log.http_status}</Badge>
                </Datum>
              )}
              {log.affected_table && (
                <Datum label="Registro afectado">
                  <span className="font-mono text-xs">{log.affected_table}{log.affected_record_id !== null && ` #${log.affected_record_id}`}</span>
                </Datum>
              )}
              <Datum label="Mensaje" full>{log.message}</Datum>
            </dl>
          </CardContent>
        </Card>

        {/* El acordeón ES la tarjeta: se abre y se cierra sin perder el resto del contexto a la vista. */}
        <div className="self-start overflow-hidden rounded-md border bg-card text-card-foreground">
          <div className="flex items-center justify-between gap-2 px-5 py-4">
            <button
              type="button"
              onClick={() => setContextOpen((value) => !value)}
              aria-expanded={contextOpen}
              aria-controls="monitoring-log-context"
              className="flex flex-1 items-center gap-2 text-left text-base font-semibold"
            >
              <FileJsonIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              Contexto adicional
              <ChevronDownIcon
                aria-hidden="true"
                className={cn('ml-auto size-4 shrink-0 text-muted-foreground transition-transform duration-200', contextOpen && 'rotate-180')}
              />
            </button>
            <Button type="button" variant="secondary" size="sm" onClick={() => void copyContext()}>
              <CopyIcon data-icon="inline-start" />
              Copiar
            </Button>
          </div>
          {contextOpen && (
            <div id="monitoring-log-context" className="px-5 pt-0 pb-5">
              <pre className="overflow-x-auto rounded-md bg-muted/50 p-3 font-mono text-xs">{JSON.stringify(log.context ?? {}, null, 2)}</pre>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
