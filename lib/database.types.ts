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
      donations: {
        Row: {
          created_at: string;
          donated_on: string;
          donor_id: string;
          id: string;
          place_name: string;
          place_type: Database['public']['Enums']['donation_place'];
          request_id: string | null;
        };
        ComputedFields: never;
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
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          event_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          event_id?: string;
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
          phone: string | null;
          updated_at: string;
          weight_kg: number | null;
          eligibility_issues: string[] | null;
          next_eligible_on: string | null;
        };
        ComputedFields: 'eligibility_issues' | 'next_eligible_on';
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
          phone?: string | null;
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
          phone?: string | null;
          updated_at?: string;
          weight_kg?: number | null;
        };
        Relationships: [];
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
      request_donors: {
        Row: {
          created_at: string;
          donor_id: string;
          referred_by: string | null;
          request_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          donor_id: string;
          referred_by?: string | null;
          request_id: string;
        };
        Update: {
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
      accepted: {
        Args: {
          r: Omit<
            Database['public']['Tables']['blood_requests']['Row'],
            Database['public']['Tables']['blood_requests']['ComputedFields']
          >;
        };
        Returns: boolean;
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
      compatible: {
        Args: {
          r: Omit<
            Database['public']['Tables']['blood_requests']['Row'],
            Database['public']['Tables']['blood_requests']['ComputedFields']
          >;
        };
        Returns: boolean;
      };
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
      release_request: { Args: { request: string }; Returns: undefined };
      request_contacts: {
        Args: { request: string };
        Returns: {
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
      submit_kyc: {
        Args: Record<PropertyKey, never>;
        Returns: Database['public']['Enums']['kyc_status'];
      };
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
      donation_place: 'hospital' | 'blood_drive' | 'blood_bank';
      kyc_status: 'unverified' | 'pending' | 'verified' | 'rejected';
      report_reason: 'spam' | 'fake' | 'inappropriate' | 'other';
      request_status: 'pending' | 'approved' | 'rejected' | 'cancelled';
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
      donation_place: ['hospital', 'blood_drive', 'blood_bank'],
      kyc_status: ['unverified', 'pending', 'verified', 'rejected'],
      report_reason: ['spam', 'fake', 'inappropriate', 'other'],
      request_status: ['pending', 'approved', 'rejected', 'cancelled'],
      request_urgency: ['critical', 'urgent', 'planned'],
    },
  },
} as const;
