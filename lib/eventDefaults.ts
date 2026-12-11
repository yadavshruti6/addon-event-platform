/** Turn an event name into a URL-safe slug, e.g. "TechFest 2027" -> "techfest-2027". */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "event";
}

/** Unique registration ID, e.g. EVT-20261208-A1B2C3. */
export function makeRegistrationId(): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `EVT-${date}-${rand}`;
}

/** Default landing-page config for a newly created event. */
export function defaultLandingPage(eventName: string, description: string) {
  return {
    template: "classic",
    theme: { primaryColor: "#4f46e5", accentColor: "#0ea5e9", fontFamily: "sans" },
    sections: [
      { id: "about", type: "about", title: "About the Event", visible: true, content: description },
      { id: "schedule", type: "schedule", title: "Event Schedule", visible: true, items: [] },
      { id: "speakers", type: "speakers", title: "Speakers & Guests", visible: true, items: [] },
      { id: "sponsors", type: "sponsors", title: "Our Sponsors", visible: true, items: [] },
      { id: "venue", type: "venue", title: "Venue Details", visible: true, content: "" },
      { id: "faqs", type: "faqs", title: "FAQs", visible: true, items: [] },
      { id: "contact", type: "contact", title: "Contact Us", visible: true, content: "" },
    ],
  };
}

/** Default registration form fields for a newly created event. */
export function defaultFormFields(): Array<{
  key: string;
  label: string;
  type: "short_text" | "long_text" | "email" | "phone" | "number" | "dropdown" | "radio" | "checkbox" | "date";
  required: boolean;
  order: number;
  isBuiltIn: boolean;
}> {
  return [
    { key: "fullName", label: "Full Name", type: "short_text", required: true, order: 0, isBuiltIn: true },
    { key: "email", label: "Email", type: "email", required: true, order: 1, isBuiltIn: true },
    { key: "phone", label: "Phone", type: "phone", required: true, order: 2, isBuiltIn: true },
  ];
}

/** Default ticket categories for a newly created event. */
export function defaultTicketCategories() {
  return [{ name: "General", description: "General admission", quantity: 100, order: 0 }];
}
