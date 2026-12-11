import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrg, getOrgEvent, errorResponse } from "@/lib/api-helpers";
import { ticketCategorySchema } from "@/lib/validation";

type Params = { params: Promise<{ id: string }> };

/** GET /api/events/[id]/tickets — categories with sold / remaining counts. */
export async function GET(_req: Request, { params }: Params) {
  const auth = await requireOrg();
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const event = await getOrgEvent(auth.orgId, id);
  if (!event) return errorResponse("Event not found", 404);
  const categories = await prisma.ticketCategory.findMany({
    where: { eventId: id },
    orderBy: { order: "asc" },
    include: { _count: { select: { registrations: true } } },
  });
  return NextResponse.json({
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      quantity: c.quantity,
      order: c.order,
      sold: c._count.registrations,
      remaining: Math.max(0, c.quantity - c._count.registrations),
    })),
  });
}

/** POST /api/events/[id]/tickets — add a category. */
export async function POST(req: Request, { params }: Params) {
  const auth = await requireOrg();
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const event = await getOrgEvent(auth.orgId, id);
  if (!event) return errorResponse("Event not found", 404);
  try {
    const body = await req.json();
    const parsed = ticketCategorySchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues.map((i) => i.message).join("; "), 400);
    }
    const count = await prisma.ticketCategory.count({ where: { eventId: id } });
    const category = await prisma.ticketCategory.create({
      data: {
        eventId: id,
        name: parsed.data.name,
        description: parsed.data.description || null,
        quantity: parsed.data.quantity,
        order: count,
      },
    });
    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    console.error("add ticket error:", err);
    return errorResponse("Something went wrong. Please try again.", 500);
  }
}

/** PUT /api/events/[id]/tickets — replace the whole category list. */
export async function PUT(req: Request, { params }: Params) {
  const auth = await requireOrg();
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const event = await getOrgEvent(auth.orgId, id);
  if (!event) return errorResponse("Event not found", 404);
  try {
    const body = await req.json();
    const list = body.categories;
    if (!Array.isArray(list) || list.length === 0) {
      return errorResponse("At least one ticket category is required", 400);
    }
    const parsed = list.map((c: unknown, i: number) => {
      const p = ticketCategorySchema.safeParse(c);
      if (!p.success) throw new Error(`Category ${i + 1}: ${p.error.issues.map((x) => x.message).join("; ")}`);
      return p.data;
    });
    // Refuse to shrink a category below its sold count.
    const existing = await prisma.ticketCategory.findMany({
      where: { eventId: id },
      include: { _count: { select: { registrations: true } } },
    });
    const byName = new Map(existing.map((c) => [c.name, c]));
    for (const c of parsed) {
      const prev = byName.get(c.name);
      if (prev && c.quantity < prev._count.registrations) {
        return errorResponse(
          `"${c.name}" already has ${prev._count.registrations} registrations; quantity cannot go below that.`,
          400
        );
      }
    }
    await prisma.$transaction([
      prisma.ticketCategory.deleteMany({ where: { eventId: id, registrations: { none: {} } } }),
      ...parsed.map((c, i) =>
        prisma.ticketCategory.upsert({
          where: { id: byName.get(c.name)?.id ?? `__new_${i}` },
          update: { description: c.description || null, quantity: c.quantity, order: i },
          create: { eventId: id, name: c.name, description: c.description || null, quantity: c.quantity, order: i },
        })
      ),
    ]);
    // Categories that had registrations but were removed from the list stay
    // (they hold registrations); they are returned too so the UI can show them.
    const saved = await prisma.ticketCategory.findMany({
      where: { eventId: id },
      orderBy: { order: "asc" },
      include: { _count: { select: { registrations: true } } },
    });
    return NextResponse.json({
      categories: saved.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description,
        quantity: c.quantity,
        order: c.order,
        sold: c._count.registrations,
        remaining: Math.max(0, c.quantity - c._count.registrations),
      })),
    });
  } catch (err) {
    console.error("save tickets error:", err);
    return errorResponse(err instanceof Error ? err.message : "Something went wrong. Please try again.", 500);
  }
}
