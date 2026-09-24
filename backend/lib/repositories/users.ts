import { query } from '../db'
import { Rol, Usuario } from '../types'

export async function findUserByEmail(email: string): Promise<Usuario | null> {
  const result = await query<Usuario>(
    'SELECT * FROM usuarios WHERE email = $1 AND activo = true',
    [email.toLowerCase()],
  )
  return result.rows[0] ?? null
}

export async function findUserById(id: string): Promise<Usuario | null> {
  const result = await query<Usuario>(
    'SELECT * FROM usuarios WHERE id = $1 AND activo = true',
    [id],
  )
  return result.rows[0] ?? null
}

export async function createUser(
  email: string,
  passwordHash: string,
  nombre: string,
  rol: Rol = 'participant',
): Promise<Usuario> {
  const result = await query<Usuario>(
    `INSERT INTO usuarios (email, password_hash, nombre, rol)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [email.toLowerCase(), passwordHash, nombre, rol],
  )
  return result.rows[0]
}

export async function listUsers(filters: { rol?: Rol } = {}): Promise<Usuario[]> {
  const conditions: string[] = ['activo = true']
  const values: unknown[] = []

  if (filters.rol) {
    values.push(filters.rol)
    conditions.push(`rol = $${values.length}`)
  }

  const result = await query<Usuario>(
    `SELECT * FROM usuarios WHERE ${conditions.join(' AND ')} ORDER BY created_at DESC`,
    values,
  )
  return result.rows
}

export async function updateUserRol(id: string, rol: Rol): Promise<Usuario | null> {
  const result = await query<Usuario>(
    'UPDATE usuarios SET rol = $1 WHERE id = $2 AND activo = true RETURNING *',
    [rol, id],
  )
  return result.rows[0] ?? null
}
