"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import { Card } from "@/components/ui";

export default function SuccessPage({ params }: { params: Promise<{ slug: string }> }) {
  const searchParams = useSearchParams();
  const rid = searchParams.get("rid") || "";
  const [slug, setSlug] = useState("");
  const [qr, setQr] = useState("");

  useEffect(() => {
    params.then((p) => setSlug(p.slug));
  }, [params]);

  useEffect(() => {
    if (!rid) return;
    QRCode.toDataURL(rid, { width: 220, margin: 1 }).then(setQr).catch(() => setQr(""));
  }, [rid]);

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <Card className="p-8 text-center">
        <p className="text-5xl">🎉</p>
        <h1 className="mt-3 text-2xl font-bold">Registration confirmed!</h1>
        <p className="mt-2 text-gray-600">
          You&apos;re in. A confirmation email has been sent to you — keep your registration ID safe.
        </p>
        {rid && (
          <>
            <p className="mt-5 text-sm text-gray-500">Your registration ID</p>
            <p className="mt-1 rounded-lg bg-gray-100 px-3 py-2 font-mono text-lg font-bold tracking-wide">{rid}</p>
            {qr && (
              <div className="mt-5">
                <p className="mb-2 text-sm text-gray-600">Show this QR code at the venue entrance:</p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qr} alt={`QR code for ${rid}`} className="mx-auto rounded-lg border" width={220} height={220} />
              </div>
            )}
          </>
        )}
        <div className="mt-6 flex justify-center gap-3">
          {slug && (
            <Link href={`/event/${slug}`} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
              Back to event
            </Link>
          )}
          <Link href="/" className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            Browse more events
          </Link>
        </div>
      </Card>
    </div>
  );
}
