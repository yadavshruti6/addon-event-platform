import "server-only";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";
import { getSession } from "./auth";

/** Resolve the signed-in org from the session cookie, or return a 401 response. */
export async function requireOrg(): Promise<
  { ok: true; orgId: string; isAdmin: boolean } | { ok: false; response: NextResponse }
> {
  const session = await getSession();
  if (!session) {
    return { ok: false, response: NextResponse.json({ error: "Please sign in" }, { status: 401 }) };
  }
  const org = await prisma.organization.findUnique({ where: { id: session.orgId } });
  if (!org || !org.isActive) {
    return { ok: false, response: NextResponse.json({ error: "Account not found or deactivated" }, { status: 403 }) };
  }
  return { ok: true, orgId: org.id, isAdmin: org.isAdmin };
}

/**
 * Load an event ONLY if it belongs to the given org. This is the server-side
 * access-control boundary: an org can never read or mutate another org's event,
 * even by guessing its id.
 */
export async function getOrgEvent(orgId: string, eventId: string) {
  return prisma.event.findFirst({ where: { id: eventId, orgId } });
}

/** Load an event for the platform admin (any org). */
export async function getAnyEvent(eventId: string) {
  return prisma.event.findUnique({ where: { id: eventId } });
}

export function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Remaining seats for a ticket category (quantity minus registrations). */
export async function remainingSeats(categoryId: string, quantity: number): Promise<number> {
  const sold = await prisma.registration.count({ where: { ticketCategoryId: categoryId } });
  return Math.max(0, quantity - sold);
}
