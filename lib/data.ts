import type {
  Service,
  TeamMember,
  Testimonial,
  EventType,
  GuestSize,
  BudgetRange,
  EventExperience,
} from "@/types";

export const business = {
  name: "TolaHands Events",
  tagline: "Imagination meets reality",
  yearEstablished: 2022,
  description:
    "TolaHands Events is founded from a deep love for transforming spaces, the brand has evolved into creating immersive atmospheres and unforgettable experiences.",
  descriptionExtended:
    "At the heart of what we do is YOU. We listen, we plan, and we thoughtfully design every detail to reflect your vision, ensuring your special moments are not only seen, but deeply felt.",
};

export const contact = {
  location: "Lagos",
  address: "37, Okelola Street, Afromedia, Ojo, Lagos.",
  phoneNumbers: ["08128530694", "07035743844", "07070311678"],
  whatsappNumber: "08128530694",
  whatsappIntl: "2348128530694",
  email: "afonjaomotolani2018@gmail.com",
  openingHours: "Sunday – Saturday, 9:00 AM – 7:00 PM",
};

export const socials = {
  tiktok: {
    label: "TikTok",
    handle: "@tola_hands",
    url: "https://www.tiktok.com/@tola_hands",
  },
};

export const mapEmbedSrc = `https://www.google.com/maps?q=${encodeURIComponent(
  contact.address,
)}&output=embed`;

export const team: TeamMember[] = [
  { name: "Afonja Omotolani", role: "Lead Decorator" },
  { name: "Afonja Funmilayo", role: "Team Member" },
  { name: "Ojedokun Joy", role: "Team Member" },
];

export const yearsOfExperience = 5;

export const services: Service[] = [
  { title: "Wedding Decoration" },
  { title: "Corporate Events Decoration" },
  { title: "Proposal Set Up" },
  { title: "Intimate Events" },
  { title: "Birthdays" },
  { title: "Venue Sourcing" },
];

export const servicesIntro =
  "From intimate events to large scale creations, each event is given the attention and precision that it requires — from ideation to execution.";

export const pricing = {
  note: "Each budget is created based on the intricacies each event carries. Our packages begin from ₦500,000 for small scale events, with a custom price value created for larger scale events.",
  startingFrom: "₦500,000",
  deposit:
    "A 50% deposit secures your date, with the balance due before execution of the job.",
};

/**
 * Built-in testimonials, shown only until Supabase is configured. Once it is,
 * the same reviews live in the database (seeded by the migration) and
 * new ones arrive through /submit-review.
 */
export const testimonials: Testimonial[] = [
  {
    id: "seed-mabel",
    quote:
      "Thanks for giving me the best decor on my wedding whilst working with my budget. You and your team over delivered on my wedding decoration. I'm short of words. ❤️❤️❤️",
    name: "Mabel",
    eventType: "Wedding",
    year: 2026,
  },
  {
    id: "seed-phirstlaidi",
    quote: "Exceptional brand.",
    name: "Phirstlaidi",
    year: 2025,
  },
  {
    id: "seed-adedolapo",
    quote:
      "I was mesmerized.\nI wish I was there to admire the beautiful skill in person.\nIn fact any ceremony there will be, successful even if enemies doesn't want.",
    name: "Adedolapo",
    eventType: "Attendee, Jovib",
    year: 2025,
  },
  {
    id: "seed-joelle",
    quote:
      "Thank you so much. Hope you all got home in good time.Looking forward to working with you soonest.My regards to everyone.",
    name: "Joelle Foods and Events",
    eventType: "Event Planner, Jovib",
    year: 2025,
  },
  {
    id: "seed-asha-praiz",
    quote:
      "Hi, Tolani good morning\nThank you very much the decoration was amazing and the program was a success.",
    name: "Asha Praiz",
    eventType: "Chairperson, Planning Committee: Commonwealth Day",
    year: 2025,
  },
  {
    id: "seed-hezekiah",
    quote:
      "Your team did a good job on the budget. Unfortunately we delayed them for the backdrop.",
    name: "Hezekiah",
    eventType: "Ode",
    year: 2025,
  },
  {
    id: "seed-ode-2024",
    quote:
      "Keep up the good work. It's nice,exact choice of color. Good customer relations most importantly. We stressed the team a little because we were trying to improvise for projector screen and they didn't complain.\nKudos to them.",
    name: "Anonymous",
    eventType: "Ode",
    year: 2024,
  },
  {
    id: "seed-moses",
    quote:
      "Working with Tolani, one quickly sees her dynamic energy, creativity and quest to achieve success.\nThe decoration was classic and top-notch and at such it added more beauty and spice to the occasion. Your proficiency in decoration are really amazing.\nI am satisfied with your job and I sincerely appreciate your efforts.\nLadies and gentlemen, I have no reservations in passing a recommendation and review.\nWith Love 💚",
    name: "Moses, Adekunle Sejiro (M.A.S)",
    year: 2024,
  },
];

/**
 * Event experiences: how a celebration should feel, not just its colours.
 * Shown on /services and offered in the booking form.
 */
export const eventExperiences: EventExperience[] = [
  {
    name: "Timeless Luxury",
    description:
      "Opulent florals, rich textures and soft candlelight. A grand, enduring elegance that feels as refined in photographs years from now as it does on the day.",
  },
  {
    name: "Modern Elegance",
    description:
      "Clean lines, sculptural pieces and considered lighting. Polished and current, with every detail placed with intent.",
  },
  {
    name: "Intimate Celebrations",
    description:
      "Warm, close and personal settings for smaller gatherings, where every guest feels part of the moment.",
  },
  {
    name: "Classic Romance",
    description:
      "Lush blooms, flowing drapery and a gentle glow, designed for love stories, proposals and anniversaries.",
  },
  {
    name: "Contemporary Minimalism",
    description:
      "Space, restraint and a few striking statements. Calm, airy atmospheres that let the occasion speak.",
  },
];

export const bookingExperienceOptions = [
  ...eventExperiences.map((experience) => experience.name),
  "Something else / help me decide",
];

export const eventTypes: EventType[] = [
  "Anniversary",
  "Wedding",
  "Birthday",
  "Corporate Event",
  "Burial",
  "Engagement",
  "Coronation",
];

/** Choices for “Event type or service received” on /submit-review. */
export const reviewEventTypes = [
  "Wedding",
  "Engagement",
  "Proposal",
  "Birthday",
  "Anniversary",
  "Corporate Event",
  "Intimate Event",
  "Coronation",
  "Burial",
  "Venue Sourcing",
  "Other",
];

export const guestSizes: GuestSize[] = [
  "50-100",
  "100-200",
  "200-300",
  "300-500",
  "500-800",
  "800-1000",
  "1000+",
];

export const budgetRanges: BudgetRange[] = [
  "₦500k - ₦1M",
  "₦1M - ₦3M",
  "₦3M - ₦5M",
  "₦5M - ₦8M",
  "₦8M - ₦10M",
  "₦10M+",
];

export const targetAudience = [
  "Intending Couples",
  "Event Planners",
  "Professionals",
  "Project Managers",
];

export const navLinks = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Gallery", href: "/gallery" },
  { label: "Testimonials", href: "/testimonials" },
  { label: "Contact", href: "/contact" },
];

export const bookingHref = "/contact#booking";
export const reviewHref = "/submit-review";

/** Built-in gallery, shown until images are published from the admin dashboard. */
export const galleryImages = [
  "/images/event-03.jpg",
  "/images/event-04.jpg",
  "/images/event-05.jpg",
  "/images/event-06.jpg",
  "/images/event-07.jpg",
  "/images/event-08.jpg",
  "/images/event-09.jpg",
  "/images/event-10.jpg",
  "/images/event-11.jpg",
  "/images/event-12.jpg",
  "/images/event-13.jpg",
  "/images/event-14.jpg",
  "/images/event-15.jpg",
  "/images/event-16.jpg",
  "/images/event-17.jpg",
];
