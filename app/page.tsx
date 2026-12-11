import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Card, Badge, EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

function formatDate(d: Date) {
  return d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}

export default async function HomePage() {
  const events = await prisma.event.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { date: "asc" },
    include: {
      org: { select: { name: true } },
      _count: { select: { registrations: true } },
      ticketCategories: { select: { quantity: true } },
    },
    take: 24,
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <section className="mb-10 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
          Discover events. Register in minutes.
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-gray-600">
          Organizations publish beautiful event pages here — conferences, hackathons, workshops
          and fests. Pick an event, choose a ticket, and you&apos;re in.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link href="/register" className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700">
            Create your event — it&apos;s free
          </Link>
          <Link href="/login" className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50">
            Organizer sign in
          </Link>
        </div>
      </section>

      <h2 className="mb-4 text-xl font-semibold">Upcoming published events</h2>
      {events.length === 0 ? (
        <EmptyState
          title="No events published yet"
          body="Be the first organization to publish an event — register above and create one in minutes."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => {
            const totalSeats = e.ticketCategories.reduce((s, t) => s + t.quantity, 0);
            const remaining = totalSeats - e._count.registrations;
            return (
              <Link key={e.id} href={`/event/${e.slug}`}>
                <Card className="overflow-hidden transition hover:shadow-md">
                  {e.banner ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={e.banner} alt={e.name} className="h-40 w-full object-cover" />
                  ) : (
                    <div className="flex h-40 w-full items-center justify-center bg-indigo-100 text-3xl font-bold text-indigo-400">
                      {e.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="p-4">
                    <div className="flex items-center gap-2">
                      <Badge color="indigo">{e.category}</Badge>
                      <Badge color={e.mode === "ONLINE" ? "blue" : "gray"}>{e.mode === "ONLINE" ? "Online" : "In person"}</Badge>
                    </div>
                    <h3 className="mt-2 text-base font-semibold leading-snug">{e.name}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-gray-600">{e.description}</p>
                    <p className="mt-3 text-sm text-gray-700">
                      📅 {formatDate(new Date(e.date))} · {e.startTime}–{e.endTime}
                    </p>
                    <p className="text-sm text-gray-700">📍 {e.location}</p>
                    <p className="mt-2 text-xs text-gray-500">
                      by {e.org.name} · {remaining > 0 ? `${remaining} seats left` : "Sold out"} · {e._count.registrations} registered
                    </p>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
