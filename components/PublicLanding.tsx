import type { ReactNode } from "react";

export type LandingSection = {
  id: string;
  type: string;
  title: string;
  visible: boolean;
  content?: string;
  items?: Array<Record<string, string>>;
};

export type LandingConfig = {
  template: "classic" | "modern";
  theme: { primaryColor: string; accentColor: string; fontFamily: "sans" | "serif" | "mono" };
  sections: LandingSection[];
};

export type PublicEventInfo = {
  name: string;
  description: string;
  category: string;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  location: string;
  mode: "ONLINE" | "OFFLINE";
  organizerName: string;
  organizerEmail: string;
  organizerPhone: string;
  contactInfo: string | null;
  banner: string | null;
  logo: string | null;
};

const FONT_CLASS = { sans: "font-sans", serif: "font-serif", mono: "font-mono" } as const;

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

function Section({ section, children }: { section: LandingSection; children: ReactNode }) {
  if (!section.visible) return null;
  return (
    <section className="border-t border-gray-200 py-8 first:border-t-0">
      <h2 className="mb-4 text-2xl font-bold">{section.title}</h2>
      {children}
    </section>
  );
}

/**
 * Renders an event landing page from its config. Used by the public event page
 * and by the builder preview (same component = what you see is what publishes).
 */
export default function PublicLanding({
  event,
  landing,
  ticketsSummary,
  children,
}: {
  event: PublicEventInfo;
  landing: LandingConfig;
  ticketsSummary?: ReactNode;
  children?: ReactNode;
}) {
  const theme = landing.theme;
  const fontClass = FONT_CLASS[theme.fontFamily] || "font-sans";
  const isModern = landing.template === "modern";

  return (
    <div className={`${fontClass} overflow-hidden rounded-xl border border-gray-200 bg-white`}>
      {event.banner ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={event.banner} alt={event.name} className="h-64 w-full object-cover sm:h-80" />
      ) : (
        <div className="flex h-48 w-full items-center justify-center text-4xl font-bold text-white" style={{ background: theme.primaryColor }}>
          {event.name.slice(0, 2).toUpperCase()}
        </div>
      )}
      <div className="px-5 py-8 sm:px-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            {event.logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={event.logo} alt="Event logo" className="mb-3 h-14 w-14 rounded-lg border object-cover" />
            )}
            <h1 className="text-3xl font-bold leading-tight sm:text-4xl" style={{ color: isModern ? theme.primaryColor : undefined }}>
              {event.name}
            </h1>
            <p className="mt-2 max-w-2xl text-gray-600">{event.description}</p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm">
            <p className="font-medium">📅 {formatDate(event.date)}</p>
            <p className="text-gray-600">🕐 {event.startTime} – {event.endTime}</p>
            <p className="text-gray-600">📍 {event.venue}, {event.location}</p>
            <p className="mt-1 inline-flex rounded-full px-2 py-0.5 text-xs font-medium text-white" style={{ background: theme.accentColor }}>
              {event.mode === "ONLINE" ? "Online event" : "In-person event"}
            </p>
          </div>
        </div>

        {ticketsSummary}

        {landing.sections.map((section) => {
          switch (section.type) {
            case "about":
              return (
                <Section key={section.id} section={section}>
                  <p className="whitespace-pre-line text-gray-700">{section.content || event.description}</p>
                </Section>
              );
            case "schedule":
              return (
                <Section key={section.id} section={section}>
                  {(section.items || []).length === 0 ? (
                    <p className="text-sm text-gray-500">Schedule will be announced soon.</p>
                  ) : (
                    <ol className="space-y-3">
                      {(section.items || []).map((item, i) => (
                        <li key={i} className="flex gap-3">
                          <span className="w-20 shrink-0 text-sm font-semibold" style={{ color: theme.primaryColor }}>{item.time}</span>
                          <div>
                            <p className="font-medium">{item.title}</p>
                            {item.description && <p className="text-sm text-gray-600">{item.description}</p>}
                          </div>
                        </li>
                      ))}
                    </ol>
                  )}
                </Section>
              );
            case "speakers":
              return (
                <Section key={section.id} section={section}>
                  {(section.items || []).length === 0 ? (
                    <p className="text-sm text-gray-500">Speakers will be announced soon.</p>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {(section.items || []).map((item, i) => (
                        <div key={i} className="rounded-xl border border-gray-200 p-4">
                          <p className="font-semibold">{item.name}</p>
                          {item.role && <p className="text-sm" style={{ color: theme.primaryColor }}>{item.role}</p>}
                          {item.bio && <p className="mt-1 text-sm text-gray-600">{item.bio}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </Section>
              );
            case "sponsors":
              return (
                <Section key={section.id} section={section}>
                  {(section.items || []).length === 0 ? (
                    <p className="text-sm text-gray-500">No sponsors listed yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-3">
                      {(section.items || []).map((item, i) => (
                        <span key={i} className="rounded-full border border-gray-300 bg-gray-50 px-4 py-2 text-sm font-medium">
                          {item.website ? (
                            <a href={item.website} target="_blank" rel="noreferrer" className="hover:underline">{item.name}</a>
                          ) : (
                            item.name
                          )}
                        </span>
                      ))}
                    </div>
                  )}
                </Section>
              );
            case "venue":
              return (
                <Section key={section.id} section={section}>
                  <p className="text-gray-700">📍 {event.venue}, {event.location}</p>
                  {section.content && <p className="mt-2 whitespace-pre-line text-gray-600">{section.content}</p>}
                </Section>
              );
            case "faqs":
              return (
                <Section key={section.id} section={section}>
                  {(section.items || []).length === 0 ? (
                    <p className="text-sm text-gray-500">No questions yet.</p>
                  ) : (
                    <div className="space-y-4">
                      {(section.items || []).map((item, i) => (
                        <div key={i}>
                          <p className="font-medium">Q: {item.q}</p>
                          <p className="text-gray-600">A: {item.a}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </Section>
              );
            case "contact":
              return (
                <Section key={section.id} section={section}>
                  <p className="text-gray-700">Organizer: {event.organizerName}</p>
                  <p className="text-gray-700">Email: <a href={`mailto:${event.organizerEmail}`} className="text-indigo-600 hover:underline">{event.organizerEmail}</a></p>
                  <p className="text-gray-700">Phone: {event.organizerPhone}</p>
                  {event.contactInfo && <p className="mt-2 text-gray-600">{event.contactInfo}</p>}
                  {section.content && <p className="mt-2 whitespace-pre-line text-gray-600">{section.content}</p>}
                </Section>
              );
            default:
              return null;
          }
        })}

        {children && (
          <section className="border-t border-gray-200 py-8">
            <h2 className="mb-4 text-2xl font-bold">Register for this event</h2>
            {children}
          </section>
        )}
      </div>
    </div>
  );
}
