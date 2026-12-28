/**
 * Authenticated Flabs Lifecycle Webhook Receiver (/api/webhooks/flabs).
 * Persists only non-sensitive operational booking/report states into KV.
 */

import {
  type BookingSnapshot,
  type Env,
  type RequestTrace,
  type RespondFn,
  logTrace,
  parseJsonBody,
  pruneSet,
  safeKvGet,
  safeKvPut,
  sha256Hex,
  timingSafeEqual,
} from './flabs-shared';

const MAX_WEBHOOK_BYTES = 32_768;
const BOOKING_KV_TTL_SEC = 30 * 24 * 60 * 60;
const DEDUP_KV_TTL_SEC = 7 * 24 * 60 * 60;

const LIFECYCLE_EVENTS = new Set([
  'bill.created',
  'bill.deleted',
  'bill.completed',
  'report.completed',
  'lead.created',
  'booking.created',
  'booking.phlebotomist_assigned',
  'booking.phlebotomist_started_journey',
  'booking.phlebotomist_arrived',
  'booking.phlebotomist_sample_collected',
  'booking.phlebotomist_sample_submitted',
  'booking.rescheduled',
  'booking.cancelled',
]);

const WHATSAPP_OVERRIDE_EVENTS = new Set([
  'report.send',
  'bill.send',
  'booking.send',
  'phlebotomist.send',
  'quotation.send',
]);

const seenEventDigests = new Set<string>();

/** Verifies shared token and updates operational booking status snapshots. */
export async function handleFlabsWebhook(params: {
  request: Request;
  requestUrl: URL;
  env: Env;
  trace: RequestTrace;
  respond: RespondFn;
}): Promise<Response> {
  const { request, requestUrl, env, trace, respond } = params;
  if (request.method !== 'POST') {
    return respond({ error: 'Method not allowed.' }, 405);
  }

  const expectedToken = env.FLABS_WEBHOOK_TOKEN?.trim();
  if (!expectedToken) {
    return respond({ error: 'Webhook endpoint is not configured.' }, 503);
  }

  const presentedToken =
    request.headers.get('X-Webhook-Token')?.trim() ||
    requestUrl.searchParams.get('token')?.trim() ||
    '';
  if (!presentedToken || !timingSafeEqual(presentedToken, expectedToken)) {
    logTrace('warn', 'webhook.unauthorized', trace, { status: 401 });
    return respond({ error: 'Unauthorized webhook request.' }, 401);
  }

  const parsed = await parseJsonBody(request, MAX_WEBHOOK_BYTES);
  if (!parsed.body) {
    return respond({ error: parsed.errorMessage }, parsed.errorStatus || 400);
  }

  const eventType = typeof parsed.body.eventType === 'string' ? parsed.body.eventType.trim() : '';
  if (WHATSAPP_OVERRIDE_EVENTS.has(eventType)) {
    logTrace('warn', 'webhook.ignored_whatsapp_override', trace, { status: 200 });
    return respond({ ok: true, ignored: eventType }, 200);
  }
  if (!LIFECYCLE_EVENTS.has(eventType)) {
    return respond({ error: 'Unsupported webhook eventType.' }, 400);
  }

  const eventTime = String(parsed.body.eventTime ?? '');
  const data = (parsed.body.data && typeof parsed.body.data === 'object' ? parsed.body.data : {}) as Record<string, unknown>;
  const integratorID =
    typeof parsed.body.integratorID === 'string'
      ? parsed.body.integratorID.trim()
      : typeof data.integratorID === 'string'
        ? data.integratorID.trim()
        : '';
  const leadIdDirect = typeof data.leadID === 'string' ? data.leadID.trim() : '';
  const billId = typeof data.billID === 'string' ? data.billID.trim() : '';
  const reportId = typeof data.reportID === 'string' ? data.reportID.trim() : '';
  const entityKey = leadIdDirect || billId || reportId || integratorID;

  const dedupDigest = await sha256Hex(`${eventType}:${eventTime}:${entityKey}`);
  const kvDedupKey = `ev:${dedupDigest}`;
  if (seenEventDigests.has(dedupDigest) || (await safeKvGet(env.REPORT_STATE, kvDedupKey, trace)) === '1') {
    return respond({ ok: true, deduplicated: true }, 200);
  }
  pruneSet(seenEventDigests);
  seenEventDigests.add(dedupDigest);
  await safeKvPut(env.REPORT_STATE, kvDedupKey, '1', DEDUP_KV_TTL_SEC, trace);

  let leadId = leadIdDirect;
  if (!leadId && integratorID) {
    leadId = (await safeKvGet(env.REPORT_STATE, `int:${await sha256Hex(integratorID)}`, trace)) || '';
  }

  if (leadId) {
    const kvBookKey = `bk:${await sha256Hex(leadId)}`;
    const existingRaw = await safeKvGet(env.REPORT_STATE, kvBookKey, trace);
    const existing: BookingSnapshot = existingRaw
      ? (JSON.parse(existingRaw) as BookingSnapshot)
      : {
          leadId,
          integratorID,
          branchID: typeof parsed.body.labID === 'string' ? parsed.body.labID : '',
          bookingType: data.bookingType === 'Lab Visit' ? 'Lab Visit' : 'Home Collection',
          bookingStatus: 'Scheduled',
          scheduledAt: typeof data.scheduledAt === 'string' ? data.scheduledAt : '',
          updatedAt: new Date().toISOString(),
        };

    const nextPhlebo =
      data.phlebotomist && typeof data.phlebotomist === 'object'
        ? {
            name: String((data.phlebotomist as { name?: unknown }).name || '').trim(),
            ...(typeof (data.phlebotomist as { contact?: unknown }).contact === 'number'
              ? { contact: (data.phlebotomist as { contact: number }).contact }
              : {}),
          }
        : data.phlebotomist === null
          ? null
          : existing.phlebotomist;

    let nextBookingStatus = typeof data.bookingStatus === 'string' ? data.bookingStatus : existing.bookingStatus;
    let nextReportReady = existing.reportReady;
    if (eventType === 'bill.created') {
      nextBookingStatus = 'Registered & In Progress';
    } else if (eventType === 'report.completed') {
      nextReportReady = true;
      if (existing.bookingStatus !== 'Report Ready') {
        nextBookingStatus = 'Partially Ready';
      }
    } else if (eventType === 'bill.completed') {
      nextBookingStatus = 'Report Ready';
      nextReportReady = true;
    } else if (eventType === 'bill.deleted') {
      nextBookingStatus = 'Cancelled / Removed';
      nextReportReady = false;
    }

    const updated: BookingSnapshot = {
      ...existing,
      bookingStatus: nextBookingStatus,
      ...(typeof data.billID === 'string' ? { billID: data.billID.trim() } : {}),
      ...(typeof data.scheduledAt === 'string' ? { scheduledAt: data.scheduledAt } : {}),
      ...(data.phleboStatus !== undefined
        ? { phleboStatus: typeof data.phleboStatus === 'string' ? data.phleboStatus : null }
        : {}),
      ...(nextPhlebo !== undefined ? { phlebotomist: nextPhlebo } : {}),
      reportReady: nextReportReady,
      lastEventType: eventType,
      updatedAt: new Date().toISOString(),
    };
    await safeKvPut(env.REPORT_STATE, kvBookKey, JSON.stringify(updated), BOOKING_KV_TTL_SEC, trace);
  }

  logTrace('info', 'webhook.processed', trace, { status: 200 });
  return respond({ ok: true, received: eventType }, 200);
}
