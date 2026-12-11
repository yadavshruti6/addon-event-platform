import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrg, getOrgEvent, errorResponse } from "@/lib/api-helpers";

type Params = { params: Promise<{ id: string }> };

function csvCell(value: unknown): string {
  const s = value === null || value === undefined ? "" : String(value);
  return `"${s.replace(/"/g, '""')}"`;
}

/**
 * GET /api/events/[id]/registrations
 * Query params: search (name/email/phone), category (ticket category id),
 * from / to (registration date YYYY-MM-DD), format=csv (download a CSV file).
 */
export async function GET(req: Request, { params }: Params) {
  const auth = await requireOrg();
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const event = await getOrgEvent(auth.orgId, id);
  if (!event) return errorResponse("Event not found", 404);

  const url = new URL(req.url);
  const search = (url.searchParams.get("search") || "").trim();
  const categoryId = url.searchParams.get("category") || "";
  const from = url.searchParams.get("from") || "";
  const to = url.searchParams.get("to") || "";
  const asCsv = url.searchParams.get("format") === "csv";

  const where: Record<string, unknown> = { eventId: id };
  if (categoryId) where.ticketCategoryId = categoryId;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
      { phone: { contains: search, mode: "insensitive" } },
    ];
  }
  if (from || to) {
    const createdAt: Record<string, Date> = {};
    if (from) createdAt.gte = new Date(from + "T00:00:00");
    if (to) createdAt.lte = new Date(to + "T23:59:59");
    where.createdAt = createdAt;
  }

  const registrations = await prisma.registration.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: { ticketCategory: { select: { name: true } } },
  });

  if (asCsv) {
    const fields = await prisma.formField.findMany({
      where: { eventId: id },
      orderBy: { order: "asc" },
    });
    const header = ["Registration ID", "Name", "Email", "Phone", "Ticket Category", "Registered At", ...fields.map((f) => f.label)];
    const rows = registrations.map((r) => {
      const data = (r.data as Record<string, unknown>) || {};
      return [
        r.registrationId,
        r.name,
        r.email,
        r.phone,
        r.ticketCategory.name,
        r.createdAt.toISOString(),
        ...fields.map((f) => {
          const v = data[f.key];
          return Array.isArray(v) ? v.join("; ") : v ?? "";
        }),
      ];
    });
    const csv = [header.map(csvCell).join(","), ...rows.map((row) => row.map(csvCell).join(","))].join("\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${event.slug}-participants.csv"`,
      },
    });
  }

  return NextResponse.json({
    registrations: registrations.map((r) => ({
      id: r.id,
      registrationId: r.registrationId,
      name: r.name,
      email: r.email,
      phone: r.phone,
      ticketCategory: r.ticketCategory.name,
      data: r.data,
      createdAt: r.createdAt,
    })),
    total: registrations.length,
  });
}
