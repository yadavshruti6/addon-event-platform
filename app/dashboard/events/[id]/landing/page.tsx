import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentOrg } from "@/lib/auth";
import LandingBuilder from "@/components/LandingBuilder";
import type { LandingConfig } from "@/components/PublicLanding";
import { defaultLandingPage } from "@/lib/eventDefaults";

export const dynamic = "force-dynamic";

export default async function LandingBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const org = await getCurrentOrg();
  if (!org) redirect("/login");
  const { id } = await params;
  const event = await prisma.event.findFirst({ where: { id, orgId: org.id } });
  if (!event) notFound();

  const raw = event.landingPage as unknown as Record<string, unknown>;
  const initial: LandingConfig =
    raw && typeof raw === "object" && Array.isArray((raw as { sections?: unknown }).sections)
      ? (raw as unknown as LandingConfig)
      : (defaultLandingPage(event.name, event.description) as unknown as LandingConfig);

  return (
    <div>
      <h2 className="mb-1 text-xl font-bold">Landing page builder — {event.name}</h2>
      <p className="mb-5 text-sm text-gray-600">
        Build the public page visitors see. Add, remove and reorder sections, change colors and
        fonts, then preview before you publish. The page updates the moment you save.
      </p>
      <LandingBuilder
        eventId={event.id}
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
        initial={initial}
      />
    </div>
  );
}
