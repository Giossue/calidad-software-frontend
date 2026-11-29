const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000').replace(/\/$/, '')
const TOKEN_KEY = 'calidad-software.access-token'

export interface User {
  readonly id: number
  readonly identification: string | null
  readonly name: string
  readonly email: string
  readonly phone: string | null
  readonly role: string
  readonly coordinated_career_ids?: readonly number[]
  readonly career_id?: number | null
  readonly career_name?: string | null
  readonly faculty_id?: number | null
  readonly faculty_name?: string | null
  /** Ciclo que cursa el estudiante. */
  readonly cycle_id?: number | null
  readonly cycle_number?: number | null
  readonly cycle_name?: string | null
  /** Desde 6.º ciclo es titulación; los anteriores, tutorías. Nulo si no tiene ciclo. */
  readonly academic_stage?: 'tutorias' | 'titulacion' | null
  readonly is_active: boolean
  readonly email_verified_at: string | null
  readonly has_two_factor: boolean
  /** Cuenta que debe completar sus datos (creada por carga masiva o sin cédula registrada). */
  readonly must_complete_profile?: boolean
  /** Además debe reemplazar la contraseña provisional que recibió por correo. */
  readonly must_change_password?: boolean
  /** Guías del tutorial que ya vio («general» y una por pantalla); las demás se le presentan la primera vez. */
  readonly completed_tours?: readonly string[]
}

/** Facultades, carreras y ciclos activos que el estudiante elige al completar su cuenta. */
export interface AcademicFacultyOption {
  readonly id: number
  readonly name: string
  readonly careers: readonly {
    readonly id: number
    readonly name: string
    readonly cycles: readonly { readonly id: number; readonly number: number; readonly name: string; readonly section_name: string | null }[]
  }[]
}

export interface Faculty {
  readonly id: number
  readonly name: string
  readonly status: boolean
  readonly is_active: boolean
  readonly careers_count: number
  readonly active_careers_count: number
}

export interface Career {
  readonly id: number
  readonly faculty_id: number
  readonly faculty_name?: string
  readonly modality_id: number | null
  readonly modality_name?: string
  readonly name: string
  // Código de la carrera (su malla); las carreras previas pueden no tenerlo aún.
  readonly code: string | null
  readonly status: boolean
  readonly cycles_count: number
  readonly active_cycles_count: number
  // Cantidad de ciclos (niveles) de la carrera: el número de ciclo más alto.
  readonly cycle_levels: number
}

export interface Cycle {
  readonly id: number
  readonly career_id: number
  readonly career_name?: string
  readonly name: string
  readonly number: number
  readonly paralelo_id: number | null
  readonly paralelo_name?: string | null
  readonly status: boolean
}

export interface Section {
  readonly id: number
  readonly name: string
  readonly is_active: boolean
}

export interface AcademicPeriod {
  readonly id: number
  readonly name: string
  readonly start_date: string
  readonly end_date: string
  readonly is_active: boolean
}

export interface Modality {
  readonly id: number
  readonly name: string
  readonly is_active: boolean
}

export type MonitoringLogType = 'info' | 'warning' | 'error'

/** Registro de la bitácora de Monitoreo: una escritura sobre un modelo auditado o un evento de sesión. */
export interface MonitoringLog {
  readonly id: number
  readonly type: MonitoringLogType
  readonly action: string
  readonly message: string
  readonly affected_table: string | null
  readonly affected_record_id: number | null
  readonly user: string | null
  readonly ip: string | null
  readonly http_status: number | null
  readonly context: Record<string, unknown> | null
  readonly occurred_at: string | null
}

export interface PaginationMeta {
  readonly current_page: number
  readonly from: number | null
  readonly last_page: number
  readonly per_page: number
  readonly to: number | null
  readonly total: number
  readonly active_count: number
  readonly inactive_count: number
}

export interface UserPaginationMeta extends PaginationMeta {
  readonly admin_count: number
  readonly teacher_count: number
  readonly student_count: number
  readonly career_coordinator_count?: number
  readonly degree_coordinator_count?: number
}

export type ListParams = {
  readonly page?: number
  readonly search?: string
  readonly status?: 'active' | 'inactive'
}

export interface PaginatedResourceCollection<T, M extends PaginationMeta = PaginationMeta> {
  readonly data: readonly T[]
  readonly links?: {
    readonly first?: string | null
    readonly last?: string | null
    readonly prev?: string | null
    readonly next?: string | null
  }
  readonly meta?: M
}

interface Resource<T> {
  readonly data: T
}

interface ResourceCollection<T> {
  readonly data: readonly T[]
}

interface LoginData {
  readonly access_token: string
  readonly token_type: 'Bearer'
  readonly expires_at: string | null
  readonly user: User
}

export type CreateUserInput = {
  readonly identification: string
  readonly first_names: string
  readonly last_names: string
  readonly email: string
  readonly phone: string
  readonly role: string
  readonly faculty_id?: number | null
  readonly career_id?: number | null
  readonly cycle_number?: number | null
  readonly password?: string
  readonly password_confirmation?: string
}

export type UpdateUserInput = {
  readonly identification?: string
  // Nombres y apellidos van juntos: el backend los guarda como "apellidos nombres".
  readonly first_names?: string
  readonly last_names?: string
  readonly email?: string
  readonly phone?: string | null
  readonly role?: string
  readonly faculty_id?: number | null
  readonly career_id?: number | null
  readonly cycle_number?: number | null
  readonly password?: string
  readonly password_confirmation?: string
}

export type FacultyInput = {
  readonly name: string
}

export type CareerInput = {
  readonly faculty_id: number
  readonly name: string
  readonly code: string
  readonly modality_id?: number | null
  readonly cycles_count?: number
}

export type CycleInput = {
  readonly career_id: number
  readonly name: string
  readonly number: number
  readonly paralelo_id?: number | null
}

export type AcademicPeriodInput = {
  readonly name: string
  readonly start_date: string
  readonly end_date: string
}

export type ModalityInput = {
  readonly name: string
}

export type SectionInput = {
  readonly name: string
}

interface ErrorPayload {
  readonly message?: string
  readonly code?: string
  readonly errors?: Record<string, readonly string[]>
  readonly data?: {
    readonly challenge_token?: string
    readonly expires_at?: string
  }
}

export class ApiError extends Error {
  readonly status: number
  readonly payload: ErrorPayload

  constructor(status: number, payload: ErrorPayload) {
    // El límite de intentos de Laravel responde en inglés ("Too Many Attempts.").
    super(status === 429 && (!payload.message || payload.message === 'Too Many Attempts.')
      ? 'Demasiados intentos. Espera un minuto e inténtalo de nuevo.'
      // Un error interno del servidor nunca llega tal cual a la pantalla (puede traer SQL o datos del servidor).
      : status >= 500
        ? 'Ocurrió un problema en el servidor. Intenta de nuevo en unos minutos.'
        : status === 0
          ? 'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.'
          : (payload.message ?? 'No fue posible completar la solicitud.'))
    this.status = status
    this.payload = payload
  }

  get firstValidationMessage(): string | undefined {
    return Object.values(this.payload.errors ?? {}).flat()[0]
  }
}

export const tokenStore = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  set: (token: string) => sessionStorage.setItem(TOKEN_KEY, token),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
}

const CHALLENGE_KEY = 'calidad-software.two-factor-challenge'

export const challengeStore = {
  get: () => sessionStorage.getItem(CHALLENGE_KEY),
  set: (token: string) => sessionStorage.setItem(CHALLENGE_KEY, token),
  clear: () => sessionStorage.removeItem(CHALLENGE_KEY),
}

export function buildQuery(params: Record<string, string | number | undefined>): string {
  const entries = Object.entries(params).filter((entry): entry is [string, string | number] => entry[1] !== undefined && entry[1] !== '')
  if (entries.length === 0) return ''
  return `?${new URLSearchParams(entries.map(([key, value]) => [key, String(value)])).toString()}`
}

/** Se emite cuando la API rechaza una sesión abierta (token vencido o revocado). */
export const SESSION_EXPIRED_EVENT = 'calidad-software:session-expired'

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenStore.get()
  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    })
  } catch {
    // Sin conexión o servidor caído: un mensaje en español en lugar de «Failed to fetch».
    throw new ApiError(0, {})
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as ErrorPayload
    // Con una sesión abierta, un 401 significa que venció: se cierra para volver al ingreso.
    if (response.status === 401 && token) {
      tokenStore.clear()
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
    }
    throw new ApiError(response.status, payload)
  }

  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

/** Descarga con la sesión del usuario un archivo de la API y lo guarda con `filename`. */
export async function downloadFile(path: string, filename: string): Promise<void> {
  const token = tokenStore.get()
  const response = await fetch(`${API_URL}${path}`, {
    headers: { Accept: '*/*', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  })
  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as ErrorPayload
    throw new ApiError(response.status, payload)
  }

  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  // Se libera después para que el navegador alcance a iniciar la descarga.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const api = {
  async login(email: string, password: string): Promise<LoginData> {
    const response = await request<Resource<LoginData>>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, device_name: 'frontend-web' }),
    })
    return response.data
  },

  async completeTwoFactor(input: { code?: string; recovery_code?: string }): Promise<LoginData> {
    const challengeToken = challengeStore.get()
    if (!challengeToken) throw new Error('El desafío de autenticación expiró.')

    const response = await request<Resource<LoginData>>('/api/v1/auth/two-factor-challenge', {
      method: 'POST',
      headers: { Authorization: `Bearer ${challengeToken}` },
      body: JSON.stringify(input),
    })
    return response.data
  },

  forgotPassword: (email: string) => request<{ message: string }>('/api/v1/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  }),

  resetPassword: (input: {
    email: string
    token: string
    password: string
    password_confirmation: string
  }) => request<{ message: string }>('/api/v1/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(input),
  }),

  sendVerification: () => request<{ message: string }>('/api/v1/auth/email/verification-notification', {
    method: 'POST',
  }),

  verifyEmail: (id: string, hash: string, query: string) => request<{ message: string }>(
    `/api/v1/auth/email/verify/${encodeURIComponent(id)}/${encodeURIComponent(hash)}?${query}`,
  ),

  async completeProfile(input: {
    identification: string
    first_names: string
    last_names: string
    phone: string
    password?: string
    password_confirmation?: string
    /** Obligatorios para los estudiantes. */
    faculty_id?: number
    career_id?: number
    cycle_id?: number
  }): Promise<User> {
    const response = await request<Resource<User>>('/api/v1/auth/profile/complete', {
      method: 'PUT',
      body: JSON.stringify(input),
    })
    return response.data
  },

  /** Registra que el usuario ya vio una guía del tutorial. */
  async completeTour(tour: string): Promise<User> {
    const response = await request<Resource<User>>('/api/v1/auth/tours/complete', { method: 'POST', body: JSON.stringify({ tour }) })
    return response.data
  },

  async academicOptions(): Promise<readonly AcademicFacultyOption[]> {
    const response = await request<{ data: readonly AcademicFacultyOption[] }>('/api/v1/auth/profile/academic-options')
    return response.data
  },

  async currentUser(): Promise<User> {
    const response = await request<Resource<User>>('/api/v1/auth/user')
    return response.data
  },

  logout: () => request<void>('/api/v1/auth/logout', { method: 'DELETE' }),

  async listUsers(params?: Omit<ListParams, 'status'> & { role?: string; careerId?: number; status?: 'active' | 'pending' | 'inactive' }): Promise<PaginatedResourceCollection<User, UserPaginationMeta>> {
    const query = buildQuery({ page: params?.page, search: params?.search, role: params?.role, status: params?.status, career_id: params?.careerId })
    return request<PaginatedResourceCollection<User, UserPaginationMeta>>(`/api/v1/users${query}`)
  },

  async createUser(input: CreateUserInput): Promise<User> {
    const response = await request<Resource<User>>('/api/v1/users', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    return response.data
  },

  async updateUser(id: number, input: UpdateUserInput): Promise<User> {
    const response = await request<Resource<User>>(`/api/v1/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
    return response.data
  },

  async deactivateUser(id: number): Promise<User> {
    const response = await request<Resource<User>>(`/api/v1/users/${id}/deactivate`, {
      method: 'PATCH',
    })
    return response.data
  },

  async activateUser(id: number): Promise<User> {
    const response = await request<Resource<User>>(`/api/v1/users/${id}/activate`, {
      method: 'PATCH',
    })
    return response.data
  },

  async listFaculties(params?: ListParams): Promise<PaginatedResourceCollection<Faculty>> {
    const query = buildQuery({ page: params?.page, search: params?.search, status: params?.status })
    return request<PaginatedResourceCollection<Faculty>>(`/api/v1/admin/faculties${query}`)
  },

  async listActiveFaculties(): Promise<readonly Faculty[]> {
    const response = await request<ResourceCollection<Faculty>>('/api/v1/admin/faculties?all=1')
    return response.data
  },

  async createFaculty(input: FacultyInput): Promise<Faculty> {
    const response = await request<Resource<Faculty>>('/api/v1/faculties', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    return response.data
  },

  async updateFaculty(id: number, input: FacultyInput): Promise<Faculty> {
    const response = await request<Resource<Faculty>>(`/api/v1/faculties/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
    return response.data
  },

  async deactivateFaculty(id: number): Promise<Faculty> {
    const response = await request<Resource<Faculty>>(`/api/v1/faculties/${id}/deactivate`, {
      method: 'PATCH',
    })
    return response.data
  },

  async activateFaculty(id: number): Promise<Faculty> {
    const response = await request<Resource<Faculty>>(`/api/v1/faculties/${id}/activate`, {
      method: 'PATCH',
    })
    return response.data
  },

  async listCareers(params?: ListParams & { facultyId?: number }): Promise<PaginatedResourceCollection<Career>> {
    const query = buildQuery({ page: params?.page, search: params?.search, faculty_id: params?.facultyId, status: params?.status })
    return request<PaginatedResourceCollection<Career>>(`/api/v1/admin/careers${query}`)
  },

  async listActiveCareers(facultyId?: number): Promise<readonly Career[]> {
    const query = buildQuery({ all: 1, faculty_id: facultyId })
    const response = await request<ResourceCollection<Career>>(`/api/v1/admin/careers${query}`)
    return response.data
  },

  async createCareer(input: CareerInput): Promise<Career> {
    const response = await request<Resource<Career>>('/api/v1/admin/careers', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    return response.data
  },

  async updateCareer(id: number, input: CareerInput): Promise<Career> {
    const response = await request<Resource<Career>>(`/api/v1/admin/careers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
    return response.data
  },

  async deactivateCareer(id: number): Promise<Career> {
    const response = await request<Resource<Career>>(`/api/v1/admin/careers/${id}/deactivate`, {
      method: 'PATCH',
    })
    return response.data
  },

  async activateCareer(id: number): Promise<Career> {
    const response = await request<Resource<Career>>(`/api/v1/admin/careers/${id}/activate`, {
      method: 'PATCH',
    })
    return response.data
  },

  async listCycles(params?: ListParams & { careerId?: number }): Promise<PaginatedResourceCollection<Cycle>> {
    const query = buildQuery({ page: params?.page, search: params?.search, career_id: params?.careerId, status: params?.status })
    return request<PaginatedResourceCollection<Cycle>>(`/api/v1/admin/cycles${query}`)
  },

  async createCycle(input: CycleInput): Promise<Cycle> {
    const response = await request<Resource<Cycle>>('/api/v1/admin/cycles', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    return response.data
  },

  async updateCycle(id: number, input: CycleInput): Promise<Cycle> {
    const response = await request<Resource<Cycle>>(`/api/v1/admin/cycles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
    return response.data
  },

  async deactivateCycle(id: number): Promise<Cycle> {
    const response = await request<Resource<Cycle>>(`/api/v1/admin/cycles/${id}/deactivate`, {
      method: 'PATCH',
    })
    return response.data
  },

  async activateCycle(id: number): Promise<Cycle> {
    const response = await request<Resource<Cycle>>(`/api/v1/admin/cycles/${id}/activate`, {
      method: 'PATCH',
    })
    return response.data
  },

  async listAcademicPeriods(params?: ListParams): Promise<PaginatedResourceCollection<AcademicPeriod>> {
    const query = buildQuery({ page: params?.page, search: params?.search, status: params?.status })
    return request<PaginatedResourceCollection<AcademicPeriod>>(`/api/v1/admin/academic-periods${query}`)
  },

  async listMonitoringLogs(params?: ListParams & { readonly type?: MonitoringLogType }): Promise<PaginatedResourceCollection<MonitoringLog>> {
    const query = buildQuery({ page: params?.page, search: params?.search, type: params?.type })
    return request<PaginatedResourceCollection<MonitoringLog>>(`/api/v1/admin/monitoring${query}`)
  },

  async createAcademicPeriod(input: AcademicPeriodInput): Promise<AcademicPeriod> {
    const response = await request<Resource<AcademicPeriod>>('/api/v1/admin/academic-periods', {
      method: 'POST',
      body: JSON.stringify({
        nombre: input.name,
        fecha_inicio: input.start_date,
        fecha_fin: input.end_date,
        name: input.name,
        start_date: input.start_date,
        end_date: input.end_date,
      }),
    })
    return response.data
  },

  async updateAcademicPeriod(id: number, input: AcademicPeriodInput): Promise<AcademicPeriod> {
    const response = await request<Resource<AcademicPeriod>>(`/api/v1/admin/academic-periods/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        nombre: input.name,
        fecha_inicio: input.start_date,
        fecha_fin: input.end_date,
        name: input.name,
        start_date: input.start_date,
        end_date: input.end_date,
      }),
    })
    return response.data
  },

  async activateAcademicPeriod(id: number): Promise<AcademicPeriod> {
    const response = await request<Resource<AcademicPeriod>>(`/api/v1/admin/academic-periods/${id}/activate`, {
      method: 'PATCH',
    })
    return response.data
  },

  async listModalities(page = 1): Promise<PaginatedResourceCollection<Modality>> {
    const query = page > 1 ? `?page=${page}` : ''
    return request<PaginatedResourceCollection<Modality>>(`/api/v1/admin/modalities${query}`)
  },

  async createModality(input: ModalityInput): Promise<Modality> {
    const response = await request<Resource<Modality>>('/api/v1/admin/modalities', {
      method: 'POST',
      body: JSON.stringify({
        nombre: input.name,
        name: input.name,
      }),
    })
    return response.data
  },

  async updateModality(id: number, input: ModalityInput): Promise<Modality> {
    const response = await request<Resource<Modality>>(`/api/v1/admin/modalities/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        nombre: input.name,
        name: input.name,
      }),
    })
    return response.data
  },

  async deactivateModality(id: number): Promise<Modality> {
    const response = await request<Resource<Modality>>(`/api/v1/admin/modalities/${id}/deactivate`, {
      method: 'PATCH',
    })
    return response.data
  },

  async activateModality(id: number): Promise<Modality> {
    const response = await request<Resource<Modality>>(`/api/v1/admin/modalities/${id}/activate`, {
      method: 'PATCH',
    })
    return response.data
  },

  async listSections(page = 1): Promise<PaginatedResourceCollection<Section>> {
    const query = page > 1 ? `?page=${page}` : ''
    return request<PaginatedResourceCollection<Section>>(`/api/v1/admin/sections${query}`)
  },

  async createSection(input: SectionInput): Promise<Section> {
    const response = await request<Resource<Section>>('/api/v1/admin/sections', {
      method: 'POST',
      body: JSON.stringify({
        nombre: input.name,
        name: input.name,
      }),
    })
    return response.data
  },

  async updateSection(id: number, input: SectionInput): Promise<Section> {
    const response = await request<Resource<Section>>(`/api/v1/admin/sections/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        nombre: input.name,
        name: input.name,
      }),
    })
    return response.data
  },

  async deactivateSection(id: number): Promise<Section> {
    const response = await request<Resource<Section>>(`/api/v1/admin/sections/${id}/deactivate`, {
      method: 'PATCH',
    })
    return response.data
  },

  async activateSection(id: number): Promise<Section> {
    const response = await request<Resource<Section>>(`/api/v1/admin/sections/${id}/activate`, {
      method: 'PATCH',
    })
    return response.data
  },
}

export type BulkImportType = 'users' | 'faculties' | 'careers' | 'cycles' | 'academic-periods' | 'subjects' | 'teachers' | 'students' | 'sections'

export interface BulkImport {
  readonly id: number
  readonly type: BulkImportType
  readonly status: 'pending' | 'processing' | 'done' | 'failed'
  readonly total_rows: number
  readonly created_count: number
  /** Filas omitidas porque sus datos ya están registrados en el sistema. */
  readonly skipped_count?: number
  readonly failed_count: number
  readonly errors: readonly BulkImportRowMessage[]
  /** Avisos de las filas omitidas por estar ya registradas. */
  readonly warnings?: readonly BulkImportRowMessage[]
}

export interface BulkImportRowMessage {
  readonly row: number
  readonly messages: readonly string[]
}

export const importsApi = {
  async upload(type: BulkImportType, file: File): Promise<BulkImport> {
    const body = new FormData()
    body.append('file', file)
    const response = await request<Resource<BulkImport>>(`/api/v1/imports/${type}`, { method: 'POST', body })
    return response.data
  },

  async status(id: number): Promise<BulkImport> {
    const response = await request<Resource<BulkImport>>(`/api/v1/imports/${id}`)
    return response.data
  },

  /** `instructions` (líneas de comentario) se antepone al CSV de la plantilla. */
  async downloadTemplate(type: BulkImportType, instructions = ''): Promise<void> {
    const token = tokenStore.get()
    const response = await fetch(`${API_URL}/api/v1/imports/${type}/template`, {
      headers: { Accept: 'text/csv', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    })
    if (!response.ok) throw new ApiError(response.status, {})

    const csv = (await response.text()).replace(/^\uFEFF/, '')
    const url = URL.createObjectURL(new Blob(['\uFEFF', instructions, csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `plantilla-${type}.csv`
    link.click()
    URL.revokeObjectURL(url)
  },
}

/** Aviso de una acción del sistema que afecta al usuario (campana). */
export interface AppNotification {
  readonly id: string
  readonly kind: string
  readonly title: string
  readonly body: string
  /** Pantalla del panel a la que lleva el aviso, p. ej. /panel/student-tutorings. */
  readonly url: string | null
  readonly read_at: string | null
  readonly created_at: string | null
}

export const notificationsApi = {
  async list(): Promise<{ data: readonly AppNotification[]; unreadCount: number }> {
    const response = await request<{ data: AppNotification[]; meta: { unread_count: number } }>('/api/v1/notifications?per_page=20')
    return { data: response.data, unreadCount: response.meta.unread_count }
  },

  async unreadCount(): Promise<number> {
    const response = await request<Resource<{ unread_count: number }>>('/api/v1/notifications/unread-count')
    return response.data.unread_count
  },

  async markAsRead(id: string): Promise<AppNotification> {
    const response = await request<Resource<AppNotification>>(`/api/v1/notifications/${id}/read`, { method: 'PATCH' })
    return response.data
  },

  markAllAsRead: () => request<void>('/api/v1/notifications/read-all', { method: 'PATCH' }),
}
