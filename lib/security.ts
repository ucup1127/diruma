import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "diruma_admin_session";
const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const CHALLENGE_MIN_AGE_MS = 2000; // 2 seconds minimum human interaction time
const CHALLENGE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const IP_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const IP_MAX_REQUESTS = 3;
const PHONE_WINDOW_MS = 30 * 60 * 1000; // 30 minutes
const PHONE_MAX_REQUESTS = 3;

interface SecurityGlobals {
  __dirumaFallbackSecret?: string;
  __dirumaUsedNonces?: Map<string, number>;
  __dirumaRateBuckets?: Map<string, number[]>;
}

const g = globalThis as typeof globalThis & SecurityGlobals;

function getSigningSecret(): string {
  const explicit =
    process.env.ADMIN_SESSION_SECRET || process.env.BOOKING_SECURITY_SECRET;
  if (explicit && explicit.length >= 16) return explicit;

  if (process.env.DATABASE_URL) {
    return createHash("sha256")
      .update(`${process.env.DATABASE_URL}::diruma-security-v1`)
      .digest("hex");
  }

  if (!g.__dirumaFallbackSecret) {
    g.__dirumaFallbackSecret = randomBytes(32).toString("hex");
  }
  return g.__dirumaFallbackSecret;
}

function getUsedNonces(): Map<string, number> {
  if (!g.__dirumaUsedNonces) {
    g.__dirumaUsedNonces = new Map();
  }
  return g.__dirumaUsedNonces;
}

function getRateBuckets(): Map<string, number[]> {
  if (!g.__dirumaRateBuckets) {
    g.__dirumaRateBuckets = new Map();
  }
  return g.__dirumaRateBuckets;
}

function signPayload(payloadObj: object, purpose: string): string {
  const encoded = Buffer.from(JSON.stringify(payloadObj), "utf8").toString(
    "base64url"
  );
  const sig = createHmac("sha256", getSigningSecret())
    .update(`${purpose}:${encoded}`)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifySignedPayload<T>(token: string, purpose: string): T | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = createHmac("sha256", getSigningSecret())
    .update(`${purpose}:${encoded}`)
    .digest("base64url");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const json = Buffer.from(encoded, "base64url").toString("utf8");
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

export function safeEqualString(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function getAdminCredentials(): { username: string; password: string } {
  return {
    username: process.env.ADMIN_USERNAME || "admin",
    password: process.env.ADMIN_PASSWORD || "diruma2026",
  };
}

export function createAdminSessionToken(username: string): string {
  const now = Date.now();
  return signPayload(
    {
      u: username,
      iat: now,
      exp: now + ADMIN_SESSION_TTL_MS,
    },
    "admin-session"
  );
}

export function verifyAdminSessionToken(
  token: string | undefined | null
): { username: string } | null {
  if (!token) return null;
  const parsed = verifySignedPayload<{ u?: string; exp?: number }>(
    token,
    "admin-session"
  );
  if (!parsed || typeof parsed.u !== "string" || typeof parsed.exp !== "number") {
    return null;
  }
  if (Date.now() > parsed.exp) return null;
  return { username: parsed.u };
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token) !== null;
}

export function issueBookingChallenge(): string {
  const now = Date.now();
  return signPayload(
    {
      n: randomUUID(),
      iat: now,
      exp: now + CHALLENGE_TTL_MS,
    },
    "booking-challenge"
  );
}

export function verifyAndConsumeBookingChallenge(
  token: unknown
): { ok: true } | { ok: false; reason: string } {
  if (typeof token !== "string" || !token) {
    return { ok: false, reason: "Token keamanan tidak valid. Muat ulang halaman dan coba lagi." };
  }

  const parsed = verifySignedPayload<{ n?: string; iat?: number; exp?: number }>(
    token,
    "booking-challenge"
  );
  if (
    !parsed ||
    typeof parsed.n !== "string" ||
    typeof parsed.iat !== "number" ||
    typeof parsed.exp !== "number"
  ) {
    return { ok: false, reason: "Verifikasi keamanan gagal. Silakan muat ulang halaman." };
  }

  const now = Date.now();
  if (now > parsed.exp) {
    return { ok: false, reason: "Sesi form telah kedaluwarsa. Silakan kirim ulang." };
  }

  if (now - parsed.iat < CHALLENGE_MIN_AGE_MS) {
    return {
      ok: false,
      reason: "Pengiriman terlalu cepat terdeteksi. Tunggu beberapa detik lalu coba lagi.",
    };
  }

  // Prune expired nonces and block replay
  const nonces = getUsedNonces();
  for (const [k, exp] of nonces.entries()) {
    if (exp <= now) nonces.delete(k);
  }
  if (nonces.has(parsed.n)) {
    return { ok: false, reason: "Token keamanan sudah digunakan. Silakan coba kirim ulang." };
  }
  nonces.set(parsed.n, parsed.exp);

  return { ok: true };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

function consumeSlidingWindow(
  key: string,
  windowMs: number,
  maxReq: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const buckets = getRateBuckets();
  const cutoff = now - windowMs;
  const existing = (buckets.get(key) ?? []).filter((ts) => ts > cutoff);

  if (existing.length >= maxReq) {
    const oldest = existing[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, existing);
    return { allowed: false, retryAfterSec };
  }

  existing.push(now);
  buckets.set(key, existing);

  // Periodic cleanup if map grows
  if (buckets.size > 5000) {
    for (const [k, timestamps] of buckets.entries()) {
      const fresh = timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) buckets.delete(k);
      else buckets.set(k, fresh);
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

export function checkBookingRateLimit(
  ip: string,
  normalizedPhone: string
): { allowed: boolean; retryAfterSec: number; reason?: string } {
  const ipCheck = consumeSlidingWindow(`ip:${ip}`, IP_WINDOW_MS, IP_MAX_REQUESTS);
  if (!ipCheck.allowed) {
    return {
      allowed: false,
      retryAfterSec: ipCheck.retryAfterSec,
      reason: `Terlalu banyak percobaan booking dari jaringan Anda. Coba lagi dalam ${Math.ceil(ipCheck.retryAfterSec / 60)} menit.`,
    };
  }

  const phoneCheck = consumeSlidingWindow(
    `phone:${normalizedPhone}`,
    PHONE_WINDOW_MS,
    PHONE_MAX_REQUESTS
  );
  if (!phoneCheck.allowed) {
    return {
      allowed: false,
      retryAfterSec: phoneCheck.retryAfterSec,
      reason: `Nomor WhatsApp ini baru saja melakukan beberapa reservasi. Tunggu sebentar sebelum mengirim lagi.`,
    };
  }

  return { allowed: true, retryAfterSec: 0 };
}

export function isTrustedSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Non-CORS / same-origin fetch without Origin header
  const host =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!host) return true;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

export function sanitizePlainText(raw: unknown, maxLength: number): string {
  return String(raw ?? "")
    .replace(/[\u0000-\u001F\u007F<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export function isValidIndonesianWhatsApp(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  const normalized = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62")
      ? digits
      : `62${digits}`;
  // Indonesian mobile / WhatsApp numbers: 628xxxxxxxx (10 to 14 digits)
  return /^628\d{7,12}$/.test(normalized);
}
