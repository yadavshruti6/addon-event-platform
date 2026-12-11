"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, ErrorBox } from "@/components/ui";

export default function EventActions({ eventId, status, slug }: { eventId: string; status: string; slug: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function patch(patch: Record<string, unknown>, confirmMsg?: string) {
    if (confirmMsg && !window.confirm(confirmMsg)) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setLoading(false);
    }
  }

  async function remove() {
    if (!window.confirm("Delete this event and all its registrations? This cannot be undone.")) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/events/${eventId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      router.push("/dashboard/events");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === "DRAFT" && (
        <Button onClick={() => patch({ status: "PUBLISHED" })} disabled={loading}>
          Publish
        </Button>
      )}
      {status === "PUBLISHED" && (
        <>
          <Button variant="secondary" onClick={() => patch({ status: "DRAFT" })} disabled={loading}>
            Unpublish
          </Button>
          <Button variant="secondary" onClick={() => patch({ status: "CLOSED" }, "Close registrations? The public page stays visible but nobody new can register.")} disabled={loading}>
            Close registrations
          </Button>
        </>
      )}
      {status === "CLOSED" && (
        <Button onClick={() => patch({ status: "PUBLISHED" })} disabled={loading}>
          Re-open registrations
        </Button>
      )}
      {status !== "CANCELLED" && (
        <Button variant="danger" onClick={() => patch({ status: "CANCELLED" }, "Cancel this event? The public page will stop working.")} disabled={loading}>
          Cancel event
        </Button>
      )}
      <Button variant="danger" onClick={remove} disabled={loading}>
        Delete
      </Button>
      {status === "PUBLISHED" && (
        <a href={`/event/${slug}`} target="_blank" rel="noreferrer" className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
          View public page ↗
        </a>
      )}
      <ErrorBox message={error} />
    </div>
  );
}
