/**
 * GET /api/admin/overview — authenticated operations snapshot for `/admin`.
 *
 * Returns aggregated metrics, a 30-day series, status/channel summaries,
 * upcoming harvest & cold-chain batches, and the newest order ledger. Only
 * booleans for integration configuration are returned; no env values leak.
 */

import { NextResponse } from 'next/server';
import { adminAuthFailure, adminAuthStatus, authorizeAdminRequest } from '@/lib/adminAuth';
import { buildAdminOverview } from '@/lib/adminReport';
import { listOrders } from '@/lib/ordersStore';
import { NO_STORE, errorSummary } from '@/lib/api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const auth = authorizeAdminRequest(request);
    if (!auth.ok) return adminAuthFailure(auth.code);

    const listed = await listOrders(300);
    if (!listed.ok) {
      console.error('[admin/overview] storage unavailable', listed.failures);
      return NextResponse.json(
        {
          ok: false,
          error: 'storage_unavailable',
          message:
            'The order ledger database could not be reached. Check MongoDB/Supabase connectivity and try again.',
        },
        { status: 503, headers: NO_STORE },
      );
    }

    const overview = buildAdminOverview(listed, {
      adminConfigured: adminAuthStatus().configured,
    });

    return NextResponse.json({ ok: true, overview }, { headers: NO_STORE });
  } catch (error) {
    console.error('[admin/overview] unexpected GET error', errorSummary(error));
    return NextResponse.json(
      { ok: false, error: 'server_error', message: 'Could not build the operations overview.' },
      { status: 500, headers: NO_STORE },
    );
  }
}
