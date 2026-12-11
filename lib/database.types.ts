export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      blood_requests: {
        Row: {
          blood_group: Database['public']['Enums']['blood_group'];
          created_at: string;
          hospital_address: string | null;
          hospital_location: unknown;
          hospital_name: string;
          id: string;
          needed_by: string;
          patient_name: string;
          requester_id: string;
          requisition_path: string;
          status: Database['public']['Enums']['request_status'];
          units: number;
          urgency: Database['public']['Enums']['request_urgency'];
          accepted: boolean | null;
          compatible: boolean | null;
          distance_km: number | null;
          donor_count: number | null;
          hospital_point: Json | null;
        };
        ComputedFields:
          | 'accepted'
          | 'compatible'
          | 'distance_km'
          | 'donor_count'
          | 'hospital_point';
        Insert: {
          blood_group: Database['public']['Enums']['blood_group'];
          created_at?: string;
          hospital_address?: string | null;
          hospital_location: unknown;
          hospital_name: string;
          id?: string;
          needed_by: string;
          patient_name: string;
          requester_id?: string;
          requisition_path: string;
          status?: Database['public']['Enums']['request_status'];
          units: number;
          urgency: Database['public']['Enums']['request_urgency'];
        };
        Update: {
          blood_group?: Database['public']['Enums']['blood_group'];
          created_at?: string;
          hospital_address?: string | null;
          hospital_location?: unknown;
          hospital_name?: string;
          id?: string;
          needed_by?: string;
          patient_name?: string;
          requester_id?: string;
          requisition_path?: string;
          status?: Database['public']['Enums']['request_status'];
          units?: number;
          urgency?: Database['public']['Enums']['request_urgency'];
        };
        Relationships: [
          {
            foreignKeyName: 'blood_requests_requester_id_fkey';
            columns: ['requester_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      credits: {
        Row: {
          amount: number;
          attendee_id: string | null;
          created_at: string;
          donation_id: string | null;
          donor_id: string | null;
          event_id: string | null;
          id: string;
          reason: Database['public']['Enums']['credit_reason'];
          redemption_id: string | null;
          request_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          attendee_id?: string | null;
          created_at?: string;
          donation_id?: string | null;
          donor_id?: string | null;
          event_id?: string | null;
          id?: string;
          reason: Database['public']['Enums']['credit_reason'];
          redemption_id?: string | null;
          request_id?: string | null;
          user_id: string;
        };
        Update: {
          amount?: number;
          attendee_id?: string | null;
          created_at?: string;
          donation_id?: string | null;
          donor_id?: string | null;
          event_id?: string | null;
          id?: string;
          reason?: Database['public']['Enums']['credit_reason'];
          redemption_id?: string | null;
          request_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'credits_donation_id_fkey';
            columns: ['donation_id'];
            isOneToOne: false;
            referencedRelation: 'donations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'credits_event_id_attendee_id_fkey';
            columns: ['event_id', 'attendee_id'];
            isOneToOne: false;
            referencedRelation: 'event_attendees';
            referencedColumns: ['event_id', 'user_id'];
          },
          {
            foreignKeyName: 'credits_event_id_fkey';
            columns: ['event_id'];
            isOneToOne: false;
            referencedRelation: 'events';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'credits_redemption_id_fkey';
            columns: ['redemption_id'];
            isOneToOne: false;
            referencedRelation: 'redemptions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'credits_request_id_donor_id_fkey';
            columns: ['request_id', 'donor_id'];
            isOneToOne: false;
            referencedRelation: 'request_donors';
            referencedColumns: ['request_id', 'donor_id'];
          },
          {
            foreignKeyName: 'credits_request_id_fkey';
            columns: ['request_id'];
            isOneToOne: false;
            referencedRelation: 'blood_requests';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'credits_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      donations: {
        Row: {
          created_at: string;
          donated_on: string;
          donor_id: string;
          id: string;
          place_name: string;
          place_type: Database['public']['Enums']['donation_place'];
          request_id: string | null;
          award_donation: undefined | null;
        };
        ComputedFields: 'award_donation';
        Insert: {
          created_at?: string;
          donated_on: string;
          donor_id?: string;
          id?: string;
          place_name: string;
          place_type: Database['public']['Enums']['donation_place'];
          request_id?: string | null;
        };
        Update: {
          created_at?: string;
          donated_on?: string;
          donor_id?: string;
          id?: string;
          place_name?: string;
          place_type?: Database['public']['Enums']['donation_place'];
          request_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'donations_donor_id_fkey';
            columns: ['donor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'donations_request_id_fkey';
            columns: ['request_id'];
            isOneToOne: false;
            referencedRelation: 'blood_requests';
            referencedColumns: ['id'];
          },
        ];
      };
      event_attendees: {
        Row: {
          created_at: string;
          event_id: string;
          referred_by: string | null;
          user_id: string;
          award_drive: undefined | null;
        };
        ComputedFields: 'award_drive';
        Insert: {
          created_at?: string;
          event_id: string;
          referred_by?: string | null;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          event_id?: string;
          referred_by?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'event_attendees_event_id_fkey';
            columns: ['event_id'];
            isOneToOne: false;
            referencedRelation: 'events';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'event_attendees_referred_by_fkey';
            columns: ['referred_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'event_attendees_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      events: {
        Row: {
          about: string | null;
          banner_path: string | null;
          created_at: string;
          ends_at: string;
          goal: number | null;
          host_id: string;
          id: string;
          starts_at: string;
          status: Database['public']['Enums']['request_status'];
          title: string;
          venue: string;
          venue_address: string | null;
          venue_location: unknown;
          going: boolean | null;
          going_count: number | null;
          km_away: number | null;
          venue_point: Json | null;
        };
        ComputedFields: 'going' | 'going_count' | 'km_away' | 'venue_point';
        Insert: {
          about?: string | null;
          banner_path?: string | null;
          created_at?: string;
          ends_at: string;
          goal?: number | null;
          host_id?: string;
          id?: string;
          starts_at: string;
          status?: Database['public']['Enums']['request_status'];
          title: string;
          venue: string;
          venue_address?: string | null;
          venue_location: unknown;
        };
        Update: {
          about?: string | null;
          banner_path?: string | null;
          created_at?: string;
          ends_at?: string;
          goal?: number | null;
          host_id?: string;
          id?: string;
          starts_at?: string;
          status?: Database['public']['Enums']['request_status'];
          title?: string;
          venue?: string;
          venue_address?: string | null;
          venue_location?: unknown;
        };
        Relationships: [
          {
            foreignKeyName: 'events_host_id_fkey';
            columns: ['host_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      offers: {
        Row: {
          active: boolean;
          category: Database['public']['Enums']['offer_category'];
          cost: number;
          created_at: string;
          description: string | null;
          id: string;
          partner: string;
          per_user_limit: number;
          stock: number | null;
          terms: string | null;
          title: string;
          valid_until: string | null;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          category: Database['public']['Enums']['offer_category'];
          cost: number;
          created_at?: string;
          description?: string | null;
          id?: string;
          partner: string;
          per_user_limit?: number;
          stock?: number | null;
          terms?: string | null;
          title: string;
          valid_until?: string | null;
        };
        Update: {
          active?: boolean;
          category?: Database['public']['Enums']['offer_category'];
          cost?: number;
          created_at?: string;
          description?: string | null;
          id?: string;
          partner?: string;
          per_user_limit?: number;
          stock?: number | null;
          terms?: string | null;
          title?: string;
          valid_until?: string | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          available: boolean;
          avatar_path: string | null;
          blood_group: Database['public']['Enums']['blood_group'] | null;
          country: string;
          created_at: string;
          date_of_birth: string | null;
          full_name: string;
          home_location: unknown;
          id: string;
          is_admin: boolean;
          kyc_status: Database['public']['Enums']['kyc_status'];
          language: string;
          last_donated_at: string | null;
          notify_any_group: boolean;
          notify_drives: boolean;
          notify_radius_km: number;
          notify_reminders: boolean;
          notify_requests: boolean;
          notify_updates: boolean;
          phone: string | null;
          terms_accepted_at: string | null;
          updated_at: string;
          weight_kg: number | null;
          credit_balance: number | null;
          credits_earned: number | null;
          eligibility_issues: string[] | null;
          next_eligible_on: string | null;
        };
        ComputedFields:
          | 'credit_balance'
          | 'credits_earned'
          | 'eligibility_issues'
          | 'next_eligible_on';
        Insert: {
          available?: boolean;
          avatar_path?: string | null;
          blood_group?: Database['public']['Enums']['blood_group'] | null;
          country?: string;
          created_at?: string;
          date_of_birth?: string | null;
          full_name?: string;
          home_location?: unknown;
          id: string;
          is_admin?: boolean;
          kyc_status?: Database['public']['Enums']['kyc_status'];
          language?: string;
          last_donated_at?: string | null;
          notify_any_group?: boolean;
          notify_drives?: boolean;
          notify_radius_km?: number;
          notify_reminders?: boolean;
          notify_requests?: boolean;
          notify_updates?: boolean;
          phone?: string | null;
          terms_accepted_at?: string | null;
          updated_at?: string;
          weight_kg?: number | null;
        };
        Update: {
          available?: boolean;
          avatar_path?: string | null;
          blood_group?: Database['public']['Enums']['blood_group'] | null;
          country?: string;
          created_at?: string;
          date_of_birth?: string | null;
          full_name?: string;
          home_location?: unknown;
          id?: string;
          is_admin?: boolean;
          kyc_status?: Database['public']['Enums']['kyc_status'];
          language?: string;
          last_donated_at?: string | null;
          notify_any_group?: boolean;
          notify_drives?: boolean;
          notify_radius_km?: number;
          notify_reminders?: boolean;
          notify_requests?: boolean;
          notify_updates?: boolean;
          phone?: string | null;
          terms_accepted_at?: string | null;
          updated_at?: string;
          weight_kg?: number | null;
        };
        Relationships: [];
      };
      push_tokens: {
        Row: {
          platform: string | null;
          token: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          platform?: string | null;
          token: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          platform?: string | null;
          token?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'push_tokens_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      redemptions: {
        Row: {
          code: string;
          cost: number;
          created_at: string;
          id: string;
          offer_id: string;
          used_at: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          cost: number;
          created_at?: string;
          id?: string;
          offer_id: string;
          used_at?: string | null;
          user_id: string;
        };
        Update: {
          code?: string;
          cost?: number;
          created_at?: string;
          id?: string;
          offer_id?: string;
          used_at?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'redemptions_offer_id_fkey';
            columns: ['offer_id'];
            isOneToOne: false;
            referencedRelation: 'offers';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'redemptions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      reports: {
        Row: {
          created_at: string;
          details: string | null;
          event_id: string | null;
          id: string;
          reason: Database['public']['Enums']['report_reason'];
          reporter_id: string;
          request_id: string | null;
          reviewed_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          details?: string | null;
          event_id?: string | null;
          id?: string;
          reason: Database['public']['Enums']['report_reason'];
          reporter_id?: string;
          request_id?: string | null;
          reviewed_at?: string | null;
        };
        Update: {
          created_at?: string;
          details?: string | null;
          event_id?: string | null;
          id?: string;
          reason?: Database['public']['Enums']['report_reason'];
          reporter_id?: string;
          request_id?: string | null;
          reviewed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'reports_event_id_fkey';
            columns: ['event_id'];
            isOneToOne: false;
            referencedRelation: 'events';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reports_reporter_id_fkey';
            columns: ['reporter_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reports_request_id_fkey';
            columns: ['request_id'];
            isOneToOne: false;
            referencedRelation: 'blood_requests';
            referencedColumns: ['id'];
          },
        ];
      };
      request_alerts: {
        Row: {
          request_id: string;
          ring_km: number;
          sent_at: string;
        };
        ComputedFields: never;
        Insert: {
          request_id: string;
          ring_km: number;
          sent_at?: string;
        };
        Update: {
          request_id?: string;
          ring_km?: number;
          sent_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'request_alerts_request_id_fkey';
            columns: ['request_id'];
            isOneToOne: false;
            referencedRelation: 'blood_requests';
            referencedColumns: ['id'];
          },
        ];
      };
      request_donors: {
        Row: {
          confirmed_at: string | null;
          created_at: string;
          donor_id: string;
          referred_by: string | null;
          request_id: string;
          award_referral: undefined | null;
        };
        ComputedFields: 'award_referral';
        Insert: {
          confirmed_at?: string | null;
          created_at?: string;
          donor_id: string;
          referred_by?: string | null;
          request_id: string;
        };
        Update: {
          confirmed_at?: string | null;
          created_at?: string;
          donor_id?: string;
          referred_by?: string | null;
          request_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'request_donors_donor_id_fkey';
            columns: ['donor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'request_donors_referred_by_fkey';
            columns: ['referred_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'request_donors_request_id_fkey';
            columns: ['request_id'];
            isOneToOne: false;
            referencedRelation: 'blood_requests';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_request: {
        Args: { referrer?: string; request: string };
        Returns: undefined;
      };
      accept_terms: { Args: Record<PropertyKey, never>; Returns: undefined };
      accepted: {
        Args: {
          r: Omit<
            Database['public']['Tables']['blood_requests']['Row'],
            Database['public']['Tables']['blood_requests']['ComputedFields']
          >;
        };
        Returns: boolean;
      };
      alert_request_ring: {
        Args: {
          r: Omit<
            Database['public']['Tables']['blood_requests']['Row'],
            Database['public']['Tables']['blood_requests']['ComputedFields']
          >;
          ring: number;
        };
        Returns: undefined;
      };
      award_donation: {
        Args: {
          d: Omit<
            Database['public']['Tables']['donations']['Row'],
            Database['public']['Tables']['donations']['ComputedFields']
          >;
        };
        Returns: undefined;
      };
      award_drive: {
        Args: {
          a: Omit<
            Database['public']['Tables']['event_attendees']['Row'],
            Database['public']['Tables']['event_attendees']['ComputedFields']
          >;
        };
        Returns: undefined;
      };
      award_referral: {
        Args: {
          rd: Omit<
            Database['public']['Tables']['request_donors']['Row'],
            Database['public']['Tables']['request_donors']['ComputedFields']
          >;
        };
        Returns: undefined;
      };
      can_donate: {
        Args: {
          donor: Database['public']['Enums']['blood_group'];
          patient: Database['public']['Enums']['blood_group'];
        };
        Returns: boolean;
      };
      cancel_event: { Args: { event: string }; Returns: undefined };
      cancel_request: { Args: { request: string }; Returns: undefined };
      close_request: { Args: { request: string }; Returns: undefined };
      compatible: {
        Args: {
          r: Omit<
            Database['public']['Tables']['blood_requests']['Row'],
            Database['public']['Tables']['blood_requests']['ComputedFields']
          >;
        };
        Returns: boolean;
      };
      confirm_donation: { Args: { donor: string; request: string }; Returns: undefined };
      credit_balance: {
        Args: {
          p: Omit<
            Database['public']['Tables']['profiles']['Row'],
            Database['public']['Tables']['profiles']['ComputedFields']
          >;
        };
        Returns: number;
      };
      credits_earned: {
        Args: {
          p: Omit<
            Database['public']['Tables']['profiles']['Row'],
            Database['public']['Tables']['profiles']['ComputedFields']
          >;
        };
        Returns: number;
      };
      delete_account: { Args: Record<PropertyKey, never>; Returns: undefined };
      distance_km: {
        Args: {
          r: Omit<
            Database['public']['Tables']['blood_requests']['Row'],
            Database['public']['Tables']['blood_requests']['ComputedFields']
          >;
        };
        Returns: number;
      };
      donor_count: {
        Args: {
          r: Omit<
            Database['public']['Tables']['blood_requests']['Row'],
            Database['public']['Tables']['blood_requests']['ComputedFields']
          >;
        };
        Returns: number;
      };
      eligibility_issues: {
        Args: {
          p: Omit<
            Database['public']['Tables']['profiles']['Row'],
            Database['public']['Tables']['profiles']['ComputedFields']
          >;
        };
        Returns: string[];
      };
      events_by_distance: {
        Args: { lat?: number; lng?: number };
        Returns: {
          about: string | null;
          banner_path: string | null;
          created_at: string;
          ends_at: string;
          goal: number | null;
          host_id: string;
          id: string;
          starts_at: string;
          status: Database['public']['Enums']['request_status'];
          title: string;
          venue: string;
          venue_address: string | null;
          venue_location: unknown;
        }[];
        SetofOptions: {
          from: '*';
          to: 'events';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      expand_request_alerts: { Args: Record<PropertyKey, never>; Returns: undefined };
      going: {
        Args: {
          e: Omit<
            Database['public']['Tables']['events']['Row'],
            Database['public']['Tables']['events']['ComputedFields']
          >;
        };
        Returns: boolean;
      };
      going_count: {
        Args: {
          e: Omit<
            Database['public']['Tables']['events']['Row'],
            Database['public']['Tables']['events']['ComputedFields']
          >;
        };
        Returns: number;
      };
      hospital_point: {
        Args: {
          r: Omit<
            Database['public']['Tables']['blood_requests']['Row'],
            Database['public']['Tables']['blood_requests']['ComputedFields']
          >;
        };
        Returns: Json;
      };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      km_away: {
        Args: {
          e: Omit<
            Database['public']['Tables']['events']['Row'],
            Database['public']['Tables']['events']['ComputedFields']
          >;
        };
        Returns: number;
      };
      nearby_events: {
        Args: { radius_km: number };
        Returns: {
          about: string | null;
          banner_path: string | null;
          created_at: string;
          ends_at: string;
          goal: number | null;
          host_id: string;
          id: string;
          starts_at: string;
          status: Database['public']['Enums']['request_status'];
          title: string;
          venue: string;
          venue_address: string | null;
          venue_location: unknown;
        }[];
        SetofOptions: {
          from: '*';
          to: 'events';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      nearby_requests: {
        Args: { radius_km: number };
        Returns: {
          blood_group: Database['public']['Enums']['blood_group'];
          created_at: string;
          hospital_address: string | null;
          hospital_location: unknown;
          hospital_name: string;
          id: string;
          needed_by: string;
          patient_name: string;
          requester_id: string;
          requisition_path: string;
          status: Database['public']['Enums']['request_status'];
          units: number;
          urgency: Database['public']['Enums']['request_urgency'];
        }[];
        SetofOptions: {
          from: '*';
          to: 'blood_requests';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      next_eligible_on: {
        Args: {
          p: Omit<
            Database['public']['Tables']['profiles']['Row'],
            Database['public']['Tables']['profiles']['ComputedFields']
          >;
        };
        Returns: string;
      };
      npt: { Args: { ts: string }; Returns: string };
      redeem_offer: {
        Args: { offer: string };
        Returns: {
          code: string;
          cost: number;
          created_at: string;
          id: string;
          offer_id: string;
          used_at: string | null;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'redemptions';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      register_push_token: {
        Args: { platform: string; token: string };
        Returns: undefined;
      };
      release_request: { Args: { request: string }; Returns: undefined };
      remind_drives: { Args: Record<PropertyKey, never>; Returns: undefined };
      remind_eligible: { Args: Record<PropertyKey, never>; Returns: undefined };
      request_contacts: {
        Args: { request: string };
        Returns: {
          confirmed: boolean;
          donor_id: string;
          is_requester: boolean;
          name: string;
          phone: string;
        }[];
      };
      requests_by_distance: {
        Args: { lat?: number; lng?: number };
        Returns: {
          blood_group: Database['public']['Enums']['blood_group'];
          created_at: string;
          hospital_address: string | null;
          hospital_location: unknown;
          hospital_name: string;
          id: string;
          needed_by: string;
          patient_name: string;
          requester_id: string;
          requisition_path: string;
          status: Database['public']['Enums']['request_status'];
          units: number;
          urgency: Database['public']['Enums']['request_urgency'];
        }[];
        SetofOptions: {
          from: '*';
          to: 'blood_requests';
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      send_push: {
        Args: { body: Json; data?: Json; title: Json; users: string[] };
        Returns: undefined;
      };
      submit_kyc: {
        Args: Record<PropertyKey, never>;
        Returns: Database['public']['Enums']['kyc_status'];
      };
      unregister_push_token: { Args: { token: string }; Returns: undefined };
      venue_point: {
        Args: {
          e: Omit<
            Database['public']['Tables']['events']['Row'],
            Database['public']['Tables']['events']['ComputedFields']
          >;
        };
        Returns: Json;
      };
    };
    Enums: {
      blood_group: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
      credit_reason:
        | 'donation'
        | 'request_donation'
        | 'referral_accept'
        | 'drive_join'
        | 'drive_enrolment'
        | 'drive_referral'
        | 'redemption'
        | 'verification';
      donation_place: 'hospital' | 'blood_drive' | 'blood_bank';
      kyc_status: 'unverified' | 'pending' | 'verified' | 'rejected';
      offer_category: 'insurance' | 'pharmacy' | 'health_check' | 'lab' | 'other';
      report_reason: 'spam' | 'fake' | 'inappropriate' | 'other';
      request_status: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'fulfilled';
      request_urgency: 'critical' | 'urgent' | 'planned';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      blood_group: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
      credit_reason: [
        'donation',
        'request_donation',
        'referral_accept',
        'drive_join',
        'drive_enrolment',
        'drive_referral',
        'redemption',
        'verification',
      ],
      donation_place: ['hospital', 'blood_drive', 'blood_bank'],
      kyc_status: ['unverified', 'pending', 'verified', 'rejected'],
      offer_category: ['insurance', 'pharmacy', 'health_check', 'lab', 'other'],
      report_reason: ['spam', 'fake', 'inappropriate', 'other'],
      request_status: ['pending', 'approved', 'rejected', 'cancelled', 'fulfilled'],
      request_urgency: ['critical', 'urgent', 'planned'],
    },
  },
} as const;
