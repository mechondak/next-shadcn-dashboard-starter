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