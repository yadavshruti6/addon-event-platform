import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrg, errorResponse } from "@/lib/api-helpers";
import { eventCreateSchema } from "@/lib/validation";
import { slugify, defaultLandingPage, defaultFormFields, defaultTicketCategories } from "@/lib/eventDefaults";

/** GET /api/events — list the signed-in org's events (newest first). */
export async function GET() {
  const auth = await requireOrg();
  if (!auth.ok) return auth.response;
  const events = await prisma.event.findMany({
    where: { orgId: auth.orgId },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { registrations: true } },
      ticketCategories: { select: { id: true, name: true, quantity: true } },
    },
  });
  return NextResponse.json({ events });
}

/** POST /api/events — create an event (with defaults for landing page, form, tickets). */
export async function POST(req: Request) {
  const auth = await requireOrg();
  if (!auth.ok) return auth.response;
  try {
    const body = await req.json();
    const parsed = eventCreateSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues.map((i) => i.message).join("; "), 400);
    }
    const d = parsed.data;

    // Unique readable slug: base slug, plus a suffix if taken.
    let slug = slugify(d.name);
    const taken = await prisma.event.findUnique({ where: { slug } });
    if (taken) slug = `${slug}-${Date.now().toString(36)}`;

    const event = await prisma.event.create({
      data: {
        orgId: auth.orgId,
        slug,
        name: d.name,
        description: d.description,
        category: d.category,
        date: new Date(d.date + "T00:00:00"),
        startTime: d.startTime,
        endTime: d.endTime,
        venue: d.venue,
        location: d.location,
        mode: d.mode,
        organizerName: d.organizerName,
        organizerEmail: d.organizerEmail,
        organizerPhone: d.organizerPhone,
        contactInfo: d.contactInfo || null,
        banner: d.banner || null,
        logo: d.logo || null,
        registrationStart: d.registrationStart ? new Date(d.registrationStart) : null,
        registrationEnd: d.registrationEnd ? new Date(d.registrationEnd) : null,
        maxRegistrations: d.maxRegistrations ?? null,
        landingPage: defaultLandingPage(d.name, d.description),
        formFields: { create: defaultFormFields() },
        ticketCategories: { create: defaultTicketCategories() },
      },
      include: { formFields: true, ticketCategories: true },
    });
    return NextResponse.json({ event }, { status: 201 });
  } catch (err) {
    console.error("create event error:", err);
    return errorResponse("Something went wrong. Please try again.", 500);
  }
}
