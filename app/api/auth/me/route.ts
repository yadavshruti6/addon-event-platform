import { NextResponse } from "next/server";
import { getCurrentOrg } from "@/lib/auth";

export async function GET() {
  const org = await getCurrentOrg();
  if (!org) return NextResponse.json({ org: null }, { status: 401 });
  return NextResponse.json({
    org: {
      id: org.id,
      name: org.name,
      email: org.email,
      phone: org.phone,
      logo: org.logo,
      description: org.description,
      isAdmin: org.isAdmin,
    },
  });
}
