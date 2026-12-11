"use client";

import { useRouter } from "next/navigation";
import EventForm, { emptyEventForm, type EventFormValues } from "@/components/EventForm";
import { Card } from "@/components/ui";

export default function NewEventPage() {
  const router = useRouter();

  async function create(values: EventFormValues) {
    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...values,
        maxRegistrations: values.maxRegistrations ? Number(values.maxRegistrations) : null,
        registrationStart: values.registrationStart || undefined,
        registrationEnd: values.registrationEnd || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not create event");
    router.push(`/dashboard/events/${data.event.id}`);
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="mb-1 text-xl font-bold">Create a new event</h2>
      <p className="mb-5 text-sm text-gray-600">
        Fill in the basics — you can build the landing page, registration form and tickets right after.
      </p>
      <Card className="p-6">
        <EventForm initial={emptyEventForm} submitLabel="Create event" onSubmit={create} />
      </Card>
    </div>
  );
}
