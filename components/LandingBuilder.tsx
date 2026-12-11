"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PublicLanding, { type LandingConfig, type LandingSection } from "@/components/PublicLanding";
import { Button, Card, Field, Input, Textarea, Select, ErrorBox } from "@/components/ui";

const SECTION_TYPES: Array<{ type: string; label: string }> = [
  { type: "about", label: "About the Event" },
  { type: "schedule", label: "Event Schedule" },
  { type: "speakers", label: "Speakers / Guests" },
  { type: "sponsors", label: "Sponsors" },
  { type: "venue", label: "Venue Details" },
  { type: "faqs", label: "FAQs" },
  { type: "contact", label: "Contact Information" },
];

function newSection(type: string): LandingSection {
  const label = SECTION_TYPES.find((s) => s.type === type)?.label || type;
  const base: LandingSection = { id: `${type}-${Date.now()}`, type, title: label, visible: true };
  if (["schedule", "speakers", "sponsors", "faqs"].includes(type)) base.items = [];
  else base.content = "";
  return base;
}

function blankItem(type: string): Record<string, string> {
  if (type === "schedule") return { time: "", title: "", description: "" };
  if (type === "speakers") return { name: "", role: "", bio: "" };
  if (type === "sponsors") return { name: "", website: "" };
  return { q: "", a: "" }; // faqs
}

const ITEM_LABELS: Record<string, Array<[string, string]>> = {
  schedule: [["time", "Time"], ["title", "Title"], ["description", "Description"]],
  speakers: [["name", "Name"], ["role", "Role / Title"], ["bio", "Bio"]],
  sponsors: [["name", "Sponsor name"], ["website", "Website (optional)"]],
  faqs: [["q", "Question"], ["a", "Answer"]],
};

export default function LandingBuilder({
  eventId,
  event,
  initial,
}: {
  eventId: string;
  event: Parameters<typeof PublicLanding>[0]["event"];
  initial: LandingConfig;
}) {
  const router = useRouter();
  const [config, setConfig] = useState<LandingConfig>(initial);
  const [showPreview, setShowPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [addType, setAddType] = useState("schedule");

  function updateSection(id: string, patch: Partial<LandingSection>) {
    setConfig((c) => ({ ...c, sections: c.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
    setSaved(false);
  }

  function moveSection(id: string, dir: -1 | 1) {
    setConfig((c) => {
      const idx = c.sections.findIndex((s) => s.id === id);
      const next = idx + dir;
      if (idx < 0 || next < 0 || next >= c.sections.length) return c;
      const sections = [...c.sections];
      [sections[idx], sections[next]] = [sections[next], sections[idx]];
      return { ...c, sections };
    });
    setSaved(false);
  }

  function removeSection(id: string) {
    if (!window.confirm("Remove this section from the landing page?")) return;
    setConfig((c) => ({ ...c, sections: c.sections.filter((s) => s.id !== id) }));
    setSaved(false);
  }

  function addSection() {
    if (config.sections.some((s) => s.type === addType)) {
      setError(`A "${SECTION_TYPES.find((s) => s.type === addType)?.label}" section already exists.`);
      return;
    }
    setError(null);
    setConfig((c) => ({ ...c, sections: [...c.sections, newSection(addType)] }));
    setSaved(false);
  }

  async function save() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/events/${eventId}/landing`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
    } finally {
      setLoading(false);
    }
  }

  const presentTypes = new Set(config.sections.map((s) => s.type));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={save} disabled={loading}>{loading ? "Saving…" : "Save landing page"}</Button>
        <Button variant="secondary" onClick={() => setShowPreview((v) => !v)}>
          {showPreview ? "Hide preview" : "Preview page"}
        </Button>
        {saved && <span className="text-sm font-medium text-green-700">Saved ✓</span>}
        <ErrorBox message={error} />
      </div>

      {showPreview && (
        <div>
          <p className="mb-2 text-sm text-gray-600">Preview — this is exactly what visitors will see (registration form hidden in preview).</p>
          <PublicLanding event={event} landing={config} />
        </div>
      )}

      <Card className="p-5">
        <h3 className="mb-4 text-lg font-semibold">Template &amp; theme</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Layout template">
            <div className="flex gap-2">
              {(["classic", "modern"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setConfig((c) => ({ ...c, template: t }))}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium capitalize ${config.template === t ? "border-indigo-600 bg-indigo-50 text-indigo-700" : "border-gray-300 bg-white text-gray-700"}`}
                >
                  {t}
                </button>
              ))}
            </div>
            <p className="mt-1 text-xs text-gray-500">Classic: neutral headings. Modern: event name in your primary color.</p>
          </Field>
          <Field label="Font">
            <Select value={config.theme.fontFamily} onChange={(e) => setConfig((c) => ({ ...c, theme: { ...c.theme, fontFamily: e.target.value as "sans" | "serif" | "mono" } }))}>
              <option value="sans">Sans-serif</option>
              <option value="serif">Serif</option>
              <option value="mono">Monospace</option>
            </Select>
          </Field>
          <Field label="Primary color">
            <div className="flex items-center gap-2">
              <Input type="color" value={config.theme.primaryColor} onChange={(e) => setConfig((c) => ({ ...c, theme: { ...c.theme, primaryColor: e.target.value } }))} className="h-10 w-14 p-1" />
              <Input value={config.theme.primaryColor} onChange={(e) => setConfig((c) => ({ ...c, theme: { ...c.theme, primaryColor: e.target.value } }))} />
            </div>
          </Field>
          <Field label="Accent color">
            <div className="flex items-center gap-2">
              <Input type="color" value={config.theme.accentColor} onChange={(e) => setConfig((c) => ({ ...c, theme: { ...c.theme, accentColor: e.target.value } }))} className="h-10 w-14 p-1" />
              <Input value={config.theme.accentColor} onChange={(e) => setConfig((c) => ({ ...c, theme: { ...c.theme, accentColor: e.target.value } }))} />
            </div>
          </Field>
        </div>
      </Card>

      <div>
        <h3 className="mb-3 text-lg font-semibold">Sections (drag the order with ↑ ↓)</h3>
        <div className="space-y-4">
          {config.sections.map((section, idx) => (
            <Card key={section.id} className="p-5">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Input
                  value={section.title}
                  onChange={(e) => updateSection(section.id, { title: e.target.value })}
                  className="w-64 font-semibold"
                  aria-label="Section title"
                />
                <label className="flex items-center gap-1 text-sm text-gray-600">
                  <input
                    type="checkbox"
                    checked={section.visible}
                    onChange={(e) => updateSection(section.id, { visible: e.target.checked })}
                  />
                  Visible
                </label>
                <span className="ml-auto flex gap-1">
                  <Button variant="secondary" onClick={() => moveSection(section.id, -1)} disabled={idx === 0} className="px-2">↑</Button>
                  <Button variant="secondary" onClick={() => moveSection(section.id, 1)} disabled={idx === config.sections.length - 1} className="px-2">↓</Button>
                  <Button variant="danger" onClick={() => removeSection(section.id)}>Remove</Button>
                </span>
              </div>

              {["about", "venue", "contact"].includes(section.type) && (
                <Textarea
                  rows={3}
                  value={section.content || ""}
                  onChange={(e) => updateSection(section.id, { content: e.target.value })}
                  placeholder={section.type === "about" ? "Tell visitors what this event is about…" : "Additional details…"}
                />
              )}

              {["schedule", "speakers", "sponsors", "faqs"].includes(section.type) && (
                <div className="space-y-3">
                  {(section.items || []).map((item, i) => (
                    <div key={i} className="rounded-lg border border-gray-200 bg-gray-50 p-3">
                      <div className="grid gap-2 sm:grid-cols-3">
                        {ITEM_LABELS[section.type].map(([key, label]) => (
                          <Field key={key} label={label}>
                            <Input
                              value={item[key] || ""}
                              onChange={(e) => {
                                const items = [...(section.items || [])];
                                items[i] = { ...items[i], [key]: e.target.value };
                                updateSection(section.id, { items });
                              }}
                            />
                          </Field>
                        ))}
                      </div>
                      <Button
                        variant="ghost"
                        className="mt-2 text-red-600"
                        onClick={() => updateSection(section.id, { items: (section.items || []).filter((_, j) => j !== i) })}
                      >
                        Remove this {section.type === "faqs" ? "question" : "item"}
                      </Button>
                    </div>
                  ))}
                  <Button
                    variant="secondary"
                    onClick={() => updateSection(section.id, { items: [...(section.items || []), blankItem(section.type)] })}
                  >
                    + Add {section.type === "schedule" ? "slot" : section.type === "speakers" ? "speaker" : section.type === "sponsors" ? "sponsor" : "question"}
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      </div>

      <Card className="flex flex-wrap items-end gap-2 p-4">
        <div className="min-w-56 flex-1">
          <Field label="Add a section">
            <Select value={addType} onChange={(e) => setAddType(e.target.value)}>
              {SECTION_TYPES.filter((s) => !presentTypes.has(s.type)).map((s) => (
                <option key={s.type} value={s.type}>{s.label}</option>
              ))}
              {SECTION_TYPES.filter((s) => presentTypes.has(s.type)).length === SECTION_TYPES.length && (
                <option value="">All section types are already added</option>
              )}
            </Select>
          </Field>
        </div>
        <Button variant="secondary" onClick={addSection} disabled={SECTION_TYPES.every((s) => presentTypes.has(s.type))}>
          + Add section
        </Button>
      </Card>

      <div>
        <Button onClick={save} disabled={loading}>{loading ? "Saving…" : "Save landing page"}</Button>
      </div>
    </div>
  );
}
