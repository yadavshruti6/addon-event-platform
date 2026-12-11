"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Input, Textarea, Select, ErrorBox } from "@/components/ui";

export type PublicField = {
  key: string;
  label: string;
  type: string;
  required: boolean;
  options: string[] | null;
  placeholder: string | null;
};

export type PublicTicket = {
  id: string;
  name: string;
  description: string | null;
  quantity: number;
  sold: number;
  remaining: number;
};

export default function RegistrationForm({
  slug,
  fields,
  tickets,
  registrationOpen,
  closedReason,
}: {
  slug: string;
  fields: PublicField[];
  tickets: PublicTicket[];
  registrationOpen: boolean;
  closedReason: string | null;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [ticketId, setTicketId] = useState(tickets.find((t) => t.remaining > 0)?.id || "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function setValue(key: string, value: unknown) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  function toggleCheckbox(key: string, option: string) {
    const current = (values[key] as string[]) || [];
    setValue(key, current.includes(option) ? current.filter((x) => x !== option) : [...current, option]);
  }

  function validateClient(): boolean {
    const errs: Record<string, string> = {};
    for (const f of fields) {
      const v = values[f.key];
      if (f.required && (v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0))) {
        errs[f.key] = `${f.label} is required`;
        continue;
      }
      if (v === undefined || v === null || v === "") continue;
      if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v))) errs[f.key] = "Enter a valid email";
      if (f.type === "phone" && !/^[+]?[\d\s()-]{10,15}$/.test(String(v))) errs[f.key] = "Enter a valid phone number";
      if (f.type === "number" && isNaN(Number(v))) errs[f.key] = "Enter a valid number";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!ticketId) {
      setError("Please choose a ticket category");
      return;
    }
    if (!validateClient()) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/public/events/${slug}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketCategoryId: ticketId, values }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.errors) setErrors(data.errors);
        throw new Error(data.error || "Registration failed");
      }
      router.push(`/event/${slug}/success?rid=${encodeURIComponent(data.registration.registrationId)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  if (!registrationOpen) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-800">
        {closedReason || "Registrations are closed for this event."}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Ticket category" required>
        <div className="space-y-2">
          {tickets.map((t) => (
            <label
              key={t.id}
              className={`flex cursor-pointer items-center justify-between rounded-lg border px-4 py-3 ${ticketId === t.id ? "border-indigo-600 bg-indigo-50" : "border-gray-300 bg-white"} ${t.remaining <= 0 ? "cursor-not-allowed opacity-50" : ""}`}
            >
              <span className="flex items-center gap-2">
                <input type="radio" name="ticket" checked={ticketId === t.id} disabled={t.remaining <= 0} onChange={() => setTicketId(t.id)} />
                <span>
                  <span className="block font-medium">{t.name}</span>
                  {t.description && <span className="block text-xs text-gray-500">{t.description}</span>}
                </span>
              </span>
              <span className="text-sm text-gray-600">{t.remaining > 0 ? `${t.remaining} left` : "Sold out"}</span>
            </label>
          ))}
        </div>
      </Field>

      {fields.map((f) => (
        <div key={f.key}>
          <Field label={f.label} required={f.required}>
            {f.type === "long_text" && (
              <Textarea value={String(values[f.key] ?? "")} placeholder={f.placeholder || ""} onChange={(e) => setValue(f.key, e.target.value)} rows={3} />
            )}
            {f.type === "dropdown" && (
              <Select value={String(values[f.key] ?? "")} onChange={(e) => setValue(f.key, e.target.value)}>
                <option value="">Select…</option>
                {(f.options || []).map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </Select>
            )}
            {f.type === "radio" && (
              <div className="flex flex-wrap gap-3">
                {(f.options || []).map((o) => (
                  <label key={o} className="flex items-center gap-1 text-sm">
                    <input type="radio" name={f.key} checked={values[f.key] === o} onChange={() => setValue(f.key, o)} />
                    {o}
                  </label>
                ))}
              </div>
            )}
            {f.type === "checkbox" && (
              <div className="flex flex-wrap gap-3">
                {(f.options || []).map((o) => (
                  <label key={o} className="flex items-center gap-1 text-sm">
                    <input
                      type="checkbox"
                      checked={((values[f.key] as string[]) || []).includes(o)}
                      onChange={() => toggleCheckbox(f.key, o)}
                    />
                    {o}
                  </label>
                ))}
              </div>
            )}
            {f.type === "date" && (
              <Input type="date" value={String(values[f.key] ?? "")} onChange={(e) => setValue(f.key, e.target.value)} />
            )}
            {f.type === "number" && (
              <Input type="number" value={String(values[f.key] ?? "")} placeholder={f.placeholder || ""} onChange={(e) => setValue(f.key, e.target.value)} />
            )}
            {(f.type === "email" || f.type === "phone" || f.type === "short_text") && (
              <Input
                type={f.type === "email" ? "email" : f.type === "phone" ? "tel" : "text"}
                value={String(values[f.key] ?? "")}
                placeholder={f.placeholder || ""}
                onChange={(e) => setValue(f.key, e.target.value)}
              />
            )}
          </Field>
          {errors[f.key] && <p className="mt-1 text-xs text-red-600">{errors[f.key]}</p>}
        </div>
      ))}

      <ErrorBox message={error} />
      <Button type="submit" disabled={loading} className="w-full sm:w-auto">
        {loading ? "Registering…" : "Complete registration"}
      </Button>
      <p className="text-xs text-gray-500">Free registration — no payment needed. You&apos;ll get a confirmation with your registration ID.</p>
    </form>
  );
}
