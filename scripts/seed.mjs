// Seed script — creates the test accounts + a sample published event.
// Run: node scripts/seed.mjs
// Test credentials (also in the README):
//   Org:   Shruti Yadav / shrutiyadav7861@gmail.com / Shruti@2027
//   Admin: admin@eventhub.local / Admin@1234
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const orgPassword = await bcrypt.hash("Shruti@2027", 10);
  const adminPassword = await bcrypt.hash("Admin@1234", 10);

  const admin = await prisma.organization.upsert({
    where: { email: "admin@eventhub.local" },
    update: { passwordHash: adminPassword, isAdmin: true },
    create: {
      name: "EventHub Admin",
      email: "admin@eventhub.local",
      phone: "+91 90000 00000",
      passwordHash: adminPassword,
      description: "Platform administrator (test account).",
      isAdmin: true,
    },
  });
  console.log("admin:", admin.email);

  const org = await prisma.organization.upsert({
    where: { email: "shrutiyadav7861@gmail.com" },
    update: { name: "Shruti Yadav", phone: "+91 9555579927", passwordHash: orgPassword },
    create: {
      name: "Shruti Yadav",
      email: "shrutiyadav7861@gmail.com",
      phone: "+91 9555579927",
      passwordHash: orgPassword,
      description: "B.Tech ECE, IIIT Kota — Batch 2027. Organizes tech fests and hackathons.",
    },
  });
  console.log("org:", org.email);

  const event = await prisma.event.upsert({
    where: { slug: "techfest-2027" },
    update: {},
    create: {
      orgId: org.id,
      slug: "techfest-2027",
      name: "TechFest 2027",
      description:
        "IIIT Kota's annual technical festival — three days of hackathons, workshops, talks and competitions. Open to students from all colleges.",
      category: "Fest",
      date: new Date("2027-03-12T00:00:00"),
      startTime: "09:00",
      endTime: "18:00",
      venue: "IIIT Kota Campus",
      location: "Kota, Rajasthan",
      mode: "OFFLINE",
      organizerName: "Shruti Yadav",
      organizerEmail: "shrutiyadav7861@gmail.com",
      organizerPhone: "+91 9555579927",
      contactInfo: "Email techfest@iiitkota.ac.in or WhatsApp +91 9555579927.",
      status: "PUBLISHED",
      registrationStart: new Date("2026-12-01T00:00:00"),
      registrationEnd: new Date("2027-03-10T23:59:59"),
      maxRegistrations: 500,
      landingPage: {
        template: "modern",
        theme: { primaryColor: "#4f46e5", accentColor: "#0ea5e9", fontFamily: "sans" },
        sections: [
          { id: "about", type: "about", title: "About the Event", visible: true, content: "TechFest 2027 brings together 2,000+ students for three days of building, learning and competing. Expect a 24-hour hackathon, hands-on workshops, tech talks by industry engineers, and a project expo with prizes worth ₹2,00,000." },
          { id: "schedule", type: "schedule", title: "Event Schedule", visible: true, items: [
            { time: "09:00", title: "Registrations & breakfast", description: "Collect your badge and goodies." },
            { time: "10:00", title: "Opening ceremony", description: "Welcome note and keynote." },
            { time: "11:00", title: "Hackathon begins", description: "24 hours of building." },
            { time: "15:00", title: "Workshop: Building with LLMs", description: "Hands-on session in Lab 3." },
          ]},
          { id: "speakers", type: "speakers", title: "Speakers & Guests", visible: true, items: [
            { name: "Dr. Ananya Sharma", role: "Professor, IIIT Kota", bio: "Works on distributed systems and edge computing." },
            { name: "Rohan Mehta", role: "Senior Engineer, Product Company", bio: "Builds developer tools used by millions." },
          ]},
          { id: "sponsors", type: "sponsors", title: "Our Sponsors", visible: true, items: [
            { name: "TechCorp", website: "https://example.com" },
            { name: "CloudNine", website: "https://example.com" },
          ]},
          { id: "venue", type: "venue", title: "Venue Details", visible: true, content: "Main Auditorium and Lab Complex, IIIT Kota, Kota, Rajasthan 325003. Nearest railway station: Kota Junction (4 km). On-campus accommodation available for outstation participants." },
          { id: "faqs", type: "faqs", title: "FAQs", visible: true, items: [
            { q: "Who can attend?", a: "Any college student with a valid college ID. Both technical and non-technical participants are welcome." },
            { q: "Is there a fee?", a: "No. All registrations are free, including the hackathon." },
            { q: "Do I need a team for the hackathon?", a: "Teams of 2–4 work best. You can form one on the spot at the venue." },
          ]},
          { id: "contact", type: "contact", title: "Contact Us", visible: true, content: "Write to us any time — we reply within a day." },
        ],
      },
      formFields: {
        create: [
          { key: "fullName", label: "Full Name", type: "short_text", required: true, order: 0, isBuiltIn: true },
          { key: "email", label: "Email", type: "email", required: true, order: 1, isBuiltIn: true },
          { key: "phone", label: "Phone", type: "phone", required: true, order: 2, isBuiltIn: true },
          { key: "college", label: "College / University", type: "short_text", required: true, order: 3 },
          { key: "course", label: "Course / Branch", type: "short_text", required: false, order: 4 },
          { key: "year", label: "Year of Study", type: "dropdown", required: true, order: 5, options: ["1st Year", "2nd Year", "3rd Year", "4th Year", "Final Year", "Graduate"] },
          { key: "gender", label: "Gender", type: "dropdown", required: false, order: 6, options: ["Female", "Male", "Non-binary", "Prefer not to say"] },
        ],
      },
      ticketCategories: {
        create: [
          { name: "General", description: "General admission — all talks, workshops and the expo.", quantity: 300, order: 0 },
          { name: "Student", description: "For students with a valid college ID.", quantity: 150, order: 1 },
          { name: "VIP", description: "Reserved front-row seats + lunch with speakers.", quantity: 20, order: 2 },
        ],
      },
    },
    include: { ticketCategories: true },
  });
  console.log("event:", event.slug, event.status);

  const general = event.ticketCategories.find((t) => t.name === "General");
  const student = event.ticketCategories.find((t) => t.name === "Student");
  if (general && student) {
    const samples = [
      { name: "Aarav Patel", email: "aarav@example.com", phone: "+91 98765 00001", ticketCategoryId: general.id, data: { fullName: "Aarav Patel", email: "aarav@example.com", phone: "+91 98765 00001", college: "IIIT Kota", course: "B.Tech ECE", year: "3rd Year", gender: "Male" } },
      { name: "Priya Nair", email: "priya@example.com", phone: "+91 98765 00002", ticketCategoryId: student.id, data: { fullName: "Priya Nair", email: "priya@example.com", phone: "+91 98765 00002", college: "NIT Trichy", course: "B.Tech CSE", year: "2nd Year", gender: "Female" } },
      { name: "Kabir Singh", email: "kabir@example.com", phone: "+91 98765 00003", ticketCategoryId: general.id, data: { fullName: "Kabir Singh", email: "kabir@example.com", phone: "+91 98765 00003", college: "IIT Delhi", course: "B.Tech EE", year: "Final Year", gender: "Male" } },
    ];
    for (const s of samples) {
      await prisma.registration.upsert({
        where: { registrationId: `SEED-${s.email}` },
        update: {},
        create: { ...s, eventId: event.id, registrationId: `SEED-${s.email}` },
      });
    }
    console.log("sample registrations:", samples.length);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
