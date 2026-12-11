import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrg, getOrgEvent, errorResponse } from "@/lib/api-helpers";
import { landingPageSchema } from "@/lib/validation";

type Params = { params: Promise<{ id: string }> };

/** GET /api/events/[id]/landing — the event's landing-page config. */
export async function GET(_req: Request, { params }: Params) {
  const auth = await requireOrg();
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const event = await getOrgEvent(auth.orgId, id);
  if (!event) return errorResponse("Event not found", 404);
  return NextResponse.json({ landingPage: event.landingPage });
}

/** PUT /api/events/[id]/landing — replace the landing-page config. */
export async function PUT(req: Request, { params }: Params) {
  const auth = await requireOrg();
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const event = await getOrgEvent(auth.orgId, id);
  if (!event) return errorResponse("Event not found", 404);
  try {
    const body = await req.json();
    const parsed = landingPageSchema.safeParse(body);
    if (!parsed.success) {
      return errorResponse(parsed.error.issues.map((i) => i.message).join("; "), 400);
    }
    const updated = await prisma.event.update({
      where: { id },
      data: { landingPage: parsed.data },
    });
    return NextResponse.json({ landingPage: updated.landingPage });
  } catch (err) {
    console.error("save landing page error:", err);
    return errorResponse("Something went wrong. Please try again.", 500);
  }
}
