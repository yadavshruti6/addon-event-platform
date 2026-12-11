import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrg, errorResponse } from "@/lib/api-helpers";

/** GET /api/admin/organizations — all organizations (admin only). */
export async function GET() {
  const auth = await requireOrg();
  if (!auth.ok) return auth.response;
  if (!auth.isAdmin) return errorResponse("Admin access required", 403);
  const orgs = await prisma.organization.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { events: true } } },
  });
  return NextResponse.json({
    organizations: orgs.map((o) => ({
      id: o.id,
      name: o.name,
      email: o.email,
      phone: o.phone,
      isAdmin: o.isAdmin,
      isActive: o.isActive,
      eventCount: o._count.events,
      createdAt: o.createdAt,
    })),
  });
}

/** PATCH /api/admin/organizations — activate / deactivate an organization. */
export async function PATCH(req: Request) {
  const auth = await requireOrg();
  if (!auth.ok) return auth.response;
  if (!auth.isAdmin) return errorResponse("Admin access required", 403);
  try {
    const body = await req.json();
    const { orgId, isActive } = body as { orgId?: string; isActive?: boolean };
    if (!orgId || typeof isActive !== "boolean") return errorResponse("orgId and isActive are required", 400);
    if (orgId === auth.orgId) return errorResponse("You cannot deactivate your own admin account", 400);
    const org = await prisma.organization.update({ where: { id: orgId }, data: { isActive } });
    return NextResponse.json({ organization: { id: org.id, name: org.name, isActive: org.isActive } });
  } catch (err) {
    console.error("admin org update error:", err);
    return errorResponse("Something went wrong", 500);
  }
}
