/**
 * /admin — server-gated operations dashboard.
 *
 * The server reads the signed HttpOnly session cookie and renders either the
 * sign-in gate or the dashboard. No client JavaScript ever sees ADMIN_TOKEN or
 * any other server secret.
 */

import { cookies } from 'next/headers';
import {
  ADMIN_COOKIE,
  adminAuthStatus,
  verifyAdminSession,
} from '@/lib/adminAuth';
import { AdminDashboard } from './AdminDashboard';
import { AdminLogin } from './AdminLogin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const store = await cookies();
  const status = adminAuthStatus();
  const authenticated =
    status.configured && verifyAdminSession(store.get(ADMIN_COOKIE)?.value);

  if (!authenticated) {
    return <AdminLogin configured={status.configured} reason={status.reason} />;
  }
  return <AdminDashboard />;
}
