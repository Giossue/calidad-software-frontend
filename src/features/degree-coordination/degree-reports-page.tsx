import { ArrowLeftIcon } from 'lucide-react'

import { AdminSectionHeader } from '@/components/admin/admin-section-header'
import { Button } from '@/components/ui/button'
import { ErrorNotice } from '@/components/ui/error-notice'
import { SheetSkeleton } from '@/features/reports/report-sheet'
import { FilterBar } from '@/features/tutoring/filter-bar'
import { RecordTable } from '@/features/tutoring/tutoring-shared'
import { degreeCoordinationApi } from '@/lib/degree-coordination-api'
import { advisoryTeam } from './degree-advisory'
import { DegreeAdvisoryRecords } from './degree-advisory-record'
import { useDegreePeriod, useDegreeResource, useDegreeSearch, useDetailParam } from './degree-hooks'
import { BackButtonSkeleton, DegreeHeaderSkeleton, DegreeListSkeleton, DegreePeriodNotice } from './degree-shared'

/**
 * Informes de titulación: el Registro de Asesoramiento (Anexo 4.i) de cada tema aprobado.
 * No se emiten a mano: cada registro se llena con las actividades que registra su docente.
 */
export function DegreeReportsPage() {
  const period = useDegreePeriod()
  const search = useDegreeSearch()
  // El tema abierto vive en la dirección (?topic=), así funciona el botón atrás.
  const detail = useDetailParam('topic')

  const topicsResource = useDegreeResource(
    () => degreeCoordinationApi.topics({ status: 'aprobado', search: search.search }),
    `report-topics-${search.search}`,
  )
  const rows = topicsResource.data?.data ?? []
  const periodName = (period.data ?? period.previous)?.period.name

  if (detail.id !== null) return <DegreeReportDetail topicId={detail.id} onBack={detail.close} />
  if (!period.settled || !topicsResource.settled) return <DegreeListSkeleton label="Cargando informes" headers={['Tema de titulación', 'Estudiante', 'Docentes', 'Asesoramientos']} />

  return (
    <section className="flex flex-col gap-6">
      <AdminSectionHeader
        title="Informes de titulación"
        description={`Registro de asesoramiento de cada tema${periodName ? ` del período ${periodName}` : ''}, con las actividades que registra su director y sus pares académicos.`}
      />

      <DegreePeriodNotice resource={period} />

      <FilterBar
        id="degree-reports"
        search={search.input}
        onSearch={search.setInput}
        searchLabel="Buscar tema o estudiante"
        searchPlaceholder="Título del tema, estudiante o cédula"
        onClear={() => search.setInput('')}
        filters={[]}
      />

      <ErrorNotice message={topicsResource.error} retry={topicsResource.reload} />

      <RecordTable
        rows={rows}
        loading={topicsResource.loading}
        empty={search.search ? 'No hay temas aprobados con esta búsqueda.' : 'Aún no hay temas aprobados con registro de asesoramiento.'}
        onRowClick={(topic) => detail.open(topic.id)}
        rowTitle={(topic) => `Ver el registro de asesoramiento de ${topic.title}`}
        columns={[
          { label: 'Tema de titulación', render: (topic) => <span className="block max-w-md">{topic.title}</span> },
          {
            label: 'Estudiante',
            render: (topic) => (
              <div className="flex flex-col gap-0.5">
                <span>{topic.student?.name}</span>
                <span>{topic.student?.identification}</span>
              </div>
            ),
          },
          { label: 'Docentes', render: (topic) => advisoryTeam(topic).map((member) => member.name).join(', ') || 'Por asignar' },
          { label: 'Asesoramientos', render: (topic) => <span className="tabular-nums">{topic.tracking?.activities?.length ?? 0}</span> },
        ]}
      />
      {!topicsResource.loading && !topicsResource.error && rows.length > 0 && <p className="text-sm text-muted-foreground">Mostrando {rows.length} de {rows.length} {rows.length === 1 ? 'tema' : 'temas'}</p>}
    </section>
  )
}

function DegreeReportDetail({ topicId, onBack }: Readonly<{ topicId: number; onBack: () => void }>) {
  const resource = useDegreeResource(() => degreeCoordinationApi.topic(topicId), `report-topic-${topicId}`)
  const topic = resource.data

  if (!resource.settled) {
    return (
      <section className="flex flex-col gap-6">
        <BackButtonSkeleton />
        <DegreeHeaderSkeleton />
        <SheetSkeleton label="Cargando registro de asesoramiento" />
      </section>
    )
  }

  return (
    <section className="flex flex-col gap-6">
      <div>
        <Button type="button" variant="tertiary" onClick={onBack}>
          <ArrowLeftIcon data-icon="inline-start" />
          Volver a informes
        </Button>
      </div>
      <ErrorNotice message={resource.error} retry={resource.reload} />
      {topic && <>
        <AdminSectionHeader
          title={topic.title}
          description={topic.student ? `${topic.student.name} (${topic.student.identification})` : 'Sin estudiante'}
        />
        <DegreeAdvisoryRecords topic={topic} />
      </>}
    </section>
  )
}
