import 'server-only';
import { query } from '@/lib/db/client';
import { mapUser } from '@/lib/db/rows';
import type { User } from '@/types/domain';

interface UserWithHashRow {
  id: string;
  name: string;
  email: string;
  role: string;
  password_hash: string;
  created_at: Date;
}

export async function findUserByEmail(email: string): Promise<(User & { passwordHash: string }) | null> {
  const rows = await query<UserWithHashRow>(
    'SELECT id, name, email, role, password_hash, created_at FROM users WHERE lower(email) = lower($1) LIMIT 1',
    [email]
  );
  const row = rows[0];
  if (!row) return null;
  return { ...mapUser(row), passwordHash: row.password_hash };
}

export async function findUserById(id: string): Promise<User | null> {
  const rows = await query('SELECT id, name, email, role, created_at FROM users WHERE id = $1 LIMIT 1', [id]);
  return rows[0] ? mapUser(rows[0]) : null;
}

export async function createUser(input: { name: string; email: string; passwordHash: string }): Promise<User> {
  const rows = await query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, lower($2), $3)
     RETURNING id, name, email, role, created_at`,
    [input.name, input.email, input.passwordHash]
  );
  return mapUser(rows[0]);
}
