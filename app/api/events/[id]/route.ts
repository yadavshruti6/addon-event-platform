import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrg, getOrgEvent, errorResponse } from "@/lib/api-helpers";
import { eventUpdateSchema } from "@/lib/validation";
import { slugify } from "@/lib/eventDefaults";

type Params = { params: Promise<{ id: string }> };

/** GET /api/events/[id] — one event of the signed-in org (with counts). */
export async function GET(_req: Request, { params }: Params) {
  const auth = await requireOrg();
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const event = await getOrgEvent(auth.orgId, id);
  if (!event) return errorResponse("Event not found", 404);
  const registrations = await prisma.registration.count({ where: { eventId: id } });
  const byCategory = await prisma.registration.groupBy({
    by: ["ticketCategoryId"],
    where: { eventId: id },
    _count: true,
  });
  return NextResponse.json({ event, registrations, byCategory });
}

/** PATCH /api/events/[id] — edit event details / status (publish, close, cancel…). */
export async function PATCH(req: Request, { params }: Params) {
  const auth = await requireOrg();
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const event = await getOrgEvent(auth.orgId, id);
  if (!event) return errorResponse("Event not found", 404);
  try {
    const body = await req.json();
    const parsed = eventUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues.map((i) => i.message).join("; "), 400);
    }
    const d = parsed.data;
    const data: Record<string, unknown> = {};
    if (d.name !== undefined) {
      data.name = d.name;
      // Keep the public URL stable: only re-slug when the name changes and
      // the event was never published.
      if (event.status === "DRAFT") {
        let slug = slugify(d.name);
        const taken = await prisma.event.findFirst({ where: { slug, id: { not: id } } });
        if (taken) slug = `${slug}-${Date.now().toString(36)}`;
        data.slug = slug;
      }
    }
    if (d.description !== undefined) data.description = d.description;
    if (d.category !== undefined) data.category = d.category;
    if (d.date !== undefined) data.date = new Date(d.date + "T00:00:00");
    if (d.startTime !== undefined) data.startTime = d.startTime;
    if (d.endTime !== undefined) data.endTime = d.endTime;
    if (d.venue !== undefined) data.venue = d.venue;
    if (d.location !== undefined) data.location = d.location;
    if (d.mode !== undefined) data.mode = d.mode;
    if (d.organizerName !== undefined) data.organizerName = d.organizerName;
    if (d.organizerEmail !== undefined) data.organizerEmail = d.organizerEmail;
    if (d.organizerPhone !== undefined) data.organizerPhone = d.organizerPhone;
    if (d.contactInfo !== undefined) data.contactInfo = d.contactInfo || null;
    if (d.banner !== undefined) data.banner = d.banner || null;
    if (d.logo !== undefined) data.logo = d.logo || null;
    if (d.registrationStart !== undefined) data.registrationStart = d.registrationStart ? new Date(d.registrationStart) : null;
    if (d.registrationEnd !== undefined) data.registrationEnd = d.registrationEnd ? new Date(d.registrationEnd) : null;
    if (d.maxRegistrations !== undefined) data.maxRegistrations = d.maxRegistrations;
    if (d.status !== undefined) {
      // A cancelled event cannot be re-published from here.
      if (event.status === "CANCELLED" && d.status !== "CANCELLED") {
        return errorResponse("A cancelled event cannot be re-opened. Create a new event instead.", 400);
      }
      data.status = d.status;
    }
    const updated = await prisma.event.update({ where: { id }, data });
    return NextResponse.json({ event: updated });
  } catch (err) {
    console.error("update event error:", err);
    return errorResponse("Something went wrong. Please try again.", 500);
  }
}

/** DELETE /api/events/[id] — delete an event and everything under it. */
export async function DELETE(_req: Request, { params }: Params) {
  const auth = await requireOrg();
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const event = await getOrgEvent(auth.orgId, id);
  if (!event) return errorResponse("Event not found", 404);
  await prisma.event.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
