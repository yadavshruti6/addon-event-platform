"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Field, Input, Textarea, ErrorBox } from "@/components/ui";

export type TicketDef = {
  id?: string;
  name: string;
  description: string;
  quantity: number;
  sold?: number;
  remaining?: number;
};

export default function TicketEditor({ eventId, initial }: { eventId: string; initial: TicketDef[] }) {
  const router = useRouter();
  const [tickets, setTickets] = useState<TicketDef[]>(initial);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  function update(i: number, patch: Partial<TicketDef>) {
    setTickets((t) => t.map((x, j) => (j === i ? { ...x, ...patch } : x)));
    setSaved(false);
  }

  function remove(i: number) {
    const t = tickets[i];
    if ((t.sold || 0) > 0) {
      setError(`"${t.name}" already has ${t.sold} registrations and cannot be removed. Lower its quantity instead (not below ${t.sold}).`);
      return;
    }
    if (tickets.length <= 1) {
      setError("An event needs at least one ticket category.");
      return;
    }
    setTickets((list) => list.filter((_, j) => j !== i));
    setSaved(false);
  }

  async function save() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/events/${eventId}/tickets`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categories: tickets.map((t) => ({ name: t.name, description: t.description || undefined, quantity: t.quantity })) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      setTickets(data.categories);
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={save} disabled={loading}>{loading ? "Saving…" : "Save ticket categories"}</Button>
        {saved && <span className="text-sm font-medium text-green-700">Saved ✓</span>}
        <ErrorBox message={error} />
      </div>
      <p className="text-sm text-gray-600">
        All registrations are free — categories control who registers and how many seats each group
        gets. Registrations stop automatically when a category sells out.
      </p>
      {tickets.map((t, i) => (
        <Card key={t.id || `new-${i}`} className="p-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_140px_auto]">
            <Field label="Category name">
              <Input value={t.name} onChange={(e) => update(i, { name: e.target.value })} placeholder="e.g. General, Student, VIP" />
            </Field>
            <Field label="Quantity (seats)">
              <Input
                type="number"
                min={t.sold || 0}
                value={t.quantity}
                onChange={(e) => update(i, { quantity: Math.max(0, Number(e.target.value) || 0) })}
              />
            </Field>
            <div className="flex items-end pb-1">
              <Button variant="danger" onClick={() => remove(i)}>Remove</Button>
            </div>
          </div>
          <Field label="Description (optional)">
            <Input value={t.description} onChange={(e) => update(i, { description: e.target.value })} placeholder="e.g. Includes lunch and goodies" />
          </Field>
          {(t.sold || 0) > 0 && (
            <p className="mt-2 text-sm text-gray-600">
              {t.sold} sold · {t.remaining ?? 0} remaining — quantity cannot go below {t.sold}.
            </p>
          )}
        </Card>
      ))}
      <Button variant="secondary" onClick={() => setTickets((t) => [...t, { name: "", description: "", quantity: 50 }])}>
        + Add ticket category
      </Button>
      <div>
        <Button onClick={save} disabled={loading}>{loading ? "Saving…" : "Save ticket categories"}</Button>
      </div>
    </div>
  );
}
