/**
 * Generated database types.
 *
 * Verified against the live project on 2026-11-26 with a read-only catalog
 * inspection, extended on 2026-11-29 with the Phase 6 `services` table, and
 * extended again on 2026-11-30 with the Phase 7 `invoice_items` / `payments`
 * tables and the ten invoice/payment RPCs (read-only inspection with
 * `docs/sql/07-inspect-invoices.sql`). Only inspected objects are declared.
 *
 * When the full schema is approved, replace this file with the real output of:
 *
 *   npx supabase gen types typescript --project-id <project-ref> --schema public > src/types/database.ts
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      clinic_settings: {
        Row: {
          id: boolean;
          clinic_name_ar: string | null;
          clinic_name_en: string | null;
          phone: string | null;
          email: string | null;
          address_ar: string | null;
          address_en: string | null;
          country_code: string | null;
          currency_code: string | null;
          time_zone: string | null;
          supported_languages: string[] | null;
          default_language: string | null;
          logo_path: string | null;
          tax_enabled: boolean | null;
          tax_rate: number | null;
          invoice_prefix: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: boolean;
          clinic_name_ar?: string | null;
          clinic_name_en?: string | null;
          phone?: string | null;
          email?: string | null;
          address_ar?: string | null;
          address_en?: string | null;
          country_code?: string | null;
          currency_code?: string | null;
          time_zone?: string | null;
          supported_languages?: string[] | null;
          default_language?: string | null;
          logo_path?: string | null;
          tax_enabled?: boolean | null;
          tax_rate?: number | null;
          invoice_prefix?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: boolean;
          clinic_name_ar?: string | null;
          clinic_name_en?: string | null;
          phone?: string | null;
          email?: string | null;
          address_ar?: string | null;
          address_en?: string | null;
          country_code?: string | null;
          currency_code?: string | null;
          time_zone?: string | null;
          supported_languages?: string[] | null;
          default_language?: string | null;
          logo_path?: string | null;
          tax_enabled?: boolean | null;
          tax_rate?: number | null;
          invoice_prefix?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      clinic_working_hours: {
        Row: {
          id: string;
          weekday: number;
          opens_at: string;
          closes_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          weekday: number;
          opens_at: string;
          closes_at: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          weekday?: number;
          opens_at?: string;
          closes_at?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      patients: {
        Row: {
          id: string;
          full_name: string;
          phone: string;
          email: string | null;
          date_of_birth: string | null;
          gender: string | null;
          address: string | null;
          notes: string | null;
          photo_path: string | null;
          archived_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          full_name: string;
          phone: string;
          email?: string | null;
          date_of_birth?: string | null;
          gender?: string | null;
          address?: string | null;
          notes?: string | null;
          photo_path?: string | null;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          phone?: string;
          email?: string | null;
          date_of_birth?: string | null;
          gender?: string | null;
          address?: string | null;
          notes?: string | null;
          photo_path?: string | null;
          archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      appointments: {
        Row: {
          id: string;
          patient_id: string;
          start_at: string;
          end_at: string;
          status: Database["public"]["Enums"]["appointment_status"];
          reason: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
          cancellation_reason: string | null;
        };
        Insert: {
          id?: string;
          patient_id: string;
          start_at: string;
          end_at: string;
          status?: Database["public"]["Enums"]["appointment_status"];
          reason?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
          cancellation_reason?: string | null;
        };
        Update: {
          id?: string;
          patient_id?: string;
          start_at?: string;
          end_at?: string;
          status?: Database["public"]["Enums"]["appointment_status"];
          reason?: string | null;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
          cancellation_reason?: string | null;
        };
        Relationships: [];
      };
      services: {
        Row: {
          id: string;
          name_ar: string;
          name_en: string;
          description_ar: string | null;
          description_en: string | null;
          default_price: number;
          image_path: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name_ar: string;
          name_en: string;
          description_ar?: string | null;
          description_en?: string | null;
          /** PostgREST accepts a decimal string, which keeps money off floats. */
          default_price?: number | string;
          image_path?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name_ar?: string;
          name_en?: string;
          description_ar?: string | null;
          description_en?: string | null;
          /** PostgREST accepts a decimal string, which keeps money off floats. */
          default_price?: number | string;
          image_path?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      invoices: {
        Row: {
          id: string;
          invoice_number: string | null;
          patient_id: string;
          appointment_id: string | null;
          status: Database["public"]["Enums"]["invoice_status"];
          issue_date: string;
          due_date: string | null;
          currency_code: string | null;
          subtotal_amount: number;
          discount_amount: number;
          tax_rate: number;
          tax_amount: number;
          total_amount: number;
          notes: string | null;
          issued_at: string | null;
          voided_at: string | null;
          void_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          invoice_number?: string | null;
          patient_id: string;
          appointment_id?: string | null;
          status?: Database["public"]["Enums"]["invoice_status"];
          issue_date?: string;
          due_date?: string | null;
          currency_code?: string | null;
          subtotal_amount?: number;
          discount_amount?: number;
          tax_rate?: number;
          tax_amount?: number;
          total_amount?: number;
          notes?: string | null;
          issued_at?: string | null;
          voided_at?: string | null;
          void_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          invoice_number?: string | null;
          patient_id?: string;
          appointment_id?: string | null;
          status?: Database["public"]["Enums"]["invoice_status"];
          issue_date?: string;
          due_date?: string | null;
          currency_code?: string | null;
          subtotal_amount?: number;
          discount_amount?: number;
          tax_rate?: number;
          tax_amount?: number;
          total_amount?: number;
          notes?: string | null;
          issued_at?: string | null;
          voided_at?: string | null;
          void_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      invoice_items: {
        Row: {
          id: string;
          invoice_id: string;
          service_id: string | null;
          service_name_ar: string;
          service_name_en: string;
          quantity: number;
          unit_price: number;
          /** Generated: `round(quantity * unit_price, 2)`. Never written. */
          line_total: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          invoice_id: string;
          service_id?: string | null;
          service_name_ar: string;
          service_name_en: string;
          quantity?: number | string;
          unit_price: number | string;
          created_at?: string;
        };
        Update: {
          id?: string;
          invoice_id?: string;
          service_id?: string | null;
          service_name_ar?: string;
          service_name_en?: string;
          quantity?: number | string;
          unit_price?: number | string;
          created_at?: string;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          invoice_id: string;
          amount: number;
          /** CHECK (payment_method = 'cash'); cash is the only supported method. */
          payment_method: string;
          status: Database["public"]["Enums"]["payment_status"];
          payment_date: string;
          notes: string | null;
          reversed_at: string | null;
          reversal_reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          invoice_id: string;
          amount: number | string;
          payment_method?: string;
          status?: Database["public"]["Enums"]["payment_status"];
          payment_date?: string;
          notes?: string | null;
          reversed_at?: string | null;
          reversal_reason?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          invoice_id?: string;
          amount?: number | string;
          payment_method?: string;
          status?: Database["public"]["Enums"]["payment_status"];
          payment_date?: string;
          notes?: string | null;
          reversed_at?: string | null;
          reversal_reason?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      invoice_balances: {
        Row: {
          id: string | null;
          invoice_number: string | null;
          patient_id: string | null;
          appointment_id: string | null;
          invoice_status: Database["public"]["Enums"]["invoice_status"] | null;
          issue_date: string | null;
          due_date: string | null;
          currency_code: string | null;
          subtotal_amount: number | null;
          discount_amount: number | null;
          tax_amount: number | null;
          total_amount: number | null;
          paid_amount: number | null;
          remaining_balance: number | null;
          payment_status: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      get_dashboard_summary: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      create_appointment: {
        Args: {
          p_patient_id: string;
          p_start_at: string;
          p_end_at: string;
          p_reason?: string | null;
          p_notes?: string | null;
        };
        Returns: string;
      };
      update_appointment: {
        Args: {
          p_appointment_id: string;
          p_patient_id: string;
          p_start_at: string;
          p_end_at: string;
          p_reason?: string | null;
          p_notes?: string | null;
        };
        Returns: string;
      };
      set_appointment_status: {
        Args: {
          p_appointment_id: string;
          p_new_status: Database["public"]["Enums"]["appointment_status"];
          p_reason?: string | null;
        };
        Returns: string;
      };
      create_draft_invoice: {
        Args: {
          p_patient_id: string;
          p_appointment_id?: string | null;
          p_due_date?: string | null;
          p_notes?: string | null;
        };
        Returns: string;
      };
      update_draft_invoice: {
        Args: {
          p_invoice_id: string;
          p_due_date: string | null;
          p_notes: string | null;
        };
        Returns: string;
      };
      add_invoice_item: {
        Args: {
          p_invoice_id: string;
          p_service_id: string;
          /** `numeric(10,2)`; pass a decimal string, never a float. */
          p_quantity?: number | string;
          /** `numeric(12,2)`; omitted to use the service default price. */
          p_unit_price?: number | string | null;
        };
        Returns: string;
      };
      update_invoice_item: {
        Args: {
          p_item_id: string;
          p_quantity: number | string;
          p_unit_price: number | string;
        };
        Returns: string;
      };
      remove_invoice_item: {
        Args: { p_item_id: string };
        Returns: string;
      };
      set_invoice_discount: {
        Args: {
          p_invoice_id: string;
          p_discount_amount: number | string;
        };
        Returns: string;
      };
      issue_invoice: {
        Args: {
          p_invoice_id: string;
          p_due_date?: string | null;
        };
        /** The generated `PREFIX-YEAR-NNNNNN` invoice number. */
        Returns: string;
      };
      void_invoice: {
        Args: { p_invoice_id: string; p_reason: string };
        Returns: string;
      };
      record_cash_payment: {
        Args: {
          p_invoice_id: string;
          p_amount: number | string;
          /** Omitted on purpose: the database stamps `now()`. */
          p_payment_date?: string;
          p_notes?: string | null;
        };
        Returns: string;
      };
      reverse_payment: {
        Args: { p_payment_id: string; p_reason: string };
        Returns: string;
      };
    };
    Enums: {
      appointment_status:
        | "scheduled"
        | "confirmed"
        | "completed"
        | "cancelled"
        | "no_show";
      invoice_status: "draft" | "issued" | "void";
      payment_status: "posted" | "reversed";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
