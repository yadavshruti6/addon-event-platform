"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, Card, Field, Input, ErrorBox } from "@/components/ui";
import { fileToDataUri } from "@/lib/client-utils";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [description, setDescription] = useState("");
  const [logo, setLogo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onLogoChange(file: File | undefined) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("Logo must be under 2 MB");
      return;
    }
    setLogo(await fileToDataUri(file));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password, description, logo: logo || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Registration failed");
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <Card className="p-6">
        <h1 className="text-xl font-bold">Register your organization</h1>
        <p className="mt-1 text-sm text-gray-600">
          Create events, publish landing pages and collect registrations — free.
        </p>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <Field label="Organization name" required>
            <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="e.g. TechKnow Society, IIIT Kota" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email" required>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="org@example.com" />
            </Field>
            <Field label="Phone" required>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="+91 98765 43210" />
            </Field>
          </div>
          <Field label="Password" required hint="At least 8 characters.">
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
          </Field>
          <Field label="About the organization">
            <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="A short description (optional)" />
          </Field>
          <Field label="Logo" hint="Optional, under 2 MB. Shown on your events.">
            <Input type="file" accept="image/*" onChange={(e) => onLogoChange(e.target.files?.[0])} />
          </Field>
          {logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="Logo preview" className="h-16 w-16 rounded-lg border object-cover" />
          )}
          <ErrorBox message={error} />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Creating account…" : "Create account"}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-gray-600">
          Already have an account?{" "}
          <Link href="/login" className="font-medium text-indigo-600 hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
