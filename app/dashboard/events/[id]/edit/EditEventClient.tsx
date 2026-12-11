"use client";

import { useRouter } from "next/navigation";
import EventForm, { type EventFormValues } from "@/components/EventForm";
import { Card } from "@/components/ui";

export default function EditEventClient({ eventId, initial }: { eventId: string; initial: EventFormValues }) {
  const router = useRouter();

  async function save(values: EventFormValues) {
    const res = await fetch(`/api/events/${eventId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...values,
        maxRegistrations: values.maxRegistrations ? Number(values.maxRegistrations) : null,
        registrationStart: values.registrationStart || null,
        registrationEnd: values.registrationEnd || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not save");
    router.push(`/dashboard/events/${eventId}`);
    router.refresh();
  }

  return (
    <Card className="p-6">
      <EventForm initial={initial} submitLabel="Save changes" onSubmit={save} />
    </Card>
  );
}
