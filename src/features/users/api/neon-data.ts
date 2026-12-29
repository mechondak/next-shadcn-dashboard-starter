import 'server-only';
import { neon } from '@neondatabase/serverless';

export type AdminUserRow = { id: string; displayName: string; email: string | null; status: string; roles: string[]; createdAt: string };

export async function getAdminUsers(): Promise<AdminUserRow[] | null> {
  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return null;
  try {
    const sql = neon(connectionString);
    const rows = await sql`
      SELECT u.id, u.display_name, u.email, u.status, u.created_at,
        COALESCE(array_agg(DISTINCT sm.role) FILTER (WHERE sm.role IS NOT NULL), ARRAY[]::text[]) AS roles
      FROM danoob.app_users u
      LEFT JOIN danoob.school_memberships sm ON sm.user_id = u.id
      GROUP BY u.id, u.display_name, u.email, u.status, u.created_at
      ORDER BY u.created_at DESC LIMIT 200
    `;
    return rows.map((row) => ({ id: String(row.id), displayName: String(row.display_name), email: row.email ? String(row.email) : null, status: String(row.status), roles: Array.isArray(row.roles) ? row.roles.map(String) : [], createdAt: new Date(String(row.created_at)).toISOString() }));
  } catch (error) { console.error('[danoob:admin-users] Failed to load account directory', error); return null; }
}
