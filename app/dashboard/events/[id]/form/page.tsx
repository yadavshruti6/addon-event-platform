import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentOrg } from "@/lib/auth";
import FormBuilder, { type FormFieldDef } from "@/components/FormBuilder";

export const dynamic = "force-dynamic";

export default async function FormBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const org = await getCurrentOrg();
  if (!org) redirect("/login");
  const { id } = await params;
  const event = await prisma.event.findFirst({
    where: { id, orgId: org.id },
    include: { formFields: { orderBy: { order: "asc" } } },
  });
  if (!event) notFound();

  const initial: FormFieldDef[] = event.formFields.map((f) => ({
    key: f.key,
    label: f.label,
    type: f.type,
    required: f.required,
    options: (f.options as string[] | null) ?? null,
    placeholder: f.placeholder,
  }));

  return (
    <div>
      <h2 className="mb-1 text-xl font-bold">Registration form builder — {event.name}</h2>
      <p className="mb-5 text-sm text-gray-600">
        Choose what participants fill in. The form appears automatically on the event&apos;s public
        landing page, with validation for required fields, email and phone formats.
      </p>
      <FormBuilder eventId={event.id} initial={initial} />
    </div>
  );
}
