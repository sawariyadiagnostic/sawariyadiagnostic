/**
 * Flabs Pre-Booking & Slot Proxy Routes (/api/crm/*).
 * Pushes patient home-collection & walk-in requests into Flabs Reception Pre-Bookings (/client/billing/create)
 * and serves HMAC-protected webhook status lookups.
 */

import {
  type BookingSnapshot,
  type Env,
  type RequestTrace,
  type RespondFn,
  UPSTREAM_RETRY_AFTER_SEC,
  checkWindowLimit,
  fetchWithLabToken,
  logTrace,
  normalizeIndianMobile,
  parseJsonBody,
  pruneMap,
  resolveBranches,
  resolvePrimaryBranchId,
  safeKvGet,
  safeKvPut,
  safeReadErrorDetail,
  safeReadJson,
  sha256Hex,
  signHmacPayload,
  verifyHmacPayload,
} from './flabs-shared';
import { verifyTurnstileToken } from './turnstile';

const MAX_CRM_BODY_BYTES = 16_384;
const IP_WINDOW_MS = 10 * 60_000;
const MAX_IP_BOOKINGS = 10;
const BOOKING_TOKEN_TTL_MS = 30 * 24 * 60 * 60_000;
const BOOKING_KV_TTL_SEC = 30 * 24 * 60 * 60;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const TRACKING_PURPOSE = 'sawariya-booking-track-v1';

interface FlabsCatalogEntry {
  id: string;
  name: string;
  code: string;
}

interface BranchCatalog {
  tests: FlabsCatalogEntry[];
  packages: FlabsCatalogEntry[];
  expiresAt: number;
}

type BookingTrackClaims = {
  leadId: string;
  branchID: string;
  integratorID: string;
};

const ipBookingAttempts = new Map<string, { count: number; resetAt: number }>();
const catalogCache = new Map<string, BranchCatalog>();

function normalizeCatalogKey(raw: string): string {
  return raw.toLowerCase().replace(/\s+/g, ' ').trim();
}

async function getBranchCatalog(
  env: Env,
  branchID: string,
  trace: RequestTrace,
): Promise<BranchCatalog> {
  const cached = catalogCache.get(branchID);
  if (cached && Date.now() < cached.expiresAt) return cached;

  const [tRes, pRes] = await Promise.all([
    fetchWithLabToken(env, `/client/crm/tests?branchID=${encodeURIComponent(branchID)}`, { method: 'GET' }, trace),
    fetchWithLabToken(env, `/client/crm/packages?branchID=${encodeURIComponent(branchID)}`, { method: 'GET' }, trace),
  ]);

  const testsJson = tRes.ok
    ? await safeReadJson<{ tests?: Array<{ _id?: string; name?: string; code?: string }> }>(tRes, trace)
    : null;
  const pkgsJson = pRes.ok
    ? await safeReadJson<{ packages?: Array<{ _id?: string; name?: string; code?: string }> }>(pRes, trace)
    : null;

  const catalog: BranchCatalog = {
    tests: (testsJson?.tests || [])
      .filter((t): t is { _id: string; name: string; code?: string } => Boolean(t._id && t.name))
      .map((t) => ({ id: t._id, name: t.name, code: (t.code || '').trim() })),
    packages: (pkgsJson?.packages || [])
      .filter((p): p is { _id: string; name: string; code?: string } => Boolean(p._id && p.name))
      .map((p) => ({ id: p._id, name: p.name, code: (p.code || '').trim() })),
    expiresAt: Date.now() + 15 * 60_000,
  };
  pruneMap(catalogCache);
  catalogCache.set(branchID, catalog);
  return catalog;
}

function matchPreBookingItems(items: Array<{ name: string; price?: number }>, catalog: BranchCatalog) {
  const mapped_tests: Array<{ id: string }> = [];
  const mapped_packages: Array<{ id: string }> = [];
  const unmapped_tests: string[] = [];

  for (const item of items) {
    const cleanName = item.name.trim().slice(0, 120);
    if (!cleanName) continue;
    const key = normalizeCatalogKey(cleanName);
    const matchedPkg = catalog.packages.find((p) => normalizeCatalogKey(p.name) === key);
    if (matchedPkg) {
      mapped_packages.push({ id: matchedPkg.id });
      continue;
    }
    const matchedTest = catalog.tests.find(
      (t) => normalizeCatalogKey(t.name) === key || (t.code && normalizeCatalogKey(t.code) === key),
    );
    if (matchedTest) {
      mapped_tests.push({ id: matchedTest.id });
      continue;
    }
    unmapped_tests.push(cleanName);
  }

  return { mapped_tests, mapped_packages, unmapped_tests };
}

function buildClinicalNote(params: {
  bookingType: string;
  preferredDate: string;
  preferredSlot: string;
  notes: string;
}): string {
  const parts = [`Mode: ${params.bookingType}`, `Preferred Slot: ${params.preferredDate} (${params.preferredSlot})`];
  if (params.notes) parts.push(`Notes: ${params.notes}`);
  return parts.join(' | ').slice(0, 480);
}

async function handleStatusLookup(requestUrl: URL, env: Env, trace: RequestTrace, respond: RespondFn) {
  const trackingToken = (requestUrl.searchParams.get('trackingToken') || '').trim();
  const claims = trackingToken
    ? await verifyHmacPayload<BookingTrackClaims>(TRACKING_PURPOSE, trackingToken, env.FLABS_CLIENT_SECRET)
    : null;
  if (!claims?.leadId) {
    return respond({ error: 'Invalid or expired booking tracking link.' }, 401);
  }
  const raw = await safeKvGet(env.REPORT_STATE, `bk:${await sha256Hex(claims.leadId)}`, trace);
  if (!raw) {
    return respond({ preBookingID: claims.leadId, bookingStatus: 'Pre-Booked', reportReady: false }, 200);
  }
  const snapshot = JSON.parse(raw) as BookingSnapshot;
  return respond(
    {
      preBookingID: snapshot.preBookingID || snapshot.leadId,
      crmUniqueID: snapshot.crmUniqueID,
      bookingStatus: snapshot.bookingStatus,
      bookingType: snapshot.bookingType,
      preferredDate: snapshot.preferredDate,
      preferredSlot: snapshot.preferredSlot,
      scheduledAt: snapshot.scheduledAt,
      phleboStatus: snapshot.phleboStatus || null,
      phlebotomist: snapshot.phlebotomist || null,
      reportReady: Boolean(snapshot.reportReady),
      lastEventType: snapshot.lastEventType,
      updatedAt: snapshot.updatedAt,
    },
    200,
  );
}

export async function handleCrmRequest(params: {
  request: Request;
  requestUrl: URL;
  env: Env;
  trace: RequestTrace;
  clientIp: string;
  respond: RespondFn;
}): Promise<Response> {
  const { request, requestUrl, env, trace, clientIp, respond } = params;
  const path = requestUrl.pathname;

  if (request.method === 'GET' && path.endsWith('/crm/branches')) {
    const branches = await resolveBranches(env, trace);
    return respond({ branches }, 200);
  }

  if (request.method === 'GET' && path.endsWith('/crm/slots')) {
    const branchID = (requestUrl.searchParams.get('branchID') || '').trim() || (await resolvePrimaryBranchId(env, trace));
    const date = (requestUrl.searchParams.get('date') || '').trim();
    const time = (requestUrl.searchParams.get('time') || '').trim();
    const pincode = (requestUrl.searchParams.get('pincode') || '').trim();
    if (date && !DATE_RE.test(date)) return respond({ error: 'Invalid date format (YYYY-MM-DD).' }, 400);
    if (time && !TIME_RE.test(time)) return respond({ error: 'Invalid time format (HH:mm).' }, 400);
    if (pincode && !/^\d{6}$/.test(pincode)) return respond({ error: 'Invalid 6-digit pincode.' }, 400);

    const qs = new URLSearchParams({ branchID });
    if (date) qs.set('date', date);
    if (time) qs.set('time', time);
    if (pincode) qs.set('pincode', pincode);
    const res = await fetchWithLabToken(env, `/client/crm/booking/slots?${qs.toString()}`, { method: 'GET' }, trace);
    if (!res.ok) {
      const detail = await safeReadErrorDetail(res);
      return respond({ error: detail || 'Unable to check slots right now.' }, res.status >= 500 ? 502 : res.status);
    }
    const data = await safeReadJson(res, trace);
    return respond(data || { phlebotomists: [] }, 200);
  }

  if (request.method === 'GET' && path.endsWith('/crm/booking/status')) {
    return handleStatusLookup(requestUrl, env, trace, respond);
  }

  if (request.method === 'POST' && path.endsWith('/crm/book')) {
    const parsedBody = await parseJsonBody(request, MAX_CRM_BODY_BYTES);
    if (!parsedBody.body) return respond({ error: parsedBody.errorMessage }, parsedBody.errorStatus || 400);
    const body = parsedBody.body;

    const turnstile = await verifyTurnstileToken({
      token: body.turnstileToken,
      expectedAction: 'booking_submit',
      clientIp,
      env,
      trace,
    });
    if (!turnstile.verified) return respond({ error: turnstile.error || 'Verification failed.' }, 403);

    const limit = checkWindowLimit(ipBookingAttempts, clientIp, MAX_IP_BOOKINGS, IP_WINDOW_MS);
    if (!limit.allowed) {
      return respond({ error: 'Too many booking attempts. Please contact the lab desk directly.' }, 429, {
        'Retry-After': String(limit.retryAfterSec),
      });
    }

    const firstName = typeof body.firstName === 'string' ? body.firstName.trim().slice(0, 80) : '';
    const lastName = typeof body.lastName === 'string' ? body.lastName.trim().slice(0, 80) : '';
    const mobile = normalizeIndianMobile(typeof body.mobile === 'string' ? body.mobile : '');
    const age = Math.round(Number(body.age));
    const ageType = body.ageType === 'month' || body.ageType === 'day' ? body.ageType : 'year';
    const gender = body.gender === 'male' || body.gender === 'female' ? body.gender : 'other';
    const isWalkIn = body.bookingType === 'Lab Visit' || body.bookingType === 'Lab Walk-In (Loharu Road)';
    const bookingType = isWalkIn ? 'Lab Walk-In (Loharu Road)' : 'Home Collection';
    const preferredDate = typeof body.preferredDate === 'string' ? body.preferredDate.trim() : '';
    const preferredSlot = typeof body.preferredSlot === 'string' ? body.preferredSlot.trim().slice(0, 60) : '';
    const rawAddress = typeof body.address === 'string' ? body.address.trim().slice(0, 260) : '';
    const pincode = typeof body.pincode === 'string' ? body.pincode.trim() : '';
    const notes = typeof body.specialInstructions === 'string' ? body.specialInstructions.trim().slice(0, 240) : '';

    if (!firstName || !/^[6-9]\d{9}$/.test(mobile) || !Number.isFinite(age) || age < 0 || age > 120) {
      return respond({ error: 'Please provide valid patient name, age, and 10-digit Indian mobile number.' }, 400);
    }
    if (!DATE_RE.test(preferredDate) || !preferredSlot) {
      return respond({ error: 'Please select a valid visit date and preferred time window.' }, 400);
    }
    if (bookingType === 'Home Collection' && rawAddress.length < 5) {
      return respond({ error: 'Please enter the home collection address.' }, 400);
    }
    if (pincode && !/^\d{6}$/.test(pincode)) {
      return respond({ error: 'Please enter a valid 6-digit pincode or leave it blank.' }, 400);
    }

    const branchID = await resolvePrimaryBranchId(env, trace);
    const items = Array.isArray(body.items)
      ? body.items.filter(
          (i): i is { name: string; price?: number } =>
            Boolean(i && typeof i === 'object' && typeof (i as { name?: unknown }).name === 'string'),
        )
      : [];
    const catalog =
      items.length > 0 ? await getBranchCatalog(env, branchID, trace) : { tests: [], packages: [], expiresAt: 0 };
    const matched = matchPreBookingItems(items, catalog);
    if (!matched.mapped_tests.length && !matched.mapped_packages.length && !matched.unmapped_tests.length) {
      matched.unmapped_tests.push(`${bookingType} — Test Selection on Visit`);
    }

    const integratorId = `SAW-${crypto.randomUUID().slice(0, 12).toUpperCase()}`;
    const fullAddress =
      rawAddress && pincode && !rawAddress.includes(pincode) ? `${rawAddress} (PIN ${pincode})` : rawAddress;

    const preBookRes = await fetchWithLabToken(
      env,
      '/client/billing/create',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          labID: branchID,
          patient_details: {
            first_name: firstName,
            ...(lastName ? { last_name: lastName } : {}),
            gender,
            age,
            age_type: ageType,
            contact: mobile,
            country_code: '91',
            ...(fullAddress ? { address: fullAddress } : {}),
            clinical_history: {
              message: buildClinicalNote({ bookingType, preferredDate, preferredSlot, notes }),
            },
          },
          integrator_id: integratorId,
          ...(matched.mapped_tests.length ? { mapped_tests: matched.mapped_tests } : {}),
          ...(matched.mapped_packages.length ? { mapped_packages: matched.mapped_packages } : {}),
          ...(matched.unmapped_tests.length ? { unmapped_tests: matched.unmapped_tests } : {}),
          lead_source: 'website',
        }),
      },
      trace,
    );

    if (!preBookRes.ok) {
      const detail = await safeReadErrorDetail(preBookRes);
      if (preBookRes.status === 400 || preBookRes.status === 409) {
        return respond({ error: detail || 'Please verify booking details and try again.' }, preBookRes.status);
      }
      logTrace('error', 'prebooking.create_failed', trace, { status: 502, upstreamStatus: preBookRes.status });
      return respond({ error: 'Unable to submit booking to lab software right now. Please call or WhatsApp the desk.' }, 502, {
        'Retry-After': String(UPSTREAM_RETRY_AFTER_SEC),
      });
    }

    const created = await safeReadJson<{ preBookingID?: string; integrator_id?: string }>(preBookRes, trace);
    if (!created?.preBookingID) {
      return respond({ error: 'Incomplete booking response from lab software.' }, 502);
    }

    const trackingToken = await signHmacPayload(
      TRACKING_PURPOSE,
      { leadId: created.preBookingID, branchID, integratorID: integratorId },
      env.FLABS_CLIENT_SECRET,
      BOOKING_TOKEN_TTL_MS,
    );
    const snapshot: BookingSnapshot = {
      leadId: created.preBookingID,
      preBookingID: created.preBookingID,
      integratorID: integratorId,
      branchID,
      bookingType,
      bookingStatus: 'Pre-Booked',
      preferredDate,
      preferredSlot,
      scheduledAt: `${preferredDate}`,
      reportReady: false,
      updatedAt: new Date().toISOString(),
    };
    const [bookKey, intKey] = await Promise.all([sha256Hex(created.preBookingID), sha256Hex(integratorId)]);
    await Promise.all([
      safeKvPut(env.REPORT_STATE, `bk:${bookKey}`, JSON.stringify(snapshot), BOOKING_KV_TTL_SEC, trace),
      safeKvPut(env.REPORT_STATE, `int:${intKey}`, created.preBookingID, BOOKING_KV_TTL_SEC, trace),
    ]);

    return respond(
      {
        preBookingID: created.preBookingID,
        integratorID: integratorId,
        bookingType,
        preferredDate,
        preferredSlot,
        mappedCount: matched.mapped_tests.length + matched.mapped_packages.length,
        unmappedCount: matched.unmapped_tests.length,
        trackingToken,
      },
      201,
    );
  }

  return respond({ error: 'Unknown CRM route.' }, 404);
}
