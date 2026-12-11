import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentOrg } from "@/lib/auth";
import { Card, Badge, EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const org = await getCurrentOrg();
  if (!org) redirect("/login");

  const now = new Date();
  const [events, totalRegistrations, recentRegistrations] = await Promise.all([
    prisma.event.findMany({
      where: { orgId: org.id },
      orderBy: { date: "asc" },
      include: { _count: { select: { registrations: true } } },
    }),
    prisma.registration.count({ where: { event: { orgId: org.id } } }),
    prisma.registration.findMany({
      where: { event: { orgId: org.id } },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { event: { select: { name: true, slug: true } }, ticketCategory: { select: { name: true } } },
    }),
  ]);

  const totalEvents = events.length;
  const activeEvents = events.filter((e) => e.status === "PUBLISHED").length;
  const upcoming = events.filter((e) => new Date(e.date) >= now && e.status !== "CANCELLED");
  const past = events.filter((e) => new Date(e.date) < now || e.status === "CANCELLED");

  const stats = [
    { label: "Total events", value: totalEvents },
    { label: "Active (published) events", value: activeEvents },
    { label: "Total registrations", value: totalRegistrations },
  ];

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <p className="text-3xl font-bold text-indigo-700">{s.value}</p>
            <p className="mt-1 text-sm text-gray-600">{s.label}</p>
          </Card>
        ))}
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Upcoming events</h2>
        {upcoming.length === 0 ? (
          <EmptyState title="No upcoming events" body="Create your first event to get started." />
        ) : (
          <div className="space-y-2">
            {upcoming.map((e) => (
              <EventRow key={e.id} event={e} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Recent registrations</h2>
        {recentRegistrations.length === 0 ? (
          <EmptyState title="No registrations yet" body="Registrations will show up here once people sign up for your events." />
        ) : (
          <Card className="divide-y divide-gray-100">
            {recentRegistrations.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <p className="font-medium">{r.name} <span className="font-normal text-gray-500">· {r.email}</span></p>
                  <p className="text-gray-600">
                    {r.event.name} · {r.ticketCategory.name}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-gray-500">{r.createdAt.toLocaleString("en-IN")}</span>
              </div>
            ))}
          </Card>
        )}
      </section>

      {past.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">Past events</h2>
          <div className="space-y-2">
            {past.map((e) => (
              <EventRow key={e.id} event={e} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function EventRow({ event }: { event: { id: string; slug: string; name: string; date: Date; status: string; _count: { registrations: number } } }) {
  const statusColor = { PUBLISHED: "green", DRAFT: "gray", CLOSED: "amber", CANCELLED: "red" } as const;
  return (
    <Link href={`/dashboard/events/${event.id}`}>
      <Card className="flex items-center justify-between gap-3 px-4 py-3 transition hover:shadow-md">
        <div>
          <p className="font-medium">{event.name}</p>
          <p className="text-sm text-gray-600">
            {new Date(event.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {event._count.registrations} registrations
          </p>
        </div>
        <Badge color={statusColor[event.status as keyof typeof statusColor] || "gray"}>{event.status}</Badge>
      </Card>
    </Link>
  );
}
