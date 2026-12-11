"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Field, Input, Textarea, Select, ErrorBox } from "@/components/ui";

export type FormFieldDef = {
  key: string;
  label: string;
  type: "short_text" | "long_text" | "email" | "phone" | "number" | "dropdown" | "radio" | "checkbox" | "date";
  required: boolean;
  options?: string[] | null;
  placeholder?: string | null;
};

const FIELD_TYPES: Array<{ value: FormFieldDef["type"]; label: string }> = [
  { value: "short_text", label: "Short text" },
  { value: "long_text", label: "Long text" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  { value: "number", label: "Number" },
  { value: "dropdown", label: "Dropdown" },
  { value: "radio", label: "Radio buttons" },
  { value: "checkbox", label: "Checkboxes" },
  { value: "date", label: "Date" },
];

const PRESETS: Array<{ key: string; label: string; type: FormFieldDef["type"]; options?: string[] }> = [
  { key: "college", label: "College / University", type: "short_text" },
  { key: "course", label: "Course / Branch", type: "short_text" },
  { key: "year", label: "Year of Study", type: "dropdown", options: ["1st Year", "2nd Year", "3rd Year", "4th Year", "Final Year", "Graduate"] },
  { key: "company", label: "Company", type: "short_text" },
  { key: "designation", label: "Designation", type: "short_text" },
  { key: "age", label: "Age", type: "number" },
  { key: "gender", label: "Gender", type: "dropdown", options: ["Female", "Male", "Non-binary", "Prefer not to say"] },
  { key: "address", label: "Address", type: "long_text" },
];

const CORE_KEYS = new Set(["fullName", "email", "phone"]);

function keyFromLabel(label: string): string {
  const k = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return k || `field_${Date.now().toString(36)}`;
}

export default function FormBuilder({ eventId, initial }: { eventId: string; initial: FormFieldDef[] }) {
  const router = useRouter();
  const [fields, setFields] = useState<FormFieldDef[]>(initial);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [presetKey, setPresetKey] = useState(PRESETS[0].key);

  function update(i: number, patch: Partial<FormFieldDef>) {
    setFields((f) => f.map((x, j) => (j === i ? { ...x, ...patch } : x)));
    setSaved(false);
  }

  function move(i: number, dir: -1 | 1) {
    setFields((f) => {
      const next = i + dir;
      if (next < 0 || next >= f.length) return f;
      const copy = [...f];
      [copy[i], copy[next]] = [copy[next], copy[i]];
      return copy;
    });
    setSaved(false);
  }

  function addPreset() {
    const preset = PRESETS.find((p) => p.key === presetKey);
    if (!preset) return;
    if (fields.some((f) => f.key === preset.key)) {
      setError(`"${preset.label}" is already in the form.`);
      return;
    }
    setError(null);
    setFields((f) => [...f, { key: preset.key, label: preset.label, type: preset.type, required: false, options: preset.options ?? null }]);
    setSaved(false);
  }

  function addCustom() {
    const key = `custom_${Date.now().toString(36)}`;
    setFields((f) => [...f, { key, label: "New question", type: "short_text", required: false, options: null }]);
    setSaved(false);
  }

  async function save() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/events/${eventId}/form`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      setFields(data.fields);
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={save} disabled={loading}>{loading ? "Saving…" : "Save form"}</Button>
        {saved && <span className="text-sm font-medium text-green-700">Saved ✓</span>}
        <ErrorBox message={error} />
      </div>
      <p className="text-sm text-gray-600">
        Full Name, Email and Phone are locked — every registration needs them for the confirmation.
        Everything else can be added, removed, reordered or made optional.
      </p>

      {fields.map((field, i) => {
        const locked = CORE_KEYS.has(field.key);
        const needsOptions = ["dropdown", "radio", "checkbox"].includes(field.type);
        return (
          <Card key={field.key} className="p-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_180px_auto]">
              <Field label="Label">
                <Input value={field.label} disabled={locked} onChange={(e) => update(i, { label: e.target.value, key: keyFromLabel(e.target.value) })} />
              </Field>
              <Field label="Field type">
                <Select value={field.type} disabled={locked} onChange={(e) => update(i, { type: e.target.value as FormFieldDef["type"], options: ["dropdown", "radio", "checkbox"].includes(e.target.value) ? ["Option 1", "Option 2"] : null })}>
                  {FIELD_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </Select>
              </Field>
              <div className="flex items-end gap-1 pb-1">
                <label className="flex items-center gap-1 text-sm text-gray-700">
                  <input type="checkbox" checked={field.required} disabled={locked} onChange={(e) => update(i, { required: e.target.checked })} />
                  Required
                </label>
                <Button variant="secondary" onClick={() => move(i, -1)} disabled={i === 0} className="px-2">↑</Button>
                <Button variant="secondary" onClick={() => move(i, 1)} disabled={i === fields.length - 1} className="px-2">↓</Button>
                {!locked && (
                  <Button variant="danger" onClick={() => setFields((f) => f.filter((_, j) => j !== i))}>Remove</Button>
                )}
              </div>
            </div>
            {needsOptions && (
              <Field label="Options (one per line)">
                <Textarea
                  rows={3}
                  value={(field.options || []).join("\n")}
                  onChange={(e) => update(i, { options: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })}
                  placeholder={"Option 1\nOption 2"}
                />
              </Field>
            )}
            <p className="mt-1 text-xs text-gray-500">Field key: {field.key}{locked ? " · locked" : ""}</p>
          </Card>
        );
      })}

      <Card className="flex flex-wrap items-end gap-2 p-4">
        <div className="min-w-56 flex-1">
          <Field label="Add a standard field">
            <Select value={presetKey} onChange={(e) => setPresetKey(e.target.value)}>
              {PRESETS.map((p) => (
                <option key={p.key} value={p.key}>{p.label}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Button variant="secondary" onClick={addPreset}>+ Add field</Button>
        <Button variant="secondary" onClick={addCustom}>+ Add custom question</Button>
      </Card>

      <Button onClick={save} disabled={loading}>{loading ? "Saving…" : "Save form"}</Button>
    </div>
  );
}
