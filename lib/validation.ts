import { z } from "zod";

export const orgRegisterSchema = z.object({
  name: z.string().min(2, "Organization name is required"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().min(10, "Enter a valid phone number").max(15),
  password: z.string().min(8, "Password must be at least 8 characters"),
  description: z.string().optional(),
  logo: z.string().optional(), // base64 data URI, <= 2 MB (checked in the route)
});

export const orgLoginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const eventCreateSchema = z.object({
  name: z.string().min(2, "Event name is required"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  category: z.string().min(2, "Category is required"),
  date: z.string().min(1, "Date is required"), // YYYY-MM-DD
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Start time must be HH:MM"),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, "End time must be HH:MM"),
  venue: z.string().min(2, "Venue is required"),
  location: z.string().min(2, "Location is required"),
  mode: z.enum(["ONLINE", "OFFLINE"]),
  organizerName: z.string().min(2, "Organizer name is required"),
  organizerEmail: z.string().email("Enter a valid organizer email"),
  organizerPhone: z.string().min(10, "Enter a valid organizer phone"),
  contactInfo: z.string().optional(),
  banner: z.string().optional(),
  logo: z.string().optional(),
  registrationStart: z.string().optional(),
  registrationEnd: z.string().optional(),
  maxRegistrations: z.number().int().positive().optional().nullable(),
});

export const eventUpdateSchema = eventCreateSchema.partial().extend({
  status: z.enum(["DRAFT", "PUBLISHED", "CLOSED", "CANCELLED"]).optional(),
});

export const ticketCategorySchema = z.object({
  name: z.string().min(1, "Category name is required"),
  description: z.string().optional(),
  quantity: z.number().int().min(0, "Quantity cannot be negative"),
});

export const formFieldSchema = z.object({
  key: z.string().min(1).regex(/^[a-zA-Z][a-zA-Z0-9_]*$/, "Key must start with a letter and contain only letters, numbers and _"),
  label: z.string().min(1, "Label is required"),
  type: z.enum(["short_text", "long_text", "email", "phone", "number", "dropdown", "radio", "checkbox", "date"]),
  required: z.boolean().default(false),
  options: z.array(z.string().min(1)).optional().nullable(),
  placeholder: z.string().optional().nullable(),
});

export const landingPageSchema = z.object({
  template: z.enum(["classic", "modern"]),
  theme: z.object({
    primaryColor: z.string(),
    accentColor: z.string(),
    fontFamily: z.enum(["sans", "serif", "mono"]),
  }),
  sections: z.array(
    z.object({
      id: z.string(),
      type: z.string(),
      title: z.string(),
      visible: z.boolean(),
      content: z.string().optional(),
      items: z.array(z.record(z.string(), z.any())).optional(),
    })
  ),
});

/** Validate one registration field value against its field definition. */
export function validateFieldValue(
  field: { type: string; required: boolean; label: string; options?: string[] | null },
  value: unknown
): string | null {
  const v = typeof value === "string" ? value.trim() : value;
  if (field.required && (v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0))) {
    return `${field.label} is required`;
  }
  if (v === undefined || v === null || v === "") return null;
  switch (field.type) {
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v)) ? null : "Enter a valid email";
    case "phone":
      return /^[+]?[\d\s()-]{10,15}$/.test(String(v)) ? null : "Enter a valid phone number";
    case "number":
      return isNaN(Number(v)) ? "Enter a valid number" : null;
    case "date":
      return isNaN(Date.parse(String(v))) ? "Enter a valid date" : null;
    case "dropdown":
    case "radio":
      return field.options && field.options.length > 0 && !field.options.includes(String(v))
        ? "Choose one of the given options"
        : null;
    case "checkbox":
      if (!Array.isArray(v)) return "Choose at least one option";
      return field.options && v.some((x) => !field.options!.includes(String(x)))
        ? "Choose only from the given options"
        : null;
    default:
      return null;
  }
}
