import { type DegreeActivity, type DegreeAssignment, type DegreeTopic } from '@/lib/degree-coordination-api'

// Datos del Registro de Asesoramiento (Anexo 4.i): quién firma cada registro y qué asesoramientos lleva.

export const ROLE_LABEL: Record<DegreeAssignment['role'], string> = { tutor: 'Director', par_academico: 'Par Académico' }

export type TeamMember = { key: string; teacherId: number; name: string; role: DegreeAssignment['role'] }

/** Director primero y luego los pares, como en el equipo de titulación. */
export function advisoryTeam(topic: DegreeTopic): TeamMember[] {
  return topic.assignments
    .filter((assignment) => assignment.teacher)
    .sort((a, b) => (a.role === b.role ? 0 : a.role === 'tutor' ? -1 : 1))
    .map((assignment) => ({
      key: `${assignment.role}-${assignment.teacher!.id}`,
      teacherId: assignment.teacher!.id,
      name: assignment.teacher!.name,
      role: assignment.role,
    }))
}

/** Asesoramientos que registró un docente, del más antiguo al más reciente. */
export function advisoryRows(topic: DegreeTopic, teacherId: number): DegreeActivity[] {
  return (topic.tracking?.activities ?? [])
    .filter((activity) => activity.teacher?.id === teacherId)
    .sort((a, b) => (a.registered_at ?? '').localeCompare(b.registered_at ?? '') || a.id - b.id)
}

