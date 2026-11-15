import type { Service, TeamMember, Testimonial, EventType, GuestSize, BudgetRange } from "@/types";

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
  phoneNumbers: ["08128530694", "08124235237"],
  whatsappNumber: "08128530694",
  whatsappIntl: "2348128530694",
  email: "afonjaomotolani2018@gmail.com",
  openingHours: "Sunday – Saturday, 9:00 AM – 7:00 PM",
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

export const testimonials: Testimonial[] = [
  {
    quote:
      "Thanks for giving me the best decor on my wedding whilst working with my budget. You and your team over delivered on my wedding decoration. I'm short of words. ❤️❤️❤️",
    name: "Mabel",
    meta: "Bride, 2026",
  },
  {
    quote:
      "Hi Tolani, your team did a good job on the budget. Unfortunately we delayed them for backdrop.",
    name: "Hezekiah Tiamiyu",
    meta: "2024",
  },
  {
    quote:
      "Hi Tolani, good morning. Thank you very much, the decoration was amazing and the event was a success.",
    name: "Ashapraiz",
    meta: "2024",
  },
  {
    quote: "Exceptional brand.",
    name: "Phirstlaidi",
    meta: "2025",
  },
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
  { label: "About", href: "#about" },
  { label: "Services", href: "#services" },
  { label: "Gallery", href: "#gallery" },
  { label: "Team", href: "#team" },
  { label: "Testimonials", href: "#testimonials" },
  { label: "Book Now", href: "#booking" },
  { label: "Contact", href: "#contact" },
];

export const galleryImages = [
  "/images/event-03.jpg",
  "/images/event-04.png",
  "/images/event-05.png",
  "/images/event-06.png",
  "/images/event-07.png",
  "/images/event-08.png",
  "/images/event-09.png",
  "/images/event-10.jpg",
  "/images/event-11.png",
  "/images/event-12.png",
  "/images/event-13.jpg",
  "/images/event-14.jpg",
  "/images/event-15.jpg",
  "/images/event-16.jpg",
  "/images/event-17.jpg",
];
