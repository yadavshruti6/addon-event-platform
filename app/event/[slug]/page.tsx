import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import PublicLanding, { type LandingConfig } from "@/components/PublicLanding";
import RegistrationForm from "@/components/RegistrationForm";
import { defaultLandingPage } from "@/lib/eventDefaults";

export const dynamic = "force-dynamic";

export default async function PublicEventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await prisma.event.findUnique({
    where: { slug },
    include: {
      formFields: { orderBy: { order: "asc" } },
      ticketCategories: { orderBy: { order: "asc" }, include: { _count: { select: { registrations: true } } } },
      _count: { select: { registrations: true } },
    },
  });
  if (!event || event.status === "DRAFT" || event.status === "CANCELLED") notFound();

  const now = new Date();
  const totalRegistered = event._count.registrations;
  const seatsRemaining =
    event.maxRegistrations === null ? null : Math.max(0, event.maxRegistrations - totalRegistered);

  let registrationOpen = event.status === "PUBLISHED";
  let closedReason: string | null = null;
  if (event.status === "CLOSED") {
    registrationOpen = false;
    closedReason = "Registrations are closed for this event.";
  } else if (event.registrationStart && now < event.registrationStart) {
    registrationOpen = false;
    closedReason = `Registrations open on ${event.registrationStart.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}.`;
  } else if (event.registrationEnd && now > event.registrationEnd) {
    registrationOpen = false;
    closedReason = "The registration deadline has passed.";
  } else if (seatsRemaining !== null && seatsRemaining <= 0) {
    registrationOpen = false;
    closedReason = "This event is fully booked.";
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
    closedReason = "All ticket categories are sold out.";
  }

  const raw = event.landingPage as unknown as Record<string, unknown>;
  const landing: LandingConfig =
    raw && typeof raw === "object" && Array.isArray((raw as { sections?: unknown }).sections)
      ? (raw as unknown as LandingConfig)
      : (defaultLandingPage(event.name, event.description) as unknown as LandingConfig);

  const ticketsSummary = (
    <div className="mt-4 flex flex-wrap gap-2 text-sm">
      <span className="rounded-full bg-green-100 px-3 py-1 font-medium text-green-800">
        {seatsRemaining === null ? `${totalRegistered} registered` : `${seatsRemaining} seats remaining`}
      </span>
      {tickets.map((t) => (
        <span key={t.id} className="rounded-full bg-gray-100 px-3 py-1 text-gray-700">
          {t.name}: {t.remaining} left
        </span>
      ))}
    </div>
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <PublicLanding
        event={{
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
        }}
        landing={landing}
        ticketsSummary={ticketsSummary}
      >
        <RegistrationForm
          slug={event.slug}
          fields={event.formFields.map((f) => ({
            key: f.key,
            label: f.label,
            type: f.type,
            required: f.required,
            options: (f.options as string[] | null) ?? null,
            placeholder: f.placeholder,
          }))}
          tickets={tickets}
          registrationOpen={registrationOpen}
          closedReason={closedReason}
        />
      </PublicLanding>
    </div>
  );
}
