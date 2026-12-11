import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, signSession, setSessionCookie } from "@/lib/auth";
import { orgRegisterSchema } from "@/lib/validation";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB base64 data URIs

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = orgRegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues.map((i) => i.message).join("; ") },
        { status: 400 }
      );
    }
    const { name, email, phone, password, description, logo } = parsed.data;
    if (logo && logo.length > MAX_IMAGE_BYTES * 1.4) {
      return NextResponse.json({ error: "Logo must be under 2 MB" }, { status: 400 });
    }
    const existing = await prisma.organization.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }
    const org = await prisma.organization.create({
      data: {
        name,
        email,
        phone,
        passwordHash: await hashPassword(password),
        description: description || null,
        logo: logo || null,
      },
    });
    const token = signSession({ orgId: org.id, email: org.email, isAdmin: org.isAdmin });
    await setSessionCookie(token);
    return NextResponse.json(
      { org: { id: org.id, name: org.name, email: org.email } },
      { status: 201 }
    );
  } catch (err) {
    console.error("register error:", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
