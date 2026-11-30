import { useState } from 'react'

import { SelectInput } from '@/components/ui/select-field'
import { PrintReport, Sheet, SheetFrame } from '@/features/reports/report-sheet'
import { type DegreeActivity, type DegreeTopic } from '@/lib/degree-coordination-api'
import { advisoryRows, advisoryTeam, ROLE_LABEL, type TeamMember } from './degree-advisory'

// Registro de Asesoramiento del Trabajo de Integración Curricular (Anexo 4.i). No se emite:
// se llena solo con las actividades de seguimiento que registra cada docente del equipo.

/** El formato trae ocho filas para firmar; si hay más asesoramientos, la tabla crece. */
const MIN_ROWS = 8

function sheetDate(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value)
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('es-EC', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date)
}

/** Registros del tema, uno por docente (director y cada par), con selector e impresión. */
export function DegreeAdvisoryRecords({ topic }: Readonly<{ topic: DegreeTopic }>) {
  const team = advisoryTeam(topic)
  const [selected, setSelected] = useState(team[0]?.key ?? '')
  const member = team.find((item) => item.key === selected) ?? team[0]

  if (!member) {
    return <p className="text-sm text-muted-foreground">El tema aún no tiene director ni pares académicos asignados: el registro de asesoramiento se llena con sus actividades.</p>
  }

  const sheet = <AdvisorySheet topic={topic} member={member} rows={advisoryRows(topic, member.teacherId)} />

  return (
    <section aria-label="Registro de asesoramiento" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="advisory-teacher" className="text-sm text-muted-foreground">Docente Director / Par Académico</label>
          <SelectInput
            id="advisory-teacher"
            ariaLabel="Docente del registro"
            value={member.key}
            onValueChange={setSelected}
            options={team.map((item) => ({ value: item.key, label: `${item.name} · ${ROLE_LABEL[item.role]}` }))}
            className="w-96 max-w-full"
          />
        </div>
        <PrintReport>{sheet}</PrintReport>
      </div>
      <SheetFrame>{sheet}</SheetFrame>
    </section>
  )
}

/** La hoja con la estructura del Anexo 4.i. */
export function AdvisorySheet({ topic, member, rows }: Readonly<{ topic: DegreeTopic; member: TeamMember; rows: DegreeActivity[] }>) {
  const blanks = Math.max(0, MIN_ROWS - rows.length)
  const career = topic.student?.career

  return (
    <Sheet>
      <header className="flex items-center justify-between gap-4 border-b border-slate-300 pb-3">
        <div className="flex items-center gap-3">
          <img src="/ueb-logo.png" alt="Universidad Estatal de Bolívar" className="size-12 object-contain" />
          <div className="flex flex-col">
            <span className="font-bold tracking-wide">UNIDAD DE INTEGRACIÓN CURRICULAR</span>
            <span className="uppercase">{career ? `Carrera de ${career}` : 'Carrera'}</span>
          </div>
        </div>
        {topic.student?.faculty && <span className="max-w-48 text-right text-xs font-bold uppercase">{topic.student.faculty}</span>}
      </header>

      <div className="text-center font-bold">
        <p>TRABAJO DE INTEGRACIÓN CURRICULAR</p>
        <p>REGISTRO DE ASESORAMIENTO</p>
      </div>

      <dl className="flex flex-col gap-2">
        <div><dt className="inline font-bold">Tema del Trabajo de Integración Curricular: </dt><dd className="inline">{topic.title}</dd></div>
        <div><dt className="inline font-bold">Estudiante: </dt><dd className="inline">{topic.student?.name ?? ''}</dd></div>
        <div><dt className="inline font-bold">Docente Director/Par Académico: </dt><dd className="inline">{member.name} ({ROLE_LABEL[member.role]})</dd></div>
      </dl>

      <table className="w-full border-collapse text-left">
        <thead>
          <tr>
            <th className="w-28 border border-slate-800 px-2 py-1 text-center">FECHA</th>
            <th className="border border-slate-800 px-2 py-1 text-center">Tema Tratado</th>
            <th className="w-40 border border-slate-800 px-2 py-1 text-center">Firma Estudiante</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((activity) => (
            <tr key={activity.id} className="h-12 align-top">
              <td className="border border-slate-800 px-2 py-1 text-center tabular-nums">{sheetDate(activity.registered_at)}</td>
              <td className="border border-slate-800 px-2 py-1 whitespace-pre-wrap [overflow-wrap:anywhere]">{activity.description}</td>
              <td className="border border-slate-800 px-2 py-1" />
            </tr>
          ))}
          {Array.from({ length: blanks }, (_, index) => (
            <tr key={`blank-${index}`} className="h-12" aria-hidden="true">
              <td className="border border-slate-800" /><td className="border border-slate-800" /><td className="border border-slate-800" />
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex justify-center pt-10">
        <div className="flex w-64 flex-col items-center gap-1 text-center">
          <span className="w-full border-t border-slate-800" />
          <span className="font-medium">{member.name}</span>
          <span className="font-bold">Director/Par Académico</span>
        </div>
      </div>

      <p><span className="font-bold">Nota:</span> Anexar evidencias de los encuentros de tutorías, virtual y/o presencial (capturas de pantalla, fotografías u otros).</p>
    </Sheet>
  )
}
