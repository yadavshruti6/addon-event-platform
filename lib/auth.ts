import "server-only";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

export const SESSION_COOKIE = "event_platform_session";
const SESSION_MAX_AGE = 7 * 24 * 60 * 60; // 7 days

export type SessionPayload = {
  orgId: string;
  email: string;
  isAdmin: boolean;
};

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return secret;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/** Create a signed session JWT for an organization. */
export function signSession(payload: SessionPayload): string {
  return jwt.sign(payload, getSecret(), { expiresIn: SESSION_MAX_AGE });
}

/** Verify a session JWT. Returns null when missing/invalid/expired. */
export function verifySession(token: string | undefined | null): SessionPayload | null {
  if (!token) return null;
  try {
    return jwt.verify(token, getSecret()) as SessionPayload;
  } catch {
    return null;
  }
}

/** Read the current session from the request cookie. */
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  return verifySession(cookieStore.get(SESSION_COOKIE)?.value);
}

/** Load the signed-in organization (or null). Used by server components. */
export async function getCurrentOrg() {
  const session = await getSession();
  if (!session) return null;
  const org = await prisma.organization.findUnique({ where: { id: session.orgId } });
  if (!org || !org.isActive) return null;
  return org;
}

/** Require a signed-in org; returns the session or null (caller redirects). */
export async function requireSession(): Promise<SessionPayload | null> {
  return getSession();
}

/** Set the session cookie (call after login / register). */
export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

/** Clear the session cookie (logout). */
export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}
