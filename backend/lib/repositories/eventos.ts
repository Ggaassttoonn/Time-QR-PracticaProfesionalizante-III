import { query } from '../db'
import { Evento, EventoEstado } from '../types'

export type CreateEventoInput = {
  organizador_id: string
  nombre: string
  descripcion?: string | null
  lugar: string
  fecha_hora: Date
  aforo: number
  imagen_url?: string | null
}

export type UpdateEventoInput = Partial<Omit<CreateEventoInput, 'organizador_id'>>

export async function createEvento(input: CreateEventoInput): Promise<Evento> {
  const result = await query<Evento>(
    `INSERT INTO eventos (organizador_id, nombre, descripcion, lugar, fecha_hora, aforo, imagen_url)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      input.organizador_id,
      input.nombre,
      input.descripcion ?? null,
      input.lugar,
      input.fecha_hora,
      input.aforo,
      input.imagen_url ?? null,
    ],
  )
  return result.rows[0]
}

export async function findEventoById(id: string): Promise<Evento | null> {
  const result = await query<Evento>('SELECT * FROM eventos WHERE id = $1', [id])
  return result.rows[0] ?? null
}

export async function listEventos(filters: {
  organizador_id?: string
  rol?: 'admin' | 'organizer' | 'staff' | 'participant'
  estado?: EventoEstado
} = {}): Promise<Evento[]> {
  const conditions: string[] = []
  const values: unknown[] = []

  if (filters.estado) {
    values.push(filters.estado)
    conditions.push(`estado = $${values.length}`)
  }

  if (filters.rol === 'participant' || filters.rol === 'staff') {
    values.push('publicado')
    conditions.push(`estado = $${values.length}`)
  } else if (filters.rol === 'organizer' && filters.organizador_id) {
    values.push('publicado')
    values.push(filters.organizador_id)
    conditions.push(`(estado = $${values.length - 1} OR organizador_id = $${values.length})`)
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''
  const result = await query<Evento>(
    `SELECT * FROM eventos ${whereClause} ORDER BY fecha_hora ASC`,
    values,
  )
  return result.rows
}

export async function updateEvento(id: string, input: UpdateEventoInput): Promise<Evento | null> {
  const sets: string[] = []
  const values: unknown[] = []

  if (input.nombre !== undefined) {
    values.push(input.nombre)
    sets.push(`nombre = $${values.length}`)
  }
  if (input.descripcion !== undefined) {
    values.push(input.descripcion)
    sets.push(`descripcion = $${values.length}`)
  }
  if (input.lugar !== undefined) {
    values.push(input.lugar)
    sets.push(`lugar = $${values.length}`)
  }
  if (input.fecha_hora !== undefined) {
    values.push(input.fecha_hora)
    sets.push(`fecha_hora = $${values.length}`)
  }
  if (input.aforo !== undefined) {
    values.push(input.aforo)
    sets.push(`aforo = $${values.length}`)
  }
  if (input.imagen_url !== undefined) {
    values.push(input.imagen_url)
    sets.push(`imagen_url = $${values.length}`)
  }

  if (sets.length === 0) return findEventoById(id)

  values.push(id)
  const result = await query<Evento>(
    `UPDATE eventos SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING *`,
    values,
  )
  return result.rows[0] ?? null
}

export async function updateEventoEstado(id: string, estado: EventoEstado): Promise<Evento | null> {
  const result = await query<Evento>(
    'UPDATE eventos SET estado = $1 WHERE id = $2 RETURNING *',
    [estado, id],
  )
  return result.rows[0] ?? null
}
