import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/auth";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "EventHub — Event Management & Registration Platform",
  description: "Organizations create events, publish landing pages, and collect registrations — all in one place.",
};

async function Header() {
  const cookieStore = await cookies();
  const session = verifySession(cookieStore.get("event_platform_session")?.value);
  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-lg font-bold text-indigo-700">
          EventHub
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          <Link href="/" className="rounded-lg px-3 py-2 text-gray-600 hover:bg-gray-100">
            Browse events
          </Link>
          {session ? (
            <>
              <Link href="/dashboard" className="rounded-lg px-3 py-2 font-medium text-gray-700 hover:bg-gray-100">
                Dashboard
              </Link>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-lg px-3 py-2 text-gray-600 hover:bg-gray-100">
                Sign in
              </Link>
              <Link href="/register" className="rounded-lg bg-indigo-600 px-3 py-2 font-medium text-white hover:bg-indigo-700">
                Register your organization
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

function LogoutButton() {
  async function logout() {
    "use server";
    const { clearSessionCookie } = await import("@/lib/auth");
    await clearSessionCookie();
    const { redirect } = await import("next/navigation");
    redirect("/");
  }
  return (
    <form action={logout}>
      <button type="submit" className="rounded-lg px-3 py-2 text-gray-600 hover:bg-gray-100">
        Sign out
      </button>
    </form>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-gray-50 text-gray-900">
        <Header />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-gray-200 bg-white py-6 text-center text-xs text-gray-500">
          EventHub — Event Management &amp; Registration Platform. Built for the Addon Shareware hiring assignment.
        </footer>
      </body>
    </html>
  );
}
