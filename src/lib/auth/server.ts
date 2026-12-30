import { neon } from '@neondatabase/serverless';
import { createNeonAuth } from '@neon/auth/next/server';

const baseUrl = process.env.NEON_AUTH_BASE_URL;
const cookieSecret = process.env.NEON_AUTH_COOKIE_SECRET;

if (!baseUrl) throw new Error('Missing required environment variable: NEON_AUTH_BASE_URL');
if (!cookieSecret || cookieSecret.length < 32) throw new Error('NEON_AUTH_COOKIE_SECRET must contain at least 32 characters');

export const auth = createNeonAuth({ baseUrl, cookies: { secret: cookieSecret } });

/** Server-side authorization for the DanooB control panel. Navigation visibility is never a security boundary. */
export async function getAdminSession() {
  const { data: session } = await auth.getSession();
  if (!session?.user) return null;
  const role = (session.user as typeof session.user & { role?: string }).role;
  return role === 'admin' ? session : null;
}

/** Curriculum sources may be uploaded only by a platform admin or an active school supporter. */
export async function getCurriculumUploadSession() {
  const { data: session } = await auth.getSession();
  if (!session?.user) return null;
  const user = session.user as typeof session.user & { id: string; role?: string };
  if (user.role === 'admin') return session;

  const connectionString = process.env.DANOO_DATABASE_URL;
  if (!connectionString) return null;
  const sql = neon(connectionString);
  const rows = await sql`
    SELECT 1
    FROM danoob.app_users au
    JOIN danoob.school_memberships sm ON sm.user_id = au.id
    WHERE au.identity_provider = 'neon_auth'
      AND au.identity_subject = ${user.id}
      AND sm.status = 'active'
      AND sm.role = 'supporter'
    LIMIT 1
  `;
  return rows.length > 0 ? session : null;
}
