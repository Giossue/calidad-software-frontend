import { useState } from 'react'
import { ArrowLeftIcon, CalendarClockIcon, PencilIcon, Trash2Icon } from 'lucide-react'

import { AdminSectionHeader } from '@/components/admin/admin-section-header'
import { CatalogPagination } from '@/components/admin/catalog-pagination'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ErrorNotice } from '@/components/ui/error-notice'
import { Empty, EmptyDescription, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Badge } from '@/components/ui/badge'
import { StatusBadge } from '@/components/ui/status-badge'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { usePaginatedCatalog } from '@/hooks/use-paginated-catalog'
import { useDegreeResource } from '@/features/degree-coordination/degree-hooks'
import { DAY_LABELS, tutoringApi, WEEK_DAYS, type SupervisionSession, type Tutoring, type TutoringFinalResult, type TutoringSchedule, type TutoringStudentGrades } from '@/lib/tutoring-api'
import { RecordTable } from './tutoring-shared'
import { CoordinatorStudentsPanel } from './coordinator-students-panel'
import { TutoringGradesSkeleton } from './tutoring-skeletons'

function formatDate(value: string, time = false): string {
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', ...(time ? { timeStyle: 'short' as const } : {}) }).format(date)
}

/**
 * Pantalla de una tutoría: se abre al pulsar su fila. Arriba lo esencial y la acción de
 * editar; debajo, la información separada en pestañas (resumen, supervisión, estudiantes, notas).
 */
export function TutoringDetail({
  tutoring,
  schedules = [],
  onBack,
  onEdit,
  onDelete,
  readOnly = false,
}: Readonly<{
  tutoring: Tutoring
  schedules?: readonly TutoringSchedule[]
  onBack: () => void
  onEdit?: () => void
  /** Eliminar la tutoría (creada por error, sin estudiantes ni registros). */
  onDelete?: () => void
  /** Tutoría de un período pasado: solo se consulta (sin editar ni inscribir). */
  readOnly?: boolean
}>) {
  const context = [tutoring.cycle_name, tutoring.section_name ? `Paralelo ${tutoring.section_name}` : null, tutoring.modality_name, tutoring.period_name, tutoring.malla_name]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="flex flex-col gap-6" data-tour-view="detail">
      <div>
        <Button type="button" variant="tertiary" onClick={onBack}>
          <ArrowLeftIcon data-icon="inline-start" />
          Volver a tutorías
        </Button>
      </div>

      <AdminSectionHeader
        title={tutoring.subject_name}
        description={context}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge active={tutoring.is_active} activeLabel="Tutoría activa" inactiveLabel="Tutoría inactiva" />
            {/* Acciones con su nombre a la vista: un ícono suelto no dice qué edita o borra. */}
            {onEdit && !readOnly && (
              <Button type="button" variant="secondary" onClick={onEdit}>
                <PencilIcon data-icon="inline-start" />
                Editar tutoría
              </Button>
            )}
            {onDelete && !readOnly && (
              <Button type="button" variant="tertiary" tone="destructive" aria-label="Eliminar tutoría" onClick={onDelete}>
                <Trash2Icon data-icon="inline-start" />
                Eliminar
              </Button>
            )}
          </div>
        }
      />

      {readOnly && <p className="text-sm text-muted-foreground">Período pasado: solo consulta.</p>}

      <Tabs defaultValue="summary">
        <TabsList aria-label="Secciones de la tutoría">
          <TabsTrigger value="summary">Resumen</TabsTrigger>
          <TabsTrigger value="supervision">Supervisión</TabsTrigger>
          <TabsTrigger value="students">Estudiantes</TabsTrigger>
          <TabsTrigger value="grades" data-tour="tutoring-grades-tab">Notas</TabsTrigger>
        </TabsList>
        <TabsContent value="summary">
          <SummaryPanel tutoring={tutoring} schedules={schedules} />
        </TabsContent>
        <TabsContent value="supervision">
          <SupervisionPanel tutoring={tutoring} />
        </TabsContent>
        <TabsContent value="students">
          <CoordinatorStudentsPanel tutoring={tutoring} readOnly={readOnly} />
        </TabsContent>
        <TabsContent value="grades">
          <GradesPanel tutoring={tutoring} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

const dayOrder = (day: string) => (WEEK_DAYS as readonly string[]).indexOf(day)

/** Docente y horario de la tutoría, en una sola tarjeta. */
function SummaryPanel({ tutoring, schedules }: Readonly<{ tutoring: Tutoring; schedules: readonly TutoringSchedule[] }>) {
  const active = schedules
    .filter((schedule) => schedule.is_active)
    .sort((a, b) => dayOrder(a.day) - dayOrder(b.day) || a.start_time.localeCompare(b.start_time))

  return (
    <Card>
      <CardContent className="pt-6">
        <dl className="grid gap-6 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <dt className="text-sm text-muted-foreground">Docente</dt>
            <dd className="font-medium">{tutoring.teacher_name || 'Sin docente asignado'}</dd>
            {tutoring.teacher_id && !tutoring.teacher_is_active && (
              <dd className="text-sm text-destructive">El docente está inactivo: asigna otro desde «Editar tutoría».</dd>
            )}
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-sm text-muted-foreground">Horario</dt>
            {active.length > 0 ? (
              <dd>
                <ul className="flex flex-col gap-1" aria-label="Lista de horarios">
                  {active.map((schedule) => (
                    <li key={schedule.id} className="text-sm">
                      <span className="font-medium">{DAY_LABELS[schedule.day] ?? schedule.day}</span>{' '}
                      {schedule.start_time.slice(0, 5)} – {schedule.end_time.slice(0, 5)}
                      {schedule.room && schedule.room !== 'Por asignar' ? <span className="text-muted-foreground"> · Aula {schedule.room}</span> : null}
                    </li>
                  ))}
                </ul>
              </dd>
            ) : (
              <dd className="text-sm text-muted-foreground">Sin horario registrado.</dd>
            )}
          </div>
        </dl>
      </CardContent>
    </Card>
  )
}

function SupervisionPanel({ tutoring }: Readonly<{ tutoring: Tutoring }>) {
  const sessions = usePaginatedCatalog(
    (page) => tutoringApi.sessions(tutoring.id, page),
    String(tutoring.id),
  )
  const [openSessionId, setOpenSessionId] = useState<number | null>(null)
  const open = sessions.data.find((session) => session.id === openSessionId) ?? null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Supervisión de asistencias</CardTitle>
        <CardDescription>Cada vez que se imparte la tutoría es una sesión. Abre una para ver su lista.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ErrorNotice message={sessions.error} retry={sessions.reload} />
        {open ? (
          <SessionDetail session={open} onClose={() => setOpenSessionId(null)} />
        ) : (
          <>
            <RecordTable
              rows={sessions.data}
              loading={sessions.isFetching || sessions.isInitialLoading}
              onRowClick={(session) => setOpenSessionId(session.id)}
              rowTitle={(session) => `Abrir la sesión ${session.number} del ${formatDate(session.date)}`}
              empty={
                <Empty className="border-none p-0">
                  <EmptyMedia variant="icon"><CalendarClockIcon /></EmptyMedia>
                  <EmptyTitle>Aún no hay sesiones registradas</EmptyTitle>
                  <EmptyDescription>Cada sesión aparecerá aquí cuando el docente tome la asistencia.</EmptyDescription>
                </Empty>
              }
              columns={[
                { label: 'Sesión', render: (session) => `Sesión ${session.number}` },
                { label: 'Fecha', render: (session) => formatDate(session.date) },
                { label: 'Temas tratados', render: (session) => session.topics.length ? <Tooltip><TooltipTrigger asChild><span tabIndex={0} className="text-muted-foreground">{firstTopic(session.topics)}</span></TooltipTrigger><TooltipContent>{session.topics.map((topic) => topic.name).join(', ')}</TooltipContent></Tooltip> : <span className="text-muted-foreground">{session.topics_covered ? 'Sin temas registrados' : 'Sin temas vistos'}</span> },
                { label: 'Asistencia', render: (session) => `${session.present_count} de ${session.present_count + session.absent_count} presentes` },
              ]}
            />
            <CatalogPagination
              label="sesiones"
              page={sessions.page}
              lastPage={sessions.meta?.last_page ?? 1}
              disabled={sessions.isFetching}
              onChange={sessions.setPage}
            />
          </>
        )}
      </CardContent>
    </Card>
  )
}

const GRADES_HEADERS = ['Apellidos y nombres', 'Etapa', 'Nota', 'Resultado final'] as const
const FINAL_RESULT_BADGES: Record<TutoringFinalResult, { label: string; variant: 'success' | 'danger' }> = {
  approved: { label: 'Aprobado', variant: 'success' },
  failed: { label: 'Reprobado', variant: 'danger' },
}

/**
 * Notas de los estudiantes inscritos, solo de consulta (las registra el docente): un grupo
 * por estudiante con una fila por etapa. Se carga al abrir la pestaña (Radix no monta las
 * pestañas cerradas).
 */
function GradesPanel({ tutoring }: Readonly<{ tutoring: Tutoring }>) {
  const grades = useDegreeResource(() => tutoringApi.tutoringGrades(tutoring.id), `tutoring-grades:${tutoring.id}`)
  const students: readonly TutoringStudentGrades[] = grades.data ?? []
  const rows = students.flatMap((student) => student.grades.map((grade, index) => ({
    id: `${student.enrollment_id}-${grade.stage}`,
    student,
    grade,
    first: index === 0,
  })))
  const groupSpan = ({ first, student }: (typeof rows)[number]) => (first ? student.grades.length : 0)
  const hasGrades = students.some((student) => student.final_result !== null || student.grades.some((grade) => grade.value !== null))

  if (grades.loading && !grades.settled) return <Card><CardContent className="pt-6"><TutoringGradesSkeleton headers={GRADES_HEADERS} /></CardContent></Card>

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Notas de los estudiantes</CardTitle>
        <CardDescription>Las registra el docente en cada etapa; aquí solo se consultan.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ErrorNotice message={grades.error} retry={grades.reload} />
        {!grades.error && students.length > 0 && !hasGrades && <p className="text-sm">Aún no hay notas registradas.</p>}
        {!grades.error && (
          <RecordTable
            rows={rows}
            loading={grades.loading}
            empty="Aún no hay estudiantes inscritos."
            columns={[
              { label: 'Apellidos y nombres', span: groupSpan, render: ({ student }) => student.name },
              { label: 'Etapa', render: ({ grade }) => grade.label },
              { label: 'Nota', render: ({ grade }) => <span className="tabular-nums">{grade.value ?? '—'}</span> },
              { label: 'Resultado final', span: groupSpan, render: ({ student }) => <div className="flex flex-col items-start gap-1">
                {student.final_result
                  ? <Badge variant={FINAL_RESULT_BADGES[student.final_result].variant}>{FINAL_RESULT_BADGES[student.final_result].label}</Badge>
                  : <Badge variant="neutral">Sin registrar</Badge>}
                {student.is_abandoned && <Badge variant="warning">Abandonó</Badge>}
                {student.is_abandoned && student.abandonment_reason && <span className="max-w-64 text-xs text-muted-foreground [overflow-wrap:anywhere]">{student.abandonment_reason}</span>}
              </div> },
            ]}
          />
        )}
      </CardContent>
    </Card>
  )
}

/** El primer tema de la sesión y cuántos más hubo. */
function firstTopic(topics: readonly { readonly name: string }[]): string | null {
  if (topics.length === 0) return null
  return topics.length === 1 ? topics[0].name : `${topics[0].name} +${topics.length - 1} más`
}

function SessionDetail({ session, onClose }: Readonly<{ session: SupervisionSession; onClose: () => void }>) {
  return (
    <section aria-label={`Sesión ${session.number}`} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="tertiary" size="sm" onClick={onClose}>
          <ArrowLeftIcon data-icon="inline-start" />Volver a las sesiones
        </Button>
        <div className="flex flex-col">
          <h3 className="font-display text-lg font-semibold">Sesión {session.number} · {formatDate(session.date)}</h3>
          <p className="text-sm text-muted-foreground">
            {session.present_count} presentes · {session.absent_count} ausentes
            {session.topics.length > 0 ? ` · ${session.topics.map((topic) => topic.name).join(', ')}` : ''}
          </p>
        </div>
      </div>
      <RecordTable
        numberFrom={1}
        rows={session.attendance}
        loading={false}
        empty="Esta sesión no tiene estudiantes registrados."
        columns={[
          { label: 'Apellidos y nombres', render: (record) => record.student_name },
          { label: 'Cédula', render: (record) => <span className="text-muted-foreground">{record.student_identification || '—'}</span> },
          { label: 'Asistencia', render: (record) => <StatusBadge active={record.present} activeLabel="Presente" inactiveLabel="Ausente" /> },
        ]}
      />
    </section>
  )
}
