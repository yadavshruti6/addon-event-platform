import { NextResponse } from "next/server";
import { prisma, Prisma } from "@/lib/prisma";
import { validateFieldValue } from "@/lib/validation";
import { makeRegistrationId } from "@/lib/eventDefaults";
import { sendConfirmationEmail } from "@/lib/email";

type Params = { params: Promise<{ slug: string }> };

/**
 * POST /api/public/events/[slug]/register — participant registration (no login).
 * Enforces, in order: event is published, registration window, event cap,
 * category exists and has seats, field validation. The ticket-category row is
 * locked inside the transaction so two simultaneous requests cannot both take
 * the last seat.
 */
export async function POST(req: Request, { params }: Params) {
  const { slug } = await params;
  try {
    const body = await req.json();
    const ticketCategoryId = String(body.ticketCategoryId || "");
    const values = (body.values || {}) as Record<string, unknown>;
    if (!ticketCategoryId) {
      return NextResponse.json({ error: "Please choose a ticket category" }, { status: 400 });
    }

    const event = await prisma.event.findUnique({
      where: { slug },
      include: {
        formFields: { orderBy: { order: "asc" } },
        ticketCategories: true,
        _count: { select: { registrations: true } },
      },
    });
    if (!event) return NextResponse.json({ error: "Event not found" }, { status: 404 });
    if (event.status !== "PUBLISHED") {
      return NextResponse.json({ error: "Registrations are not open for this event" }, { status: 400 });
    }
    const now = new Date();
    if (event.registrationStart && now < event.registrationStart) {
      return NextResponse.json({ error: "Registrations have not opened yet" }, { status: 400 });
    }
    if (event.registrationEnd && now > event.registrationEnd) {
      return NextResponse.json({ error: "The registration deadline has passed" }, { status: 400 });
    }
    if (event.maxRegistrations !== null && event._count.registrations >= event.maxRegistrations) {
      return NextResponse.json({ error: "This event is fully booked" }, { status: 400 });
    }
    const category = event.ticketCategories.find((t) => t.id === ticketCategoryId);
    if (!category) {
      return NextResponse.json({ error: "Ticket category not found" }, { status: 400 });
    }

    // Server-side validation of every submitted field.
    const errors: Record<string, string> = {};
    const cleanData: Record<string, unknown> = {};
    for (const field of event.formFields) {
      const value = values[field.key];
      const err = validateFieldValue(
        { type: field.type, required: field.required, label: field.label, options: (field.options as string[] | null) ?? null },
        value
      );
      if (err) errors[field.key] = err;
      else if (value !== undefined && value !== null && value !== "") cleanData[field.key] = value;
    }
    if (Object.keys(errors).length > 0) {
      return NextResponse.json({ error: "Please fix the highlighted fields", errors }, { status: 400 });
    }
    const name = String(cleanData.fullName ?? cleanData.name ?? "").trim();
    const email = String(cleanData.email ?? "").trim();
    const phone = String(cleanData.phone ?? "").trim();
    if (!name || !email || !phone) {
      return NextResponse.json(
        { error: "Name, email and phone are required for registration" },
        { status: 400 }
      );
    }

    const registrationId = makeRegistrationId();
    const registration = await prisma.$transaction(async (tx) => {
      // Lock the category row so concurrent registrations serialize here.
      await tx.$queryRaw`SELECT id FROM "TicketCategory" WHERE id = ${category.id} FOR UPDATE`;
      const sold = await tx.registration.count({ where: { ticketCategoryId: category.id } });
      if (sold >= category.quantity) {
        throw new Error("SOLD_OUT");
      }
      if (event.maxRegistrations !== null) {
        const total = await tx.registration.count({ where: { eventId: event.id } });
        if (total >= event.maxRegistrations) throw new Error("EVENT_FULL");
      }
      return tx.registration.create({
        data: {
          eventId: event.id,
          ticketCategoryId: category.id,
          registrationId,
          name,
          email,
          phone,
          data: cleanData as Prisma.InputJsonValue,
        },
      });
    }).catch((err: Error) => {
      if (err.message === "SOLD_OUT") return null;
      if (err.message === "EVENT_FULL") return null;
      throw err;
    });
    if (!registration) {
      return NextResponse.json({ error: "Sorry, this category just sold out. Please pick another category." }, { status: 409 });
    }

    // Confirmation email (sandbox-logged when no SMTP is configured).
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
    const pageUrl = `${appUrl}/event/${event.slug}`;
    await sendConfirmationEmail({
      to: email,
      subject: `Registration confirmed — ${event.name}`,
      body: [
        `Hi ${name},`,
        ``,
        `Your registration for "${event.name}" is confirmed.`,
        ``,
        `Registration ID: ${registration.registrationId}`,
        `Ticket: ${category.name}`,
        `Date: ${new Date(event.date).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })} ${event.startTime} – ${event.endTime}`,
        `Venue: ${event.venue}, ${event.location}`,
        ``,
        `View the event: ${pageUrl}`,
        ``,
        `— ${event.organizerName} (${event.organizerEmail})`,
      ].join("\n"),
      eventId: event.id,
      registrationId: registration.registrationId,
    });

    return NextResponse.json(
      {
        registration: {
          registrationId: registration.registrationId,
          name: registration.name,
          email: registration.email,
          ticketCategory: category.name,
          eventName: event.name,
          eventSlug: event.slug,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("register error:", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
