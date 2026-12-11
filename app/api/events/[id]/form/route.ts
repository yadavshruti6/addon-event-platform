import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrg, getOrgEvent, errorResponse } from "@/lib/api-helpers";
import { formFieldSchema } from "@/lib/validation";
import { z } from "zod";

type Params = { params: Promise<{ id: string }> };

/** GET /api/events/[id]/form — the event's registration form fields. */
export async function GET(_req: Request, { params }: Params) {
  const auth = await requireOrg();
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const event = await getOrgEvent(auth.orgId, id);
  if (!event) return errorResponse("Event not found", 404);
  const fields = await prisma.formField.findMany({
    where: { eventId: id },
    orderBy: { order: "asc" },
  });
  return NextResponse.json({ fields });
}

/**
 * PUT /api/events/[id]/form — replace the whole field list (add/remove/reorder
 * in one save). The client sends the complete ordered list.
 */
export async function PUT(req: Request, { params }: Params) {
  const auth = await requireOrg();
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const event = await getOrgEvent(auth.orgId, id);
  if (!event) return errorResponse("Event not found", 404);
  try {
    const body = await req.json();
    const parsed = z.array(formFieldSchema).safeParse(body.fields);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues.map((i) => i.message).join("; "), 400);
    }
    const fields = parsed.data;
    // Keys must be unique within the event.
    const keys = fields.map((f) => f.key);
    if (new Set(keys).size !== keys.length) {
      return errorResponse("Field keys must be unique", 400);
    }
    // Dropdown / radio / checkbox need at least one option.
    for (const f of fields) {
      if (["dropdown", "radio", "checkbox"].includes(f.type) && (!f.options || f.options.length === 0)) {
        return errorResponse(`"${f.label}" needs at least one option`, 400);
      }
    }
    await prisma.$transaction([
      prisma.formField.deleteMany({ where: { eventId: id } }),
      ...fields.map((f, i) =>
        prisma.formField.create({
          data: {
            eventId: id,
            key: f.key,
            label: f.label,
            type: f.type,
            required: f.required,
            options: f.options ?? undefined,
            placeholder: f.placeholder ?? null,
            order: i,
            isBuiltIn: ["fullName", "email", "phone"].includes(f.key),
          },
        })
      ),
    ]);
    const saved = await prisma.formField.findMany({
      where: { eventId: id },
      orderBy: { order: "asc" },
    });
    return NextResponse.json({ fields: saved });
  } catch (err) {
    console.error("save form error:", err);
    return errorResponse("Something went wrong. Please try again.", 500);
  }
}
