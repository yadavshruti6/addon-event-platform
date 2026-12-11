import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentOrg } from "@/lib/auth";
import { Card, Badge } from "@/components/ui";
import { OrgToggle } from "@/components/OrgToggle";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const org = await getCurrentOrg();
  if (!org) redirect("/login");
  if (!org.isAdmin) redirect("/dashboard");

  const [orgs, events, totalRegistrations] = await Promise.all([
    prisma.organization.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { events: true } } },
    }),
    prisma.event.findMany({
      orderBy: { createdAt: "desc" },
      include: { org: { select: { name: true } }, _count: { select: { registrations: true } } },
    }),
    prisma.registration.count(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-bold">Platform admin</h1>
      <p className="mt-1 text-sm text-gray-600">Overview of every organization, event and registration on the platform.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Card className="p-5"><p className="text-3xl font-bold text-indigo-700">{orgs.length}</p><p className="text-sm text-gray-600">Organizations</p></Card>
        <Card className="p-5"><p className="text-3xl font-bold text-indigo-700">{events.length}</p><p className="text-sm text-gray-600">Events</p></Card>
        <Card className="p-5"><p className="text-3xl font-bold text-indigo-700">{totalRegistrations}</p><p className="text-sm text-gray-600">Total registrations</p></Card>
      </div>

      <h2 className="mb-3 mt-8 text-lg font-semibold">Organizations</h2>
      <Card className="divide-y divide-gray-100">
        {orgs.map((o) => (
          <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="font-medium">{o.name} {o.isAdmin && <Badge color="indigo">admin</Badge>}</p>
              <p className="text-sm text-gray-600">{o.email} · {o.phone} · {o._count.events} events</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge color={o.isActive ? "green" : "red"}>{o.isActive ? "Active" : "Deactivated"}</Badge>
              {o.id !== org.id && <OrgToggle orgId={o.id} isActive={o.isActive} orgName={o.name} />}
            </div>
          </div>
        ))}
      </Card>

      <h2 className="mb-3 mt-8 text-lg font-semibold">All events</h2>
      <Card className="divide-y divide-gray-100">
        {events.map((e) => (
          <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="font-medium">{e.name}</p>
              <p className="text-sm text-gray-600">
                by {e.org.name} · {new Date(e.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {e._count.registrations} registrations
              </p>
            </div>
            <Badge color={e.status === "PUBLISHED" ? "green" : e.status === "CANCELLED" ? "red" : e.status === "CLOSED" ? "amber" : "gray"}>
              {e.status}
            </Badge>
          </div>
        ))}
      </Card>
    </div>
  );
}
