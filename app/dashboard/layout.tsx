import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentOrg } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const org = await getCurrentOrg();
  if (!org) redirect("/login");
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{org.name}</h1>
          <p className="text-sm text-gray-600">{org.email} · Organization dashboard</p>
        </div>
        <Link href="/dashboard/events/new" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
          + Create event
        </Link>
      </div>
      <nav className="mb-6 flex gap-1 border-b border-gray-200 text-sm">
        <Link href="/dashboard" className="border-b-2 border-transparent px-3 py-2 text-gray-600 hover:text-gray-900">
          Overview
        </Link>
        <Link href="/dashboard/events" className="border-b-2 border-transparent px-3 py-2 text-gray-600 hover:text-gray-900">
          My events
        </Link>
        {org.isAdmin && (
          <Link href="/admin" className="border-b-2 border-transparent px-3 py-2 font-medium text-indigo-600 hover:text-indigo-800">
            Admin panel
          </Link>
        )}
      </nav>
      {children}
    </div>
  );
}
