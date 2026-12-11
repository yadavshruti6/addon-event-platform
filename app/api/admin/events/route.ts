import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrg, errorResponse } from "@/lib/api-helpers";

/** GET /api/admin/events — all events across the platform (admin only). */
export async function GET() {
  const auth = await requireOrg();
  if (!auth.ok) return auth.response;
  if (!auth.isAdmin) return errorResponse("Admin access required", 403);
  const events = await prisma.event.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      org: { select: { name: true, email: true } },
      _count: { select: { registrations: true } },
    },
  });
  return NextResponse.json({
    events: events.map((e) => ({
      id: e.id,
      slug: e.slug,
      name: e.name,
      status: e.status,
      date: e.date,
      orgName: e.org.name,
      orgEmail: e.org.email,
      registrations: e._count.registrations,
      createdAt: e.createdAt,
    })),
  });
}
