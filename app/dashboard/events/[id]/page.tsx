import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentOrg } from "@/lib/auth";
import { Card, Badge, EmptyState } from "@/components/ui";
import EventActions from "@/components/EventActions";
import ParticipantFilter from "@/components/ParticipantFilter";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ search?: string; category?: string; from?: string; to?: string }>;
};

export default async function EventManagePage({ params, searchParams }: Props) {
  const org = await getCurrentOrg();
  if (!org) redirect("/login");
  const { id } = await params;
  const sp = await searchParams;

  const event = await prisma.event.findFirst({
    where: { id, orgId: org.id },
    include: {
      ticketCategories: { orderBy: { order: "asc" }, include: { _count: { select: { registrations: true } } } },
      _count: { select: { registrations: true } },
    },
  });
  if (!event) notFound();

  const where: Record<string, unknown> = { eventId: id };
  if (sp.category) where.ticketCategoryId = sp.category;
  if (sp.search) {
    const s = sp.search.trim();
    where.OR = [
      { name: { contains: s, mode: "insensitive" } },
      { email: { contains: s, mode: "insensitive" } },
      { phone: { contains: s, mode: "insensitive" } },
    ];
  }
  if (sp.from || sp.to) {
    const createdAt: Record<string, Date> = {};
    if (sp.from) createdAt.gte = new Date(sp.from + "T00:00:00");
    if (sp.to) createdAt.lte = new Date(sp.to + "T23:59:59");
    where.createdAt = createdAt;
  }
  const registrations = await prisma.registration.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { ticketCategory: { select: { name: true } } },
    take: 200,
  });

  const totalSeats = event.ticketCategories.reduce((s, t) => s + t.quantity, 0);
  const seatsRemaining = event.maxRegistrations !== null
    ? Math.max(0, event.maxRegistrations - event._count.registrations)
    : Math.max(0, totalSeats - event._count.registrations);
  const statusColor = { PUBLISHED: "green", DRAFT: "gray", CLOSED: "amber", CANCELLED: "red" } as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold">{event.name}</h2>
            <Badge color={statusColor[event.status as keyof typeof statusColor] || "gray"}>{event.status}</Badge>
          </div>
          <p className="mt-1 text-sm text-gray-600">
            {new Date(event.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {event.startTime}–{event.endTime} · {event.location}
          </p>
          <p className="text-sm text-gray-600">
            Public link: <a href={`/event/${event.slug}`} target="_blank" rel="noreferrer" className="font-medium text-indigo-600 hover:underline">/event/{event.slug}</a>
          </p>
        </div>
        <EventActions eventId={event.id} status={event.status} slug={event.slug} />
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="p-4"><p className="text-2xl font-bold text-indigo-700">{event._count.registrations}</p><p className="text-sm text-gray-600">Total registrations</p></Card>
        <Card className="p-4"><p className="text-2xl font-bold text-indigo-700">{seatsRemaining}</p><p className="text-sm text-gray-600">Seats remaining</p></Card>
        <Card className="p-4"><p className="text-2xl font-bold text-indigo-700">{event.ticketCategories.length}</p><p className="text-sm text-gray-600">Ticket categories</p></Card>
        <Card className="p-4"><p className="text-2xl font-bold text-indigo-700">{totalSeats}</p><p className="text-sm text-gray-600">Total capacity</p></Card>
      </div>

      <div>
        <h3 className="mb-3 text-lg font-semibold">Registrations per category</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          {event.ticketCategories.map((t) => (
            <Card key={t.id} className="p-4">
              <p className="font-medium">{t.name}</p>
              <p className="text-sm text-gray-600">
                {t._count.registrations} / {t.quantity} registered · {Math.max(0, t.quantity - t._count.registrations)} left
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full bg-indigo-600"
                  style={{ width: `${t.quantity > 0 ? Math.min(100, (t._count.registrations / t.quantity) * 100) : 0}%` }}
                />
              </div>
            </Card>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href={`/dashboard/events/${event.id}/edit`} className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Edit event details</Link>
        <Link href={`/dashboard/events/${event.id}/landing`} className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Edit landing page</Link>
        <Link href={`/dashboard/events/${event.id}/form`} className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Edit registration form</Link>
        <Link href={`/dashboard/events/${event.id}/tickets`} className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Edit tickets</Link>
      </div>

      <div>
        <h3 className="mb-3 text-lg font-semibold">Participants ({registrations.length}{registrations.length === 200 ? "+" : ""})</h3>
        <ParticipantFilter categories={event.ticketCategories.map((t) => ({ id: t.id, name: t.name }))} eventId={event.id} />
        {registrations.length === 0 ? (
          <EmptyState title="No participants match" body="Try a different search or filter — or share the public link to get registrations." />
        ) : (
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="px-4 py-3 font-medium">Registration ID</th>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Ticket</th>
                  <th className="px-4 py-3 font-medium">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {registrations.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs">{r.registrationId}</td>
                    <td className="px-4 py-3 font-medium">{r.name}</td>
                    <td className="px-4 py-3">{r.email}</td>
                    <td className="px-4 py-3">{r.phone}</td>
                    <td className="px-4 py-3"><Badge color="indigo">{r.ticketCategory.name}</Badge></td>
                    <td className="px-4 py-3 text-gray-600">{r.createdAt.toLocaleString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
        <p className="mt-2 text-xs text-gray-500">Showing up to 200 rows. Use Export CSV for the full list with every form field.</p>
      </div>
    </div>
  );
}
