import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentOrg } from "@/lib/auth";
import TicketEditor, { type TicketDef } from "@/components/TicketEditor";

export const dynamic = "force-dynamic";

export default async function TicketsPage({ params }: { params: Promise<{ id: string }> }) {
  const org = await getCurrentOrg();
  if (!org) redirect("/login");
  const { id } = await params;
  const event = await prisma.event.findFirst({
    where: { id, orgId: org.id },
    include: { ticketCategories: { orderBy: { order: "asc" }, include: { _count: { select: { registrations: true } } } } },
  });
  if (!event) notFound();

  const initial: TicketDef[] = event.ticketCategories.map((t) => ({
    id: t.id,
    name: t.name,
    description: t.description || "",
    quantity: t.quantity,
    sold: t._count.registrations,
    remaining: Math.max(0, t.quantity - t._count.registrations),
  }));

  return (
    <div>
      <h2 className="mb-1 text-xl font-bold">Ticket categories &amp; capacity — {event.name}</h2>
      <p className="mb-5 text-sm text-gray-600">
        Set how many seats each category gets. The public page shows remaining seats live and stops
        registrations when a category sells out or the registration window ends.
      </p>
      <TicketEditor eventId={event.id} initial={initial} />
    </div>
  );
}
