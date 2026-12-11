import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, signSession, setSessionCookie } from "@/lib/auth";
import { orgLoginSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = orgLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues.map((i) => i.message).join("; ") },
        { status: 400 }
      );
    }
    const { email, password } = parsed.data;
    const org = await prisma.organization.findUnique({ where: { email } });
    if (!org || !(await verifyPassword(password, org.passwordHash))) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }
    if (!org.isActive) {
      return NextResponse.json({ error: "This account has been deactivated. Contact the platform admin." }, { status: 403 });
    }
    const token = signSession({ orgId: org.id, email: org.email, isAdmin: org.isAdmin });
    await setSessionCookie(token);
    return NextResponse.json({ org: { id: org.id, name: org.name, email: org.email, isAdmin: org.isAdmin } });
  } catch (err) {
    console.error("login error:", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
