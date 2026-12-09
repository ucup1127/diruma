import { NextResponse, connection } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  getAdminCredentials,
  getClientIp,
  isAdminAuthenticated,
  isTrustedSameOrigin,
  safeEqualString,
} from "@/lib/security";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 10;

const loginAttempts = new Map<string, number[]>();

function isLoginRateLimited(ip: string): boolean {
  const now = Date.now();
  const cutoff = now - LOGIN_WINDOW_MS;
  const recent = (loginAttempts.get(ip) ?? []).filter((ts) => ts > cutoff);
  if (recent.length >= MAX_LOGIN_ATTEMPTS) {
    loginAttempts.set(ip, recent);
    return true;
  }
  recent.push(now);
  loginAttempts.set(ip, recent);
  return false;
}

export async function GET() {
  await connection();
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({ authenticated });
}

export async function POST(request: Request) {
  if (!isTrustedSameOrigin(request)) {
    return NextResponse.json(
      { error: "Origin permintaan tidak diizinkan." },
      { status: 403 }
    );
  }

  const ip = getClientIp(request);
  if (isLoginRateLimited(ip)) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan login. Tunggu 15 menit lalu coba lagi." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const username = String(body.username ?? "").trim();
    const password = String(body.password ?? "");

    const expected = getAdminCredentials();
    const validUser = safeEqualString(username, expected.username);
    const validPass = safeEqualString(password, expected.password);

    if (!validUser || !validPass) {
      return NextResponse.json(
        { error: "Username atau password tidak sesuai." },
        { status: 401 }
      );
    }

    const token = createAdminSessionToken(expected.username);
    const res = NextResponse.json({ authenticated: true });
    res.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Permintaan login tidak valid." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set({
    name: ADMIN_COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
