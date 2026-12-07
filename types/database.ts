/**
 * Database types for supabase/migrations. Hand-written because no Supabase
 * project exists yet; once one does, regenerate with `npm run db:types`.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type ReviewStatus = "pending" | "approved" | "rejected";
export type BookingStatus = "new" | "contacted" | "confirmed" | "completed" | "cancelled";

type Relationship = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

type Table<Row, Required extends keyof Row, Rel extends Relationship[] = []> = {
  Row: Row;
  Insert: Partial<Row> & Pick<Row, Required>;
  Update: Partial<Row>;
  Relationships: Rel;
};

export type ReviewRow = {
  id: string;
  full_name: string;
  event_type: string | null;
  body: string;
  event_year: number;
  rating: number | null;
  photo_path: string | null;
  status: ReviewStatus;
  created_at: string;
  updated_at: string;
  reviewed_at: string | null;
};

export type GalleryImageRow = {
  id: string;
  storage_path: string;
  title: string | null;
  caption: string | null;
  category_id: number | null;
  sort_order: number;
  is_published: boolean;
  width: number | null;
  height: number | null;
  created_at: string;
  updated_at: string;
};

export type EventCategoryRow = {
  id: number;
  name: string;
  sort_order: number;
  created_at: string;
};

export type SiteContentRow = {
  key: string;
  value: string;
  updated_at: string;
};

export type BookingRow = {
  id: string;
  name: string;
  phone: string;
  event_type: string;
  event_date: string;
  event_experience: string | null;
  guest_size: string | null;
  budget: string | null;
  additional_info: string | null;
  status: BookingStatus;
  admin_notes: string | null;
  marketing_opt_in: boolean;
  thanked_at: string | null;
  anniversary_sent_year: number | null;
  alert_sent_at: string | null;
  alert_error: string | null;
  created_at: string;
  updated_at: string;
};

export type MarketingContactRow = {
  id: string;
  phone: string;
  name: string | null;
  source: "booking" | "manual";
  opted_out_at: string | null;
  created_at: string;
  updated_at: string;
};

export type CampaignStatus = "sending" | "sent" | "failed";
export type CampaignRow = {
  id: string;
  name: string;
  template_name: string;
  template_language: string;
  status: CampaignStatus;
  recipient_count: number;
  created_by: string | null;
  created_at: string;
  completed_at: string | null;
};

export type CampaignMessageStatus = "accepted" | "sent" | "delivered" | "read" | "failed";
export type CampaignMessageRow = {
  id: string;
  campaign_id: string;
  contact_id: string | null;
  phone: string;
  wa_message_id: string | null;
  status: CampaignMessageStatus;
  error: string | null;
  created_at: string;
  updated_at: string;
};

export type ServiceRow = {
  id: string;
  title: string;
  description: string | null;
  price_from: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type AdminRow = {
  user_id: string;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      admins: Table<AdminRow, "user_id">;
      reviews: Table<ReviewRow, "full_name" | "body" | "event_year">;
      gallery_images: Table<
        GalleryImageRow,
        "storage_path",
        [
          {
            foreignKeyName: "gallery_images_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "event_categories";
            referencedColumns: ["id"];
          },
        ]
      >;
      event_categories: Table<EventCategoryRow, "name">;
      site_content: Table<SiteContentRow, "key" | "value">;
      bookings: Table<BookingRow, "name" | "phone" | "event_type" | "event_date">;
      services: Table<ServiceRow, "title">;
      marketing_contacts: Table<MarketingContactRow, "phone">;
      campaigns: Table<CampaignRow, "name" | "template_name" | "template_language">;
      campaign_messages: Table<
        CampaignMessageRow,
        "campaign_id" | "phone" | "status",
        [
          {
            foreignKeyName: "campaign_messages_campaign_id_fkey";
            columns: ["campaign_id"];
            isOneToOne: false;
            referencedRelation: "campaigns";
            referencedColumns: ["id"];
          },
        ]
      >;
    };
    Views: { [_ in never]: never };
    Functions: {
      is_admin: { Args: Record<string, never>; Returns: boolean };
    };
    Enums: {
      review_status: ReviewStatus;
      booking_status: BookingStatus;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
