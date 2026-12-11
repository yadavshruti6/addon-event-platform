"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Input, Select, Button } from "@/components/ui";

export default function ParticipantFilter({
  categories,
  eventId,
}: {
  categories: Array<{ id: string; name: string }>;
  eventId: string;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [search, setSearch] = useState(params.get("search") || "");
  const [category, setCategory] = useState(params.get("category") || "");
  const [from, setFrom] = useState(params.get("from") || "");
  const [to, setTo] = useState(params.get("to") || "");

  function apply() {
    const q = new URLSearchParams();
    if (search.trim()) q.set("search", search.trim());
    if (category) q.set("category", category);
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    router.push(`/dashboard/events/${eventId}?${q.toString()}`);
  }

  function csvUrl() {
    const q = new URLSearchParams();
    if (search.trim()) q.set("search", search.trim());
    if (category) q.set("category", category);
    if (from) q.set("from", from);
    if (to) q.set("to", to);
    q.set("format", "csv");
    return `/api/events/${eventId}/registrations?${q.toString()}`;
  }

  return (
    <div className="mb-4 flex flex-wrap items-end gap-2">
      <div className="min-w-48 flex-1">
        <Input placeholder="Search name, email or phone…" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === "Enter" && apply()} />
      </div>
      <Select value={category} onChange={(e) => setCategory(e.target.value)} className="w-44">
        <option value="">All categories</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </Select>
      <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
      <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
      <Button variant="secondary" onClick={apply}>Filter</Button>
      <a href={csvUrl()} className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">
        Export CSV
      </a>
    </div>
  );
}
