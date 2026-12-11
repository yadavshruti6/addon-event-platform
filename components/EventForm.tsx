"use client";

import { useState } from "react";
import { Button, Field, Input, Textarea, Select, ErrorBox } from "@/components/ui";
import { fileToDataUri } from "@/lib/client-utils";

export type EventFormValues = {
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
  contactInfo: string;
  banner: string;
  logo: string;
  registrationStart: string;
  registrationEnd: string;
  maxRegistrations: string;
};

export const emptyEventForm: EventFormValues = {
  name: "",
  description: "",
  category: "Conference",
  date: "",
  startTime: "10:00",
  endTime: "17:00",
  venue: "",
  location: "",
  mode: "OFFLINE",
  organizerName: "",
  organizerEmail: "",
  organizerPhone: "",
  contactInfo: "",
  banner: "",
  logo: "",
  registrationStart: "",
  registrationEnd: "",
  maxRegistrations: "",
};

const CATEGORIES = ["Conference", "Hackathon", "Workshop", "Meetup", "Fest", "Webinar", "Competition", "Seminar", "Other"];

export default function EventForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial: EventFormValues;
  submitLabel: string;
  onSubmit: (values: EventFormValues) => Promise<void>;
}) {
  const [v, setV] = useState<EventFormValues>(initial);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function set<K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) {
    setV((prev) => ({ ...prev, [key]: value }));
  }

  async function onFile(key: "banner" | "logo", file: File | undefined) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("Image must be under 2 MB");
      return;
    }
    set(key, await fileToDataUri(file));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (v.endTime <= v.startTime) {
      setError("End time must be after start time");
      return;
    }
    setLoading(true);
    try {
      await onSubmit(v);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Event name" required>
          <Input value={v.name} onChange={(e) => set("name", e.target.value)} required placeholder="e.g. TechFest 2027" />
        </Field>
        <Field label="Category" required>
          <Select value={v.category} onChange={(e) => set("category", e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Description" required>
        <Textarea rows={4} value={v.description} onChange={(e) => set("description", e.target.value)} required placeholder="What is this event about?" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Date" required>
          <Input type="date" value={v.date} onChange={(e) => set("date", e.target.value)} required />
        </Field>
        <Field label="Start time" required>
          <Input type="time" value={v.startTime} onChange={(e) => set("startTime", e.target.value)} required />
        </Field>
        <Field label="End time" required>
          <Input type="time" value={v.endTime} onChange={(e) => set("endTime", e.target.value)} required />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Venue" required>
          <Input value={v.venue} onChange={(e) => set("venue", e.target.value)} required placeholder="e.g. Main Auditorium" />
        </Field>
        <Field label="Location / City" required>
          <Input value={v.location} onChange={(e) => set("location", e.target.value)} required placeholder="e.g. Kota, Rajasthan" />
        </Field>
        <Field label="Mode" required>
          <Select value={v.mode} onChange={(e) => set("mode", e.target.value as "ONLINE" | "OFFLINE")}>
            <option value="OFFLINE">Offline (in person)</option>
            <option value="ONLINE">Online</option>
          </Select>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Organizer name" required>
          <Input value={v.organizerName} onChange={(e) => set("organizerName", e.target.value)} required />
        </Field>
        <Field label="Organizer email" required>
          <Input type="email" value={v.organizerEmail} onChange={(e) => set("organizerEmail", e.target.value)} required />
        </Field>
        <Field label="Organizer phone" required>
          <Input value={v.organizerPhone} onChange={(e) => set("organizerPhone", e.target.value)} required />
        </Field>
      </div>
      <Field label="Contact info" hint="Shown on the public page — e.g. a helpdesk email or WhatsApp number.">
        <Input value={v.contactInfo} onChange={(e) => set("contactInfo", e.target.value)} placeholder="e.g. help@event.com" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Event banner" hint="Under 2 MB. Shown at the top of the public page.">
          <Input type="file" accept="image/*" onChange={(e) => onFile("banner", e.target.files?.[0])} />
        </Field>
        <Field label="Event logo" hint="Under 2 MB.">
          <Input type="file" accept="image/*" onChange={(e) => onFile("logo", e.target.files?.[0])} />
        </Field>
      </div>
      {(v.banner || v.logo) && (
        <div className="flex gap-4">
          {v.banner && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={v.banner} alt="Banner preview" className="h-24 rounded-lg border object-cover" />
          )}
          {v.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={v.logo} alt="Logo preview" className="h-16 w-16 rounded-lg border object-cover" />
          )}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Registration opens" hint="Leave empty to open immediately.">
          <Input type="datetime-local" value={v.registrationStart} onChange={(e) => set("registrationStart", e.target.value)} />
        </Field>
        <Field label="Registration closes" hint="Leave empty for no deadline.">
          <Input type="datetime-local" value={v.registrationEnd} onChange={(e) => set("registrationEnd", e.target.value)} />
        </Field>
        <Field label="Max registrations" hint="Leave empty for no overall cap.">
          <Input type="number" min={1} value={v.maxRegistrations} onChange={(e) => set("maxRegistrations", e.target.value)} placeholder="e.g. 500" />
        </Field>
      </div>
      <ErrorBox message={error} />
      <Button type="submit" disabled={loading}>
        {loading ? "Saving…" : submitLabel}
      </Button>
    </form>
  );
}
