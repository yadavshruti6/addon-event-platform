import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ slug: string }> };

export type PublicEventPayload = {
  event: {
    id: string;
    slug: string;
    name: string;
    description: string;
    category: string;
    date: string;
    startTime: string;
    endTime: string;
    venue: string;
    location: string;
    mode: "ONLINE" | "OFFLINE";
    organizerName: string;
    organizerEmail: string;
    organizerPhone: string;
    contactInfo: string | null;
    banner: string | null;
    logo: string | null;
    status: string;
    registrationStart: string | null;
    registrationEnd: string | null;
    maxRegistrations: number | null;
    landingPage: unknown;
  };
  fields: Array<{
    key: string;
    label: string;
    type: string;
    required: boolean;
    options: string[] | null;
    placeholder: string | null;
  }>;
  tickets: Array<{ id: string; name: string; description: string | null; quantity: number; sold: number; remaining: number }>;
  totalRegistered: number;
  seatsRemaining: number | null;
  registrationOpen: boolean;
  registrationClosedReason: string | null;
};

/** GET /api/public/events/[slug] — public landing-page data (no login). */
export async function GET(_req: Request, { params }: Params) {
  const { slug } = await params;
  const event = await prisma.event.findUnique({
    where: { slug },
    include: {
      formFields: { orderBy: { order: "asc" } },
      ticketCategories: { orderBy: { order: "asc" }, include: { _count: { select: { registrations: true } } } },
      _count: { select: { registrations: true } },
    },
  });
  if (!event) return NextResponse.json({ error: "Event not found" }, { status: 404 });
  // Draft and cancelled events have no public page.
  if (event.status === "DRAFT" || event.status === "CANCELLED") {
    return NextResponse.json({ error: "This event is not published yet" }, { status: 404 });
  }

  const now = new Date();
  const totalRegistered = event._count.registrations;
  const seatsRemaining =
    event.maxRegistrations === null ? null : Math.max(0, event.maxRegistrations - totalRegistered);

  let registrationOpen = event.status === "PUBLISHED";
  let registrationClosedReason: string | null = null;
  if (event.status === "CLOSED") {
    registrationOpen = false;
    registrationClosedReason = "Registrations are closed for this event.";
  } else if (event.registrationStart && now < event.registrationStart) {
    registrationOpen = false;
    registrationClosedReason = `Registrations open on ${event.registrationStart.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}.`;
  } else if (event.registrationEnd && now > event.registrationEnd) {
    registrationOpen = false;
    registrationClosedReason = "The registration deadline has passed.";
  } else if (seatsRemaining !== null && seatsRemaining <= 0) {
    registrationOpen = false;
    registrationClosedReason = "This event is fully booked.";
  }

  const tickets = event.ticketCategories.map((t) => ({
    id: t.id,
    name: t.name,
    description: t.description,
    quantity: t.quantity,
    sold: t._count.registrations,
    remaining: Math.max(0, t.quantity - t._count.registrations),
  }));
  if (registrationOpen && tickets.every((t) => t.remaining <= 0)) {
    registrationOpen = false;
    registrationClosedReason = "All ticket categories are sold out.";
  }

  const payload: PublicEventPayload = {
    event: {
      id: event.id,
      slug: event.slug,
      name: event.name,
      description: event.description,
      category: event.category,
      date: event.date.toISOString(),
      startTime: event.startTime,
      endTime: event.endTime,
      venue: event.venue,
      location: event.location,
      mode: event.mode,
      organizerName: event.organizerName,
      organizerEmail: event.organizerEmail,
      organizerPhone: event.organizerPhone,
      contactInfo: event.contactInfo,
      banner: event.banner,
      logo: event.logo,
      status: event.status,
      registrationStart: event.registrationStart?.toISOString() ?? null,
      registrationEnd: event.registrationEnd?.toISOString() ?? null,
      maxRegistrations: event.maxRegistrations,
      landingPage: event.landingPage,
    },
    fields: event.formFields.map((f) => ({
      key: f.key,
      label: f.label,
      type: f.type,
      required: f.required,
      options: (f.options as string[] | null) ?? null,
      placeholder: f.placeholder,
    })),
    tickets,
    totalRegistered,
    seatsRemaining,
    registrationOpen,
    registrationClosedReason,
  };
  return NextResponse.json(payload);
}
