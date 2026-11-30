import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  ArrowLeftIcon,
  ChevronDownIcon,
  ClipboardListIcon,
  FileCheck2Icon,
  SheetIcon,
  TrendingUpIcon,
} from 'lucide-react'

import { CatalogPagination } from '@/components/admin/catalog-pagination'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PrintStructuredReport, StructuredReport } from '@/features/reports/structured-report'
import { ErrorNotice } from '@/components/ui/error-notice'
import { RecordTable } from '@/features/tutoring/tutoring-shared'
import { usePaginatedCatalog } from '@/hooks/use-paginated-catalog'
import { formatDate } from '@/lib/format'
import { isStructuredReport } from '@/lib/structured-report'
import { DAY_LABELS } from '@/lib/tutoring-api'
import { teacherApi, type TeacherReport, type TeacherTutoring, type TutoringSession } from '@/lib/teacher-api'
import { getDayOfWeekFromDate } from './teacher-attendance-page'
import { DiagnosticGradesDialog } from './teacher-diagnostic-grades-dialog'
import { DiagnosticReportDialog } from './teacher-diagnostic-report-dialog'
import { FinalPaoReportDialog } from './teacher-final-pao-report-dialog'
import { FollowUpReportDialog } from './teacher-follow-up-report-dialog'
import { TeacherEmpty } from './teacher-shared'
import { ActivitiesReviewSkeleton, ReportsListSkeleton } from './teacher-skeletons'


// Pestaña, informe abierto y fecha revisada van en la URL: «atrás» del navegador vuelve a cada lista.
/** Parámetro de la URL de las subpestañas; dentro de la tutoría se usa otro, porque `tab` ya es su pestaña. */
const TAB_PARAM = 'tab'
const REPORT_PARAM = 'report'
const REVIEW_PARAM = 'review'

function useSubView() {
  const [params, setParams] = useSearchParams()
  function update(changes: Readonly<Record<string, string | null>>, replace = false) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value); else next.delete(key)
    }
    setParams(next, { replace })
  }
  return { params, update }
}

export function ReportsPanel({ tutoring, tabParam = TAB_PARAM }: Readonly<{ tutoring: TeacherTutoring; tabParam?: string }>) {
  const { params, update } = useSubView()
  const tab = params.get(tabParam) === 'activities' ? 'activities' : 'reports'

  return (
    <div className="flex flex-col gap-5">
      <Tabs value={tab} onValueChange={(val) => update({ [tabParam]: val === 'activities' ? 'activities' : null, [REPORT_PARAM]: null, [REVIEW_PARAM]: null }, true)}>
        <TabsList aria-label="Secciones de informes">
          <TabsTrigger value="reports">Informes enviados</TabsTrigger>
          <TabsTrigger value="activities">Revisión de actividades</TabsTrigger>
        </TabsList>

        <TabsContent value="reports">
          <ReportsListSection tutoring={tutoring} />
        </TabsContent>

        <TabsContent value="activities">
          <ActivitiesReviewSection tutoring={tutoring} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

export function ReportsListSection({ tutoring }: Readonly<{ tutoring: TeacherTutoring }>) {
  const list = usePaginatedCatalog((page) => teacherApi.reports(tutoring.id, { page }), String(tutoring.id))
  const { params, update } = useSubView()
  const readingId = Number(params.get(REPORT_PARAM)) || null
  const reading = readingId ? list.data.find((report) => report.id === readingId) ?? null : null
  const setReading = (report: TeacherReport | null) => update({ [REPORT_PARAM]: report ? String(report.id) : null })
  const [diagnosticOpen, setDiagnosticOpen] = useState(false)
  const [gradesOpen, setGradesOpen] = useState(false)
  const [followUpOpen, setFollowUpOpen] = useState(false)
  const [finalOpen, setFinalOpen] = useState(false)

  if (list.isInitialLoading) return <ReportsListSkeleton />

  // Un informe enviado es un documento completo: se lee en su propia pantalla, no en un modal.
  if (reading) {
    const structured = isStructuredReport(reading.summary)
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <Button type="button" variant="tertiary" size="sm" onClick={() => setReading(null)} className="-ml-2 w-fit">
            <ArrowLeftIcon data-icon="inline-start" />
            Volver a los informes
          </Button>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <h3 className="text-xl font-semibold tracking-tight">{reading.type}</h3>
              <p className="text-sm text-muted-foreground">{reading.author_name} · {formatDate(reading.generated_at, true)}</p>
            </div>
            {structured && <PrintStructuredReport summary={reading.summary} />}
          </div>
        </div>
        <article aria-label="Contenido del informe">
          {structured ? (
            <StructuredReport summary={reading.summary} />
          ) : (
            <p className="whitespace-pre-wrap break-words text-sm leading-6">{reading.content}</p>
          )}
        </article>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="ml-auto flex shrink-0 flex-wrap gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="secondary"
                disabled={!tutoring.can_manage}
              >
                <FileCheck2Icon data-icon="inline-start" />
                Reportes oficiales
                <ChevronDownIcon data-icon="inline-end" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setDiagnosticOpen(true)}>
                <ClipboardListIcon />
                Reporte de Evaluación Diagnóstica
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setGradesOpen(true)}>
                <SheetIcon />
                Calificaciones Diagnósticas
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setFollowUpOpen(true)}>
                <TrendingUpIcon />
                Seguimiento de Tutorías
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setFinalOpen(true)}>
                <FileCheck2Icon />
                Informe Final PAO
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <DiagnosticReportDialog tutoring={tutoring} open={diagnosticOpen} onClose={() => setDiagnosticOpen(false)} onSent={list.reload} />
      <DiagnosticGradesDialog tutoring={tutoring} open={gradesOpen} onClose={() => setGradesOpen(false)} onSent={list.reload} />
      <FollowUpReportDialog tutoring={tutoring} open={followUpOpen} onClose={() => setFollowUpOpen(false)} onSent={list.reload} />
      <FinalPaoReportDialog tutoring={tutoring} open={finalOpen} onClose={() => setFinalOpen(false)} onSent={list.reload} />

      <ErrorNotice message={list.error} retry={list.reload} />

      <RecordTable
        rows={list.data}
        loading={list.isFetching}
        empty={
          <TeacherEmpty
            title="Aún no hay informes enviados"
            description="Genera uno de los reportes oficiales para compartir el desarrollo de esta tutoría con el coordinador."
          />
        }
        onRowClick={(report) => { if (report.content) setReading(report) }}
        rowTitle={(report) => (report.content ? 'Leer informe' : '')}
        columns={[
          { label: 'Informe', render: (report) => report.type },
          { label: 'Autor', render: (report) => report.author_name },
          { label: 'Enviado', render: (report) => formatDate(report.generated_at, true) },
        ]}
      />

      <CatalogPagination
        label="informes"
        page={list.page}
        lastPage={list.meta?.last_page ?? 1}
        disabled={list.isFetching}
        onChange={list.setPage}
      />
    </div>
  )
}

export function ActivitiesReviewSection({ tutoring }: Readonly<{ tutoring: TeacherTutoring }>) {
  const list = usePaginatedCatalog((page) => teacherApi.sessions(tutoring.id, { page }), `sessions-review:${tutoring.id}`)
  const { params, update } = useSubView()
  const reviewDate = params.get(REVIEW_PARAM)
  const selectedSession = reviewDate ? list.data.find((session) => session.date === reviewDate) ?? null : null
  const setSelectedSession = (session: TutoringSession | null) => update({ [REVIEW_PARAM]: session ? session.date : null })

  if (list.isInitialLoading) return <ActivitiesReviewSkeleton />

  if (selectedSession) {
    const sessionDay = getDayOfWeekFromDate(selectedSession.date)
    const dayLabel = DAY_LABELS[sessionDay] ?? sessionDay
    const presentStudents = selectedSession.attendance.filter((r) => r.present)
    const activities = selectedSession.activities ?? []

    return (
      <div className="flex flex-col gap-6" aria-label="Detalle de revisión de actividades">
        <div className="flex flex-col items-start gap-3">
          <Button
            type="button"
            variant="tertiary"
            size="sm"
            onClick={() => setSelectedSession(null)}
            className="-ml-2 w-fit"
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Volver a las fechas de tutoría
          </Button>
          <div className="flex flex-col gap-1">
            <h3 className="text-xl font-semibold tracking-tight">Tutoría del {formatDate(selectedSession.date)}</h3>
            <p className="text-sm text-muted-foreground">
              {dayLabel}{dayLabel && ' · '}{presentStudents.length} {presentStudents.length === 1 ? 'estudiante presente' : 'estudiantes presentes'} · {activities.length} {activities.length === 1 ? 'actividad realizada' : 'actividades realizadas'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Card role="region" aria-label="Actividades realizadas">
            <CardHeader>
              <CardTitle>Actividades realizadas ({activities.length})</CardTitle>
              <CardDescription>Contenido trabajado durante esta tutoría.</CardDescription>
            </CardHeader>
            <CardContent>
            {activities.length === 0 ? (
              <p className="text-sm text-muted-foreground">No se registraron actividades en el contenido para esta fecha.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {activities.map((act, index) => (
                  <li key={act.id} className="flex gap-3 py-4 first:pt-0 last:pb-0">
                    <span className="shrink-0 text-sm tabular-nums text-muted-foreground" aria-hidden="true">{index + 1}.</span>
                    <div className="flex min-w-0 flex-col gap-2">
                    <h4 className="break-words font-semibold">{act.name}</h4>
                    {(act.topic_name || act.duration) && <p className="break-words text-sm text-muted-foreground">
                      {act.topic_name && <span>Tema: {act.topic_name}</span>}
                      {act.topic_name && act.duration && ' · '}
                      {act.duration && <span>{act.duration}</span>}
                    </p>}
                    {act.methodologies.length > 0 && (
                      <div className="flex flex-col gap-1 text-sm">
                        <span className="font-medium">{act.methodologies.length === 1 ? 'Metodología' : 'Metodologías'}</span>
                        <ul className="flex flex-col gap-1 text-muted-foreground">{act.methodologies.map((method, methodIndex) => <li key={`${methodIndex}-${method}`} className="break-words">{method}</li>)}</ul>
                      </div>
                    )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            </CardContent>
          </Card>

          <Card role="region" aria-label="Estudiantes que asistieron">
            <CardHeader>
              <CardTitle>Estudiantes que asistieron ({presentStudents.length})</CardTitle>
              <CardDescription>Estudiantes marcados como presentes.</CardDescription>
            </CardHeader>
            <CardContent>
            {presentStudents.length === 0 ? (
              <p className="text-sm text-muted-foreground">Ningún estudiante fue marcado como presente en esta fecha.</p>
            ) : (
              <ol className="flex flex-col divide-y divide-border">
                {presentStudents.map((st, idx) => (
                  <li key={st.id || st.enrollment_id} className="flex items-start gap-3 py-3 text-sm first:pt-0 last:pb-0">
                    <span className="w-5 shrink-0 text-right tabular-nums text-muted-foreground" aria-hidden="true">{idx + 1}.</span>
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="break-words font-medium">{st.student_name}</span>
                      {(st.student_identification || st.student_email) && (
                        <span className="break-all text-xs text-muted-foreground">
                          {[st.student_identification, st.student_email].filter(Boolean).join(' · ')}
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            )}
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // Lista de sesiones para consultar
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h3 className="text-xl font-semibold tracking-tight">Fechas de tutorías con asistencia registrada</h3>
        <p className="text-sm text-muted-foreground">
          Elige una fecha para revisar las actividades realizadas y los estudiantes que asistieron.
        </p>
      </div>

      <ErrorNotice message={list.error} retry={list.reload} />

      <RecordTable
        rows={list.data}
        loading={list.isFetching}
        onRowClick={setSelectedSession}
        rowTitle={(session) => `Revisar actividades del ${formatDate(session.date)}`}
        empty={
          <TeacherEmpty
            title="Aún no hay asistencias registradas"
            description="Cuando tomes asistencia en tus tutorías, podrás consultar aquí las fechas, actividades realizadas y los estudiantes presentes."
          />
        }
        columns={[
          {
            label: 'Día',
            render: (session) => {
              const day = getDayOfWeekFromDate(session.date)
              const label = DAY_LABELS[day] ?? day
              return (
                <span>{label}</span>
              )
            },
          },
          {
            label: 'Fecha',
            render: (session) => formatDate(session.date),
          },
          {
            label: 'Asistencia',
            render: (session) => {
              const present = session.attendance.filter((r) => r.present).length
              return `${present} de ${session.attendance.length} presentes`
            },
          },
          {
            label: 'Actividades',
            render: (session) => {
              const count = (session.activities ?? []).length
              return `${count} ${count === 1 ? 'actividad' : 'actividades'}`
            },
          },
        ]}
      />

      <CatalogPagination
        label="sesiones"
        page={list.page}
        lastPage={list.meta?.last_page ?? 1}
        disabled={list.isFetching}
        onChange={list.setPage}
      />
    </div>
  )
}
