import express from 'express';
import type { Express, NextFunction, Request, Response } from 'express';

export interface FirebaseAppletConfig {
  projectId: string;
  firestoreDatabaseId?: string;
}

export interface DecodedFirebaseToken {
  uid: string;
  email?: string;
  email_verified?: boolean;
}

export interface AuthenticatedUser {
  uid: string;
  email?: string;
  emailVerified: boolean;
  idToken: string;
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedUser;
}

export interface RateLimitOptions {
  windowMs?: number;
  publicMax?: number;
  authMax?: number;
  writeMax?: number;
}

export interface AuditLogEntry {
  severity: 'INFO' | 'WARNING' | 'ERROR';
  audit: true;
  timestamp: string;
  action: string;
  outcome: 'ALLOWED' | 'DENIED' | 'DEDUPLICATED' | 'RATE_LIMITED' | 'ERROR';
  actorUid?: string;
  matchId?: string;
  eventId?: string;
  statusCode: number;
  ip?: string;
  detail?: string;
}

export interface ApiAppDependencies {
  firebaseConfig: FirebaseAppletConfig;
  initialAdminEmail: string;
  enforceAppCheck: boolean;
  verifyIdToken: (idToken: string) => Promise<DecodedFirebaseToken>;
  verifyAppCheckToken?: (token: string) => Promise<void>;
  fetchImpl?: typeof fetch;
  rateLimitOptions?: RateLimitOptions;
  onAuditLog?: (entry: AuditLogEntry) => void;
}

export const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
export const VALID_EXTRA_TYPES = new Set([
  'NONE',
  'WIDE',
  'NO_BALL',
  'BYE',
  'LEG_BYE',
  'PENALTY',
  'DEAD_BALL',
]);
export const VALID_DISMISSAL_TYPES = new Set([
  'Bowled',
  'Caught',
  'LBW',
  'Run Out',
  'Stumped',
  'Hit Wicket',
  'Retired Out',
  'Retired Hurt',
  'Obstructing the Field',
  'Hit the Ball Twice',
  'Timed Out',
]);
export const VALID_COMMAND_TYPES = new Set([
  'BALL',
  'UNDO',
  'EDIT_LAST_BALL',
  'CHANGE_STRIKER',
  'CHANGE_NON_STRIKER',
  'SWAP_STRIKE',
  'CHANGE_BOWLER',
  'END_OVER',
  'END_INNINGS',
]);
export const VALID_LAYOUT_MODES = new Set(['16:9', 'LOWER_THIRD', '9:16']);
export const VALID_OVERLAY_GRAPHICS = new Set([
  'NONE',
  'MATCH_INTRO',
  'TOSS',
  'OVER_COMPLETE',
  'INNINGS_BREAK',
  'RESULT',
  'POTM',
  'PLAYER_CARD',
  'BOWLER_CARD',
  'PARTNERSHIP',
  'SQUAD_LIST',
]);
export const VALID_OVERLAY_THEMES = new Set([
  'prime-broadcast',
  'midnight-pro',
  'emerald-league',
  'neon-pulse',
  'glass-studio',
  'royal-championship',
  'scoreline-ultra',
  'data-grid-pro',
  'boundary-burst',
  'retro-modern',
]);

const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function hasUnsafeObjectKeys(value: unknown, depth = 0): boolean {
  if (depth > 8 || value === null || typeof value !== 'object') {
    return false;
  }
  if (Array.isArray(value)) {
    return value.some((item) => hasUnsafeObjectKeys(item, depth + 1));
  }
  const obj = value as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    if (FORBIDDEN_OBJECT_KEYS.has(key) || key.startsWith('$')) {
      return true;
    }
    if (hasUnsafeObjectKeys(obj[key], depth + 1)) {
      return true;
    }
  }
  return false;
}

export function isDesignatedBootstrapAdmin(
  email: string | undefined,
  emailVerified: boolean,
  initialAdminEmail: string
): boolean {
  if (!emailVerified || !email || !initialAdminEmail) return false;
  return email.trim().toLowerCase() === initialAdminEmail.trim().toLowerCase();
}

function validateBallFields(
  cmd: Record<string, unknown>,
  requireAll: boolean
): { valid: boolean; error?: string } {
  if (requireAll || cmd.runsBat !== undefined) {
    if (
      typeof cmd.runsBat !== 'number' ||
      !Number.isInteger(cmd.runsBat) ||
      cmd.runsBat < 0 ||
      cmd.runsBat > 6
    ) {
      return { valid: false, error: 'runsBat must be an integer between 0 and 6.' };
    }
  }
  if (requireAll || cmd.extraType !== undefined) {
    if (typeof cmd.extraType !== 'string' || !VALID_EXTRA_TYPES.has(cmd.extraType)) {
      return { valid: false, error: 'Invalid extraType.' };
    }
  }
  if (requireAll || cmd.extraRuns !== undefined) {
    if (
      typeof cmd.extraRuns !== 'number' ||
      !Number.isInteger(cmd.extraRuns) ||
      cmd.extraRuns < 0 ||
      cmd.extraRuns > 10
    ) {
      return { valid: false, error: 'extraRuns must be an integer between 0 and 10.' };
    }
  }
  if (requireAll || cmd.isWicket !== undefined) {
    if (typeof cmd.isWicket !== 'boolean') {
      return { valid: false, error: 'isWicket must be a boolean.' };
    }
  }
  if (cmd.dismissalType !== undefined) {
    if (typeof cmd.dismissalType !== 'string' || !VALID_DISMISSAL_TYPES.has(cmd.dismissalType)) {
      return { valid: false, error: 'Invalid dismissalType.' };
    }
  }

  if (cmd.extraType === 'WIDE' && typeof cmd.runsBat === 'number' && cmd.runsBat > 0) {
    return { valid: false, error: 'WIDE deliveries cannot include runsBat.' };
  }
  if (
    (cmd.extraType === 'BYE' || cmd.extraType === 'LEG_BYE') &&
    typeof cmd.runsBat === 'number' &&
    cmd.runsBat > 0
  ) {
    return { valid: false, error: `${cmd.extraType} deliveries cannot include runsBat.` };
  }
  if (cmd.extraType === 'PENALTY') {
    if (typeof cmd.runsBat === 'number' && cmd.runsBat !== 0) {
      return { valid: false, error: 'PENALTY events cannot include runsBat.' };
    }
    if (cmd.isWicket === true) {
      return { valid: false, error: 'PENALTY events cannot record a wicket.' };
    }
    if (typeof cmd.extraRuns === 'number' && cmd.extraRuns < 1) {
      return { valid: false, error: 'PENALTY events must award at least 1 extraRun.' };
    }
  }

  return { valid: true };
}

export interface ServerDeliveryPayload {
  deliveryId: string;
  eventId: string;
  inningsNumber: 1 | 2;
  overNumber: number;
  ballInOver: number;
  strikerName: string;
  nonStrikerName: string;
  bowlerName: string;
  runsBat: number;
  extraType: string;
  extraRuns: number;
  isLegalDelivery: boolean;
  isWicket: boolean;
  dismissalType?: string;
  label: string;
}

export function validateDeliveryPayload(
  delivery: unknown,
  expectedEventId: string
): { valid: boolean; error?: string } {
  if (!delivery || typeof delivery !== 'object') {
    return { valid: false, error: 'delivery must be a JSON object.' };
  }
  const d = delivery as Record<string, unknown>;
  if (typeof d.deliveryId !== 'string' || !VALID_ID_REGEX.test(d.deliveryId)) {
    return { valid: false, error: 'Invalid deliveryId.' };
  }
  if (d.eventId !== expectedEventId) {
    return { valid: false, error: 'delivery.eventId must match command eventId.' };
  }
  if (d.inningsNumber !== 1 && d.inningsNumber !== 2) {
    return { valid: false, error: 'inningsNumber must be 1 or 2.' };
  }
  if (typeof d.overNumber !== 'number' || !Number.isInteger(d.overNumber) || d.overNumber < 0 || d.overNumber > 50) {
    return { valid: false, error: 'Invalid overNumber.' };
  }
  if (typeof d.ballInOver !== 'number' || !Number.isInteger(d.ballInOver) || d.ballInOver < 0 || d.ballInOver > 20) {
    return { valid: false, error: 'Invalid ballInOver.' };
  }
  if (
    typeof d.strikerName !== 'string' ||
    d.strikerName.trim().length < 1 ||
    d.strikerName.length > 80 ||
    typeof d.nonStrikerName !== 'string' ||
    d.nonStrikerName.trim().length < 1 ||
    d.nonStrikerName.length > 80 ||
    typeof d.bowlerName !== 'string' ||
    d.bowlerName.trim().length < 1 ||
    d.bowlerName.length > 80
  ) {
    return { valid: false, error: 'Invalid batter or bowler name in delivery payload.' };
  }
  if (typeof d.runsBat !== 'number' || !Number.isInteger(d.runsBat) || d.runsBat < 0 || d.runsBat > 6) {
    return { valid: false, error: 'Invalid delivery runsBat.' };
  }
  if (typeof d.extraType !== 'string' || !VALID_EXTRA_TYPES.has(d.extraType)) {
    return { valid: false, error: 'Invalid delivery extraType.' };
  }
  if (typeof d.extraRuns !== 'number' || !Number.isInteger(d.extraRuns) || d.extraRuns < 0 || d.extraRuns > 10) {
    return { valid: false, error: 'Invalid delivery extraRuns.' };
  }
  if (typeof d.isLegalDelivery !== 'boolean' || typeof d.isWicket !== 'boolean') {
    return { valid: false, error: 'Invalid delivery boolean flags.' };
  }
  if (d.dismissalType !== undefined && (typeof d.dismissalType !== 'string' || !VALID_DISMISSAL_TYPES.has(d.dismissalType))) {
    return { valid: false, error: 'Invalid delivery dismissalType.' };
  }
  if (typeof d.label !== 'string' || d.label.length < 1 || d.label.length > 16) {
    return { valid: false, error: 'Invalid delivery label.' };
  }
  return { valid: true };
}

export function validateScoringCommandPayload(body: unknown): { valid: boolean; error?: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, error: 'Request body must be a JSON object.' };
  }
  if (hasUnsafeObjectKeys(body)) {
    return { valid: false, error: 'Unsafe or operator keys are not permitted in request body.' };
  }
  const cmd = body as Record<string, unknown>;

  if (typeof cmd.eventId !== 'string' || !VALID_ID_REGEX.test(cmd.eventId)) {
    return { valid: false, error: 'Invalid or missing idempotency eventId.' };
  }
  if (typeof cmd.type !== 'string' || !VALID_COMMAND_TYPES.has(cmd.type)) {
    return { valid: false, error: 'Unsupported scoring command type.' };
  }
  if (typeof cmd.clientTimestamp !== 'string' || cmd.clientTimestamp.length > 64) {
    return { valid: false, error: 'Invalid clientTimestamp.' };
  }

  if (cmd.type === 'BALL') {
    const ballValidation = validateBallFields(cmd, true);
    if (!ballValidation.valid) return ballValidation;
  }

  if (cmd.type === 'EDIT_LAST_BALL') {
    if (!cmd.patch || typeof cmd.patch !== 'object' || Array.isArray(cmd.patch)) {
      return { valid: false, error: 'EDIT_LAST_BALL requires a patch object.' };
    }
    const patchValidation = validateBallFields(cmd.patch as Record<string, unknown>, false);
    if (!patchValidation.valid) return patchValidation;
  }

  if (cmd.type === 'CHANGE_STRIKER' || cmd.type === 'CHANGE_NON_STRIKER') {
    if (typeof cmd.batterId !== 'string' || !VALID_ID_REGEX.test(cmd.batterId)) {
      return { valid: false, error: 'Invalid batterId.' };
    }
    if (typeof cmd.batterName !== 'string' || cmd.batterName.trim().length < 1 || cmd.batterName.length > 80) {
      return { valid: false, error: 'Invalid batterName.' };
    }
  }

  if (cmd.type === 'CHANGE_BOWLER') {
    if (typeof cmd.bowlerId !== 'string' || !VALID_ID_REGEX.test(cmd.bowlerId)) {
      return { valid: false, error: 'Invalid bowlerId.' };
    }
    if (typeof cmd.bowlerName !== 'string' || cmd.bowlerName.trim().length < 1 || cmd.bowlerName.length > 80) {
      return { valid: false, error: 'Invalid bowlerName.' };
    }
  }

  if (cmd.delivery !== undefined) {
    const delValidation = validateDeliveryPayload(cmd.delivery, cmd.eventId);
    if (!delValidation.valid) return delValidation;
  }

  return { valid: true };
}

export function validateBroadcastPayload(body: unknown): { valid: boolean; error?: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, error: 'Request body must be a JSON object.' };
  }
  if (hasUnsafeObjectKeys(body)) {
    return { valid: false, error: 'Unsafe or operator keys are not permitted in broadcast payload.' };
  }
  const payload = body as Record<string, unknown>;
  if (typeof payload.layoutMode !== 'string' || !VALID_LAYOUT_MODES.has(payload.layoutMode)) {
    return { valid: false, error: 'Invalid OBS layoutMode.' };
  }
  if (
    typeof payload.activeOverlayGraphic !== 'string' ||
    !VALID_OVERLAY_GRAPHICS.has(payload.activeOverlayGraphic)
  ) {
    return { valid: false, error: 'Invalid activeOverlayGraphic.' };
  }
  if (typeof payload.showSponsorBanner !== 'boolean') {
    return { valid: false, error: 'showSponsorBanner must be a boolean.' };
  }
  if (
    payload.overlayTheme !== undefined &&
    (typeof payload.overlayTheme !== 'string' || !VALID_OVERLAY_THEMES.has(payload.overlayTheme))
  ) {
    return { valid: false, error: 'Invalid overlayTheme.' };
  }
  for (const key of ['spotlightPlayerId', 'spotlightTeamId', 'spotlightBatter2Id'] as const) {
    if (
      payload[key] !== undefined &&
      (typeof payload[key] !== 'string' || (payload[key] as string).length > 128)
    ) {
      return { valid: false, error: `Invalid ${key}.` };
    }
  }
  return { valid: true };
}

interface FirestoreFieldValue {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  arrayValue?: { values?: Array<{ stringValue?: string }> };
}

interface FirestoreRestDoc {
  fields?: Record<string, FirestoreFieldValue>;
}

async function fetchUserProfileFromFirestoreRest(
  projectId: string,
  databaseId: string,
  uid: string,
  idToken: string,
  fetchImpl: typeof fetch
): Promise<{
  exists: boolean;
  role?: string;
  active?: boolean;
  assignedMatchIds: string[];
}> {
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${databaseId}/documents/users/${encodeURIComponent(uid)}`;
  const res = await fetchImpl(url, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (res.status === 404) {
    return { exists: false, assignedMatchIds: [] };
  }
  if (!res.ok) {
    return { exists: false, assignedMatchIds: [] };
  }
  const data = (await res.json()) as FirestoreRestDoc;
  const fields = data.fields || {};
  const role = fields.role?.stringValue;
  const active = fields.active?.booleanValue ?? true;
  const assignedMatchIds = (fields.assignedMatchIds?.arrayValue?.values ?? [])
    .map((v) => v.stringValue)
    .filter((v): v is string => typeof v === 'string');

  return { exists: true, role, active, assignedMatchIds };
}

async function checkOrWriteEventViaRest(
  projectId: string,
  databaseId: string,
  matchId: string,
  eventId: string,
  cmdType: string,
  clientTimestamp: string,
  authUser: AuthenticatedUser,
  fetchImpl: typeof fetch,
  delivery?: ServerDeliveryPayload
): Promise<{
  status: number;
  deduplicated: boolean;
  transactionUsed: boolean;
  restError?: boolean;
  error?: string;
}> {
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${databaseId}/documents`;

  // Attempt to open a readWrite Firestore transaction for atomic idempotency + multi-doc commit.
  // If Firestore REST denies/rejects beginTransaction for an end-user Firebase ID token (common on
  // Firestore Enterprise Edition), fall back to direct atomic commit with currentDocument: { exists: false }.
  let transactionId: string | undefined;
  const beginRes = await fetchImpl(`${baseUrl}:beginTransaction`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${authUser.idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ options: { readWrite: {} } }),
  }).catch(() => null);

  if (beginRes?.ok) {
    const txPayload = (await beginRes.json().catch(() => ({}))) as { transaction?: string };
    if (typeof txPayload.transaction === 'string' && txPayload.transaction.length > 0) {
      transactionId = txPayload.transaction;
    }
  }

  const txQuery = transactionId ? `?transaction=${encodeURIComponent(transactionId)}` : '';
  const docUrl = `${baseUrl}/matches/${encodeURIComponent(matchId)}/events/${encodeURIComponent(eventId)}${txQuery}`;

  const existingRes = await fetchImpl(docUrl, {
    headers: { Authorization: `Bearer ${authUser.idToken}` },
  });

  if (existingRes.ok) {
    return { status: 200, deduplicated: true, transactionUsed: Boolean(transactionId) };
  }
  if (existingRes.status === 403) {
    return {
      status: 403,
      deduplicated: false,
      transactionUsed: Boolean(transactionId),
      restError: true,
      error: 'User is not authorized to score this match.',
    };
  }

  const commitUrl = `${baseUrl}:commit`;
  const eventDocPath = `projects/${projectId}/databases/${databaseId}/documents/matches/${matchId}/events/${eventId}`;

  const firestoreEventType =
    cmdType === 'EDIT_LAST_BALL'
      ? 'EDIT_BALL'
      : cmdType === 'SWAP_STRIKE'
        ? 'CHANGE_STRIKER'
        : cmdType;

  const writes: Array<Record<string, unknown>> = [
    {
      update: {
        name: eventDocPath,
        fields: {
          eventId: { stringValue: eventId },
          type: { stringValue: firestoreEventType },
          actorUid: { stringValue: authUser.uid },
          clientTimestamp: { stringValue: clientTimestamp },
        },
      },
      updateTransforms: [
        {
          fieldPath: 'createdAt',
          setToServerValue: 'REQUEST_TIME',
        },
      ],
      currentDocument: { exists: false },
    },
  ];

  if (delivery) {
    const deliveryDocPath = `projects/${projectId}/databases/${databaseId}/documents/matches/${matchId}/deliveries/${delivery.deliveryId}`;
    const deliveryFields: Record<string, FirestoreFieldValue> = {
      deliveryId: { stringValue: delivery.deliveryId },
      eventId: { stringValue: delivery.eventId },
      inningsNumber: { integerValue: String(delivery.inningsNumber) },
      overNumber: { integerValue: String(delivery.overNumber) },
      ballInOver: { integerValue: String(delivery.ballInOver) },
      strikerName: { stringValue: delivery.strikerName.slice(0, 80) },
      nonStrikerName: { stringValue: delivery.nonStrikerName.slice(0, 80) },
      bowlerName: { stringValue: delivery.bowlerName.slice(0, 80) },
      runsBat: { integerValue: String(delivery.runsBat) },
      extraType: { stringValue: delivery.extraType },
      extraRuns: { integerValue: String(delivery.extraRuns) },
      isLegalDelivery: { booleanValue: delivery.isLegalDelivery },
      isWicket: { booleanValue: delivery.isWicket },
      label: { stringValue: delivery.label.slice(0, 16) },
      actorUid: { stringValue: authUser.uid },
    };
    if (delivery.dismissalType) {
      deliveryFields.dismissalType = { stringValue: delivery.dismissalType.slice(0, 40) };
    }
    writes.push({
      update: {
        name: deliveryDocPath,
        fields: deliveryFields,
      },
      updateTransforms: [
        {
          fieldPath: 'createdAt',
          setToServerValue: 'REQUEST_TIME',
        },
      ],
      currentDocument: { exists: false },
    });
  }

  const commitBody: Record<string, unknown> = { writes };
  if (transactionId) {
    commitBody.transaction = transactionId;
  }

  const commitRes = await fetchImpl(commitUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${authUser.idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commitBody),
  });

  if (commitRes.status === 409) {
    return { status: 200, deduplicated: true, transactionUsed: Boolean(transactionId) };
  }
  if (!commitRes.ok) {
    const errText = await commitRes.text();
    return {
      status: commitRes.status,
      deduplicated: false,
      transactionUsed: Boolean(transactionId),
      restError: true,
      error: `Firestore rejected scoring event: ${errText}`,
    };
  }

  return { status: 201, deduplicated: false, transactionUsed: Boolean(transactionId) };
}

async function fetchMatchScorerIdsFromFirestoreRest(
  projectId: string,
  databaseId: string,
  matchId: string,
  idToken: string,
  fetchImpl: typeof fetch
): Promise<{ exists: boolean; assignedScorerIds: string[] }> {
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${databaseId}/documents/matches/${encodeURIComponent(matchId)}`;
  const res = await fetchImpl(url, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!res.ok) {
    return { exists: false, assignedScorerIds: [] };
  }
  const data = (await res.json()) as FirestoreRestDoc;
  const fields = data.fields || {};
  const assignedScorerIds = (fields.assignedScorerIds?.arrayValue?.values ?? [])
    .map((v) => v.stringValue)
    .filter((v): v is string => typeof v === 'string');
  return { exists: Boolean(data.fields), assignedScorerIds };
}

async function verifyServerSideMatchWriteRole(
  projectId: string,
  databaseId: string,
  matchId: string,
  authUser: AuthenticatedUser,
  initialAdminEmail: string,
  fetchImpl: typeof fetch
): Promise<{ allowed: boolean; status?: number; error?: string }> {
  if (isDesignatedBootstrapAdmin(authUser.email, authUser.emailVerified, initialAdminEmail)) {
    return { allowed: true };
  }

  const profile = await fetchUserProfileFromFirestoreRest(
    projectId,
    databaseId,
    authUser.uid,
    authUser.idToken,
    fetchImpl
  ).catch(() => ({ exists: false, role: undefined, active: true, assignedMatchIds: [] as string[] }));

  if (profile.exists && profile.role) {
    if (profile.active === false) {
      return {
        allowed: false,
        status: 403,
        error: 'Account is deactivated. Contact a VCL Administrator.',
      };
    }
    if (profile.role === 'ADMIN') {
      return { allowed: true };
    }
    if (profile.role === 'VIEWER') {
      return {
        allowed: false,
        status: 403,
        error: 'VIEWER role cannot perform scoring or broadcast mutations.',
      };
    }
    if (profile.role === 'SCORER') {
      if (profile.assignedMatchIds.includes(matchId)) {
        return { allowed: true };
      }
      const matchDoc = await fetchMatchScorerIdsFromFirestoreRest(
        projectId,
        databaseId,
        matchId,
        authUser.idToken,
        fetchImpl
      ).catch(() => ({ exists: false, assignedScorerIds: [] as string[] }));
      if (matchDoc.exists && !matchDoc.assignedScorerIds.includes(authUser.uid)) {
        return {
          allowed: false,
          status: 403,
          error: 'Scorer is not assigned to this match.',
        };
      }
    }
  }

  return { allowed: true };
}

function getClientIp(req: Request): string {
  const forwarded = req.header('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

export function createApiApp(deps: ApiAppDependencies): Express {
  const {
    firebaseConfig,
    initialAdminEmail,
    enforceAppCheck,
    verifyIdToken,
    verifyAppCheckToken,
    rateLimitOptions,
    onAuditLog,
  } = deps;
  const fetchImpl = deps.fetchImpl ?? fetch;
  const databaseId = firebaseConfig.firestoreDatabaseId || '(default)';
  const isConfigured = Boolean(
    firebaseConfig.projectId && firebaseConfig.projectId !== 'remixed-project-id'
  );

  const emitAudit = (entry: Omit<AuditLogEntry, 'audit' | 'timestamp'>): void => {
    const fullEntry: AuditLogEntry = {
      ...entry,
      audit: true,
      timestamp: new Date().toISOString(),
    };
    if (onAuditLog) {
      onAuditLog(fullEntry);
    } else if (process.env.NODE_ENV !== 'test') {
      console.info(JSON.stringify(fullEntry));
    }
  };

  const windowMs = rateLimitOptions?.windowMs ?? 60_000;
  const rateBuckets = new Map<string, { count: number; resetAt: number }>();
  const createRateLimiter = (scope: string, maxRequests: number) => {
    return (req: Request, res: Response, next: NextFunction): void => {
      const now = Date.now();
      if (rateBuckets.size > 10_000) {
        for (const [k, bucket] of rateBuckets.entries()) {
          if (bucket.resetAt <= now) rateBuckets.delete(k);
        }
        if (rateBuckets.size > 10_000) rateBuckets.clear();
      }
      const ip = getClientIp(req);
      const key = `${scope}:${ip}`;
      const existingBucket = rateBuckets.get(key);
      if (!existingBucket || existingBucket.resetAt <= now) {
        rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
        res.setHeader('X-RateLimit-Limit', String(maxRequests));
        res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - 1)));
        next();
        return;
      }

      if (existingBucket.count >= maxRequests) {
        const retryAfterSec = Math.max(1, Math.ceil((existingBucket.resetAt - now) / 1000));
        res.setHeader('Retry-After', String(retryAfterSec));
        res.setHeader('X-RateLimit-Limit', String(maxRequests));
        res.setHeader('X-RateLimit-Remaining', '0');
        emitAudit({
          severity: 'WARNING',
          action: `RATE_LIMIT_${scope.toUpperCase()}`,
          outcome: 'RATE_LIMITED',
          statusCode: 429,
          ip,
          detail: `Exceeded ${maxRequests} requests per ${Math.round(windowMs / 1000)}s`,
        });
        res.status(429).json({ error: 'Too many requests. Please slow down and retry.' });
        return;
      }

      existingBucket.count += 1;
      res.setHeader('X-RateLimit-Limit', String(maxRequests));
      res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - existingBucket.count)));
      next();
    };
  };

  const publicRateLimiter = createRateLimiter('public', rateLimitOptions?.publicMax ?? 120);
  const authRateLimiter = createRateLimiter('auth', rateLimitOptions?.authMax ?? 30);
  const writeRateLimiter = createRateLimiter('write', rateLimitOptions?.writeMax ?? 90);

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (process.env.NODE_ENV === 'production' || req.secure) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  app.use('/api', express.json({ limit: '256kb' }));

  const requireFirebaseAuth = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const ip = getClientIp(req);
    if (!isConfigured) {
      res.status(503).json({ error: 'Firebase project is not configured on the server.' });
      return;
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      emitAudit({
        severity: 'WARNING',
        action: 'AUTH_TOKEN_CHECK',
        outcome: 'DENIED',
        statusCode: 401,
        ip,
        detail: 'Missing Bearer authorization token',
      });
      res.status(401).json({ error: 'Missing Bearer authorization token.' });
      return;
    }

    const idToken = authHeader.slice('Bearer '.length).trim();
    if (!idToken) {
      res.status(401).json({ error: 'Empty authorization token.' });
      return;
    }

    try {
      const decoded = await verifyIdToken(idToken);
      if (!decoded.email_verified) {
        emitAudit({
          severity: 'WARNING',
          action: 'EMAIL_VERIFICATION_CHECK',
          outcome: 'DENIED',
          actorUid: decoded.uid,
          statusCode: 403,
          ip,
          detail: 'Unverified email blocked',
        });
        res.status(403).json({ error: 'Verified email is required for protected operations.' });
        return;
      }

      if (enforceAppCheck) {
        const appCheckToken = req.header('X-Firebase-AppCheck');
        if (!appCheckToken) {
          emitAudit({
            severity: 'WARNING',
            action: 'APP_CHECK_VERIFY',
            outcome: 'DENIED',
            actorUid: decoded.uid,
            statusCode: 401,
            ip,
            detail: 'Missing Firebase App Check token',
          });
          res.status(401).json({ error: 'Missing Firebase App Check token.' });
          return;
        }
        if (verifyAppCheckToken) {
          await verifyAppCheckToken(appCheckToken);
        }
      }

      req.authUser = {
        uid: decoded.uid,
        email: decoded.email,
        emailVerified: Boolean(decoded.email_verified),
        idToken,
      };
      next();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid authentication token.';
      emitAudit({
        severity: 'WARNING',
        action: 'AUTH_TOKEN_CHECK',
        outcome: 'DENIED',
        statusCode: 401,
        ip,
        detail: message,
      });
      res.status(401).json({ error: message });
    }
  };

  // Health check for Cloud Run readiness/liveness
  app.get('/api/health', publicRateLimiter, (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'village-cricket-live',
      firebaseProjectId: firebaseConfig.projectId || null,
      firestoreDatabaseId: databaseId,
      appCheckEnforced: enforceAppCheck,
      rateLimitingEnabled: true,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  // Protected: Verify caller identity, verified email, and Firestore RBAC role
  app.get(
    '/api/auth/me',
    authRateLimiter,
    requireFirebaseAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const authUser = req.authUser!;
      const isBootstrap = isDesignatedBootstrapAdmin(
        authUser.email,
        authUser.emailVerified,
        initialAdminEmail
      );

      const profile = await fetchUserProfileFromFirestoreRest(
        firebaseConfig.projectId,
        databaseId,
        authUser.uid,
        authUser.idToken,
        fetchImpl
      ).catch(() => ({
        exists: false,
        role: undefined,
        active: true,
        assignedMatchIds: [] as string[],
      }));

      const resolvedRole =
        profile.exists && profile.role
          ? profile.role
          : isBootstrap
            ? 'ADMIN'
            : 'VIEWER';

      res.json({
        uid: authUser.uid,
        email: authUser.email,
        emailVerified: authUser.emailVerified,
        role: resolvedRole,
        active: profile.active ?? true,
        assignedMatchIds: profile.assignedMatchIds,
        isBootstrapAdmin: isBootstrap,
      });
    }
  );

  // Protected: One-time initial admin provisioning (public users strictly rejected with 403)
  app.post(
    '/api/auth/bootstrap-admin',
    authRateLimiter,
    requireFirebaseAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const authUser = req.authUser!;
      const ip = getClientIp(req);
      if (hasUnsafeObjectKeys(req.body)) {
        res.status(400).json({ error: 'Unsafe request keys are not permitted.' });
        return;
      }

      if (!isDesignatedBootstrapAdmin(authUser.email, authUser.emailVerified, initialAdminEmail)) {
        emitAudit({
          severity: 'WARNING',
          action: 'BOOTSTRAP_ADMIN',
          outcome: 'DENIED',
          actorUid: authUser.uid,
          statusCode: 403,
          ip,
          detail: 'Non-designated user attempted admin bootstrap',
        });
        res.status(403).json({
          error:
            'Public users cannot register themselves as administrators. Contact the project administrator to assign a SCORER or ADMIN role.',
        });
        return;
      }

      const baseUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${databaseId}/documents`;
      const existing = await fetchUserProfileFromFirestoreRest(
        firebaseConfig.projectId,
        databaseId,
        authUser.uid,
        authUser.idToken,
        fetchImpl
      );

      if (existing.exists) {
        res.status(200).json({
          ok: true,
          alreadyProvisioned: true,
          uid: authUser.uid,
          role: existing.role || 'ADMIN',
        });
        return;
      }

      const displayNameRaw =
        typeof req.body?.displayName === 'string' && req.body.displayName.trim()
          ? req.body.displayName.trim().slice(0, 80)
          : (authUser.email || 'VCL Admin').slice(0, 80);

      const commitUrl = `${baseUrl}:commit`;
      const docPath = `projects/${firebaseConfig.projectId}/databases/${databaseId}/documents/users/${authUser.uid}`;

      const commitRes = await fetchImpl(commitUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authUser.idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          writes: [
            {
              update: {
                name: docPath,
                fields: {
                  uid: { stringValue: authUser.uid },
                  email: { stringValue: (authUser.email || '').slice(0, 200) },
                  displayName: { stringValue: displayNameRaw },
                  role: { stringValue: 'ADMIN' },
                  assignedMatchIds: { arrayValue: { values: [] } },
                  active: { booleanValue: true },
                },
              },
              updateTransforms: [
                { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
                { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
              ],
              currentDocument: { exists: false },
            },
          ],
        }),
      });

      if (commitRes.status === 409) {
        res.status(200).json({ ok: true, alreadyProvisioned: true, uid: authUser.uid, role: 'ADMIN' });
        return;
      }
      if (!commitRes.ok) {
        const errText = await commitRes.text();
        res.status(commitRes.status).json({ error: `Failed to provision initial admin: ${errText}` });
        return;
      }

      emitAudit({
        severity: 'INFO',
        action: 'BOOTSTRAP_ADMIN',
        outcome: 'ALLOWED',
        actorUid: authUser.uid,
        statusCode: 201,
        ip,
      });

      res.status(201).json({
        ok: true,
        alreadyProvisioned: false,
        uid: authUser.uid,
        role: 'ADMIN',
      });
    }
  );

  // Protected & Idempotent: Server-validated cricket scoring event acknowledgement
  app.post(
    '/api/matches/:matchId/score-events',
    writeRateLimiter,
    requireFirebaseAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const authUser = req.authUser!;
      const ip = getClientIp(req);
      const matchId = String(req.params.matchId || '');
      if (!VALID_ID_REGEX.test(matchId)) {
        res.status(400).json({ error: 'Invalid matchId parameter.' });
        return;
      }

      const validation = validateScoringCommandPayload(req.body);
      if (!validation.valid) {
        emitAudit({
          severity: 'WARNING',
          action: 'SCORE_EVENT_VALIDATION',
          outcome: 'DENIED',
          actorUid: authUser.uid,
          matchId,
          statusCode: 400,
          ip,
          detail: validation.error,
        });
        res.status(400).json({ error: validation.error });
        return;
      }

      const roleCheck = await verifyServerSideMatchWriteRole(
        firebaseConfig.projectId,
        databaseId,
        matchId,
        authUser,
        initialAdminEmail,
        fetchImpl
      );
      if (!roleCheck.allowed) {
        emitAudit({
          severity: 'WARNING',
          action: 'SCORE_EVENT_AUTHZ',
          outcome: 'DENIED',
          actorUid: authUser.uid,
          matchId,
          statusCode: roleCheck.status || 403,
          ip,
          detail: roleCheck.error,
        });
        res.status(roleCheck.status || 403).json({ error: roleCheck.error });
        return;
      }

      const { eventId, type, clientTimestamp, delivery } = req.body as {
        eventId: string;
        type: string;
        clientTimestamp: string;
        delivery?: ServerDeliveryPayload;
      };

      try {
        const result = await checkOrWriteEventViaRest(
          firebaseConfig.projectId,
          databaseId,
          matchId,
          eventId,
          type,
          clientTimestamp,
          authUser,
          fetchImpl,
          delivery
        );
        if (result.error) {
          emitAudit({
            severity: result.status === 403 ? 'WARNING' : 'ERROR',
            action: 'SCORE_EVENT_COMMIT',
            outcome: result.status === 403 ? 'DENIED' : 'ERROR',
            actorUid: authUser.uid,
            matchId,
            eventId,
            statusCode: result.status,
            ip,
            detail: result.error,
          });
          res.status(result.status).json({
            error: result.error,
            ...(result.restError ? { restError: true } : {}),
          });
          return;
        }
        emitAudit({
          severity: 'INFO',
          action: `SCORE_EVENT_${type}`,
          outcome: result.deduplicated ? 'DEDUPLICATED' : 'ALLOWED',
          actorUid: authUser.uid,
          matchId,
          eventId,
          statusCode: result.status,
          ip,
        });
        res.status(result.status).json({
          ok: true,
          matchId,
          eventId,
          deduplicated: result.deduplicated,
          transactionUsed: result.transactionUsed,
          acknowledgedAt: new Date().toISOString(),
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to process scoring event.';
        res.status(500).json({ error: msg });
      }
    }
  );

  // Protected: Validate and persist OBS broadcast settings for a match
  app.post(
    '/api/matches/:matchId/validate-broadcast',
    writeRateLimiter,
    requireFirebaseAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const authUser = req.authUser!;
      const ip = getClientIp(req);
      const matchId = String(req.params.matchId || '');
      if (!VALID_ID_REGEX.test(matchId)) {
        res.status(400).json({ error: 'Invalid matchId parameter.' });
        return;
      }

      const validation = validateBroadcastPayload(req.body);
      if (!validation.valid) {
        res.status(400).json({ error: validation.error });
        return;
      }

      const roleCheck = await verifyServerSideMatchWriteRole(
        firebaseConfig.projectId,
        databaseId,
        matchId,
        authUser,
        initialAdminEmail,
        fetchImpl
      );
      if (!roleCheck.allowed) {
        emitAudit({
          severity: 'WARNING',
          action: 'BROADCAST_UPDATE_AUTHZ',
          outcome: 'DENIED',
          actorUid: authUser.uid,
          matchId,
          statusCode: roleCheck.status || 403,
          ip,
          detail: roleCheck.error,
        });
        res.status(roleCheck.status || 403).json({ error: roleCheck.error });
        return;
      }

      const {
        layoutMode,
        activeOverlayGraphic,
        showSponsorBanner,
        overlayTheme,
        spotlightPlayerId,
        spotlightTeamId,
        spotlightBatter2Id,
      } = req.body as {
        layoutMode: string;
        activeOverlayGraphic: string;
        showSponsorBanner: boolean;
        overlayTheme?: string;
        spotlightPlayerId?: string;
        spotlightTeamId?: string;
        spotlightBatter2Id?: string;
      };

      const baseUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${databaseId}/documents`;
      const commitUrl = `${baseUrl}:commit`;
      const docPath = `projects/${firebaseConfig.projectId}/databases/${databaseId}/documents/matches/${matchId}/broadcast_settings/default`;

      const broadcastFields: Record<string, FirestoreFieldValue> = {
        layoutMode: { stringValue: layoutMode },
        activeOverlayGraphic: { stringValue: activeOverlayGraphic },
        showSponsorBanner: { booleanValue: showSponsorBanner },
      };
      if (overlayTheme) {
        broadcastFields.overlayTheme = { stringValue: overlayTheme };
      }
      if (spotlightPlayerId) {
        broadcastFields.spotlightPlayerId = { stringValue: spotlightPlayerId };
      }
      if (spotlightTeamId) {
        broadcastFields.spotlightTeamId = { stringValue: spotlightTeamId };
      }
      if (spotlightBatter2Id) {
        broadcastFields.spotlightBatter2Id = { stringValue: spotlightBatter2Id };
      }

      const commitRes = await fetchImpl(commitUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${authUser.idToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          writes: [
            {
              update: {
                name: docPath,
                fields: broadcastFields,
              },
              updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }],
            },
          ],
        }),
      });

      if (!commitRes.ok) {
        const errText = await commitRes.text();
        res.status(commitRes.status).json({ error: `Broadcast update rejected: ${errText}` });
        return;
      }

      emitAudit({
        severity: 'INFO',
        action: 'BROADCAST_UPDATE',
        outcome: 'ALLOWED',
        actorUid: authUser.uid,
        matchId,
        statusCode: 200,
        ip,
        detail: `${layoutMode}/${activeOverlayGraphic}${overlayTheme ? `/${overlayTheme}` : ''}`,
      });

      const layoutParam = layoutMode === 'LOWER_THIRD' ? 'lower-third' : layoutMode;
      const themeParam = overlayTheme ? `&theme=${encodeURIComponent(overlayTheme)}` : '';

      res.json({
        ok: true,
        matchId,
        layoutMode,
        activeOverlayGraphic,
        showSponsorBanner,
        ...(overlayTheme ? { overlayTheme } : {}),
        overlayPath: `/overlay/${encodeURIComponent(matchId)}?layout=${layoutParam}${themeParam}`,
      });
    }
  );

  // Public read-only published matches summary via Firestore REST query
  app.get('/api/public/matches', publicRateLimiter, async (_req: Request, res: Response) => {
    if (!isConfigured) {
      res.json({ matches: [] });
      return;
    }
    try {
      const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${databaseId}/documents:runQuery`;
      const queryRes = await fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: 'matches' }],
            where: {
              fieldFilter: {
                field: { fieldPath: 'published' },
                op: 'EQUAL',
                value: { booleanValue: true },
              },
            },
            limit: 30,
          },
        }),
      });
      if (!queryRes.ok) {
        res.json({ matches: [] });
        return;
      }
      const rows = await queryRes.json();
      res.json({ matches: Array.isArray(rows) ? rows.filter((r) => r.document) : [] });
    } catch {
      res.json({ matches: [] });
    }
  });

  // Error handler for API routes
  app.use('/api', (err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('API Error:', err.message);
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
