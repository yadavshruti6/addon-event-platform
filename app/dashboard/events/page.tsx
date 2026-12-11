import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentOrg } from "@/lib/auth";
import { Card, Badge, EmptyState, Button } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function MyEventsPage() {
  const org = await getCurrentOrg();
  if (!org) redirect("/login");
  const events = await prisma.event.findMany({
    where: { orgId: org.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { registrations: true } } },
  });

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold">My events</h2>
        <Link href="/dashboard/events/new">
          <Button>+ Create event</Button>
        </Link>
      </div>
      {events.length === 0 ? (
        <EmptyState title="No events yet" body="Create your first event to get started." />
      ) : (
        <div className="space-y-3">
          {events.map((e) => {
            const statusColor = { PUBLISHED: "green", DRAFT: "gray", CLOSED: "amber", CANCELLED: "red" } as const;
            return (
              <Card key={e.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
                <div>
                  <p className="font-semibold">{e.name}</p>
                  <p className="text-sm text-gray-600">
                    {new Date(e.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {e.location} · {e._count.registrations} registrations
                  </p>
                  <p className="text-xs text-gray-500">Public link: /event/{e.slug}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge color={statusColor[e.status as keyof typeof statusColor] || "gray"}>{e.status}</Badge>
                  <Link href={`/dashboard/events/${e.id}`}>
                    <Button variant="secondary">Manage</Button>
                  </Link>
                  {e.status === "PUBLISHED" && (
                    <Link href={`/event/${e.slug}`} target="_blank">
                      <Button variant="ghost">View page ↗</Button>
                    </Link>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
