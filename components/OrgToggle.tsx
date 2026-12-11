"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";

export function OrgToggle({ orgId, isActive, orgName }: { orgId: string; isActive: boolean; orgName: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  async function toggle() {
    if (!window.confirm(`${isActive ? "Deactivate" : "Activate"} "${orgName}"? ${isActive ? "They will not be able to sign in." : ""}`)) return;
    setLoading(true);
    try {
      const res = await fetch("/api/admin/organizations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orgId, isActive: !isActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed");
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Action failed");
    } finally {
      setLoading(false);
    }
  }
  return (
    <Button variant={isActive ? "danger" : "primary"} onClick={toggle} disabled={loading}>
      {isActive ? "Deactivate" : "Activate"}
    </Button>
  );
}
