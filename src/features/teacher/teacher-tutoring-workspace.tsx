import { Link, useSearchParams } from 'react-router-dom'
import { ChevronRightIcon } from 'lucide-react'

import { AdminSectionHeader } from '@/components/admin/admin-section-header'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { StatusBadge } from '@/components/ui/status-badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useDegreeResource } from '@/features/degree-coordination/degree-hooks'
import { ErrorNotice } from '@/components/ui/error-notice'
import { teacherApi, type TeacherTutoring } from '@/lib/teacher-api'
import { AttendancePanel } from './teacher-attendance-page'
import { ContentPanel } from './teacher-content-page'
import { GradesPanel } from './teacher-grades-page'
import { ActivitiesReviewSection, ReportsListSection } from './teacher-reports-page'
import { SchedulesPanel } from './teacher-schedules-page'
import { StudentsPanel } from './teacher-students-page'
import { WorkspaceSkeleton } from './teacher-skeletons'
import { useKeptData } from './use-kept-data'

const TABS = [
  { id: 'attendance', label: 'Asistencia' },
  { id: 'content', label: 'Contenido' },
  { id: 'schedules', label: 'Horarios' },
  { id: 'students', label: 'Estudiantes' },
  { id: 'grades', label: 'Calificaciones' },
  { id: 'activities', label: 'Revisión de actividades' },
  { id: 'reports', label: 'Informes' },
] as const
type TabId = typeof TABS[number]['id']

function isTabId(value: string | null): value is TabId {
  return TABS.some((tab) => tab.id === value)
}

// Espacio de trabajo de una tutoría: todo lo que el docente gestiona de ella
// (asistencia, contenido, horarios, estudiantes y notas) en un solo nivel de
// pestañas, sin volver a elegir la tutoría en cada sección.
export function TeacherTutoringWorkspace({ tutoringId }: Readonly<{ tutoringId: number }>) {
  const [params, setParams] = useSearchParams()
  const resource = useDegreeResource(() => teacherApi.allTutorings())
  const requestedTab = params.get('tab')
  // Mantiene los enlaces antiguos a la revisión que antes era una subpestaña de informes.
  const tab: TabId = requestedTab === 'reports' && params.get('reports-tab') === 'activities'
    ? 'activities'
    : isTabId(requestedTab) ? requestedTab : 'attendance'
  // Al recargar (por ejemplo, tras guardar los horarios) la tutoría sigue visible.
  const tutorings = useKeptData(resource.data)
  const tutoring = tutorings?.find((item) => item.id === tutoringId)

  function selectTab(value: string) {
    const next = new URLSearchParams(params)
    next.set('tab', value)
    next.delete('session')
    // El tema o la actividad abiertos en Contenido no se arrastran a otra pestaña.
    next.delete('topic')
    next.delete('activity')
    // Tampoco la sesión consultada en Asistencia, ni el informe o la revisión abiertos.
    next.delete('consult')
    next.delete('content-session')
    for (const key of ['reports-tab', 'report', 'review']) next.delete(key)
    setParams(next, { replace: true })
  }

  return <section className="flex flex-col gap-6">
    <ErrorNotice message={resource.error} retry={resource.reload} />
    {resource.loading && !tutorings ? <WorkspaceSkeleton tab={tab} tabs={TABS.length} />
      : resource.error ? null
      : !tutoring ? <Alert><AlertDescription>Esta tutoría ya no está asignada a tu cuenta. Vuelve a tus tutorías y elige otra.</AlertDescription></Alert>
      : <>
        <TutoringHeader tutoring={tutoring} />
        {!tutoring.can_manage && <Alert><AlertDescription>Esta tutoría o su período están inactivos. Puedes consultar su historial.</AlertDescription></Alert>}
        {/* Sin horario no se puede tomar asistencia: se pide definirlo (en «Horarios» ya lo dice la lista vacía). */}
        {tutoring.can_manage && tab !== 'schedules' && !(tutoring.schedules ?? []).some((schedule) => schedule.is_active) && (
          <p className="text-sm text-warning">
            Esta tutoría aún no tiene horario: defínelo en «<button type="button" className="font-medium underline underline-offset-4" onClick={() => selectTab('schedules')}>Horarios</button>».
          </p>
        )}
        <Tabs value={tab} onValueChange={selectTab}>
          <TabsList aria-label="Secciones de la tutoría">{TABS.map((item) => <TabsTrigger key={item.id} value={item.id}>{item.label}</TabsTrigger>)}</TabsList>
          {/* key: al cambiar de tutoría no se reutiliza el estado de la anterior. */}
          <TabsContent value="attendance" key={`attendance-${tutoring.id}`}><AttendancePanel tutoring={tutoring} /></TabsContent>
          <TabsContent value="content" key={`content-${tutoring.id}`}><ContentPanel tutoring={tutoring} /></TabsContent>
          <TabsContent value="schedules" key={`schedules-${tutoring.id}`}><SchedulesPanel tutoring={tutoring} onReload={resource.reload} /></TabsContent>
          <TabsContent value="students" key={`students-${tutoring.id}`}><StudentsPanel tutoring={tutoring} /></TabsContent>
          <TabsContent value="grades" key={`grades-${tutoring.id}`}><GradesPanel tutoring={tutoring} /></TabsContent>
          <TabsContent value="activities" key={`activities-${tutoring.id}`}><ActivitiesReviewSection tutoring={tutoring} /></TabsContent>
          <TabsContent value="reports" key={`reports-${tutoring.id}`}><ReportsListSection tutoring={tutoring} /></TabsContent>
        </Tabs>
      </>}
  </section>
}

function TutoringHeader({ tutoring }: Readonly<{ tutoring: TeacherTutoring }>) {
  // Título principal (h1) de la pantalla, con la ruta para volver a «Mis tutorías».
  return <div className="flex flex-col gap-2">
    <nav aria-label="Ruta de la tutoría" className="flex items-center gap-1 text-sm">
      <Link to="/panel/teacher-tutorings" className="text-primary-readable underline-offset-4 hover:underline">Mis tutorías</Link>
      <ChevronRightIcon className="size-4 text-muted-foreground" aria-hidden="true" />
      <span aria-current="page" className="text-muted-foreground">{tutoring.subject_name}</span>
    </nav>
    <AdminSectionHeader
    title={tutoring.subject_name}
    description={<span className="flex flex-wrap items-center gap-2">
      <span>{[tutoring.career_name, `${tutoring.cycle_name}${tutoring.section_name ? ` · ${tutoring.section_name}` : ''}`, tutoring.modality_name].filter(Boolean).join(' · ')}</span>
      <StatusBadge active={tutoring.can_manage} activeLabel="En curso" inactiveLabel="Solo consulta" />
    </span>}
  />
  </div>
}
