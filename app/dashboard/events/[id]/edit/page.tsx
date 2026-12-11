import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentOrg } from "@/lib/auth";
import EditEventClient from "./EditEventClient";

export const dynamic = "force-dynamic";

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const org = await getCurrentOrg();
  if (!org) redirect("/login");
  const { id } = await params;
  const event = await prisma.event.findFirst({ where: { id, orgId: org.id } });
  if (!event) notFound();
  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="mb-1 text-xl font-bold">Edit event — {event.name}</h2>
      <p className="mb-5 text-sm text-gray-600">Changes apply immediately. The public URL stays the same once published.</p>
      <EditEventClient
        eventId={event.id}
        initial={{
          name: event.name,
          description: event.description,
          category: event.category,
          date: event.date.toISOString().slice(0, 10),
          startTime: event.startTime,
          endTime: event.endTime,
          venue: event.venue,
          location: event.location,
          mode: event.mode,
          organizerName: event.organizerName,
          organizerEmail: event.organizerEmail,
          organizerPhone: event.organizerPhone,
          contactInfo: event.contactInfo || "",
          banner: event.banner || "",
          logo: event.logo || "",
          registrationStart: event.registrationStart ? event.registrationStart.toISOString().slice(0, 16) : "",
          registrationEnd: event.registrationEnd ? event.registrationEnd.toISOString().slice(0, 16) : "",
          maxRegistrations: event.maxRegistrations !== null ? String(event.maxRegistrations) : "",
        }}
      />
    </div>
  );
}
