export type EventType =
  | "Anniversary"
  | "Wedding"
  | "Birthday"
  | "Corporate Event"
  | "Burial"
  | "Engagement"
  | "Coronation";

export type GuestSize =
  | "50-100"
  | "100-200"
  | "200-300"
  | "300-500"
  | "500-800"
  | "800-1000"
  | "1000+";

export type BudgetRange =
  | "₦500k - ₦1M"
  | "₦1M - ₦3M"
  | "₦3M - ₦5M"
  | "₦5M - ₦8M"
  | "₦8M - ₦10M"
  | "₦10M+";

export interface BookingFormData {
  name: string;
  phone: string;
  eventType: EventType | "";
  eventDate: string;
  eventTheme: string;
  guestSize: GuestSize | "";
  budget: BudgetRange | "";
  additionalInfo: string;
  /** Customer agreed to receive occasional offers on WhatsApp. */
  offersOptIn: boolean;
}

export interface Service {
  id?: string;
  title: string;
  description?: string | null;
  /** Optional starting price shown on the service card, e.g. "₦750,000". */
  priceFrom?: string | null;
}

export interface TeamMember {
  name: string;
  role: string;
}

export interface Testimonial {
  id: string;
  quote: string;
  name: string;
  eventType?: string | null;
  year: number;
  rating?: number | null;
  photoUrl?: string | null;
}

export interface EventExperience {
  name: string;
  description: string;
}

export interface GalleryItem {
  id: string;
  src: string;
  title?: string | null;
  caption?: string | null;
  category?: string | null;
  width?: number | null;
  height?: number | null;
  /** Tiny blurred preview shown while the photo loads. */
  blurDataURL?: string | null;
}
