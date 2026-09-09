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
      challenge_create_requests: {
        Row: {
          challenge_id: string;
          created_at: string;
          idempotency_key: string;
          payload: NonNullable<Json>;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          challenge_id: string;
          created_at?: string;
          idempotency_key: string;
          payload: NonNullable<Json>;
          user_id: string;
        };
        Update: {
          challenge_id?: string;
          created_at?: string;
          idempotency_key?: string;
          payload?: NonNullable<Json>;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "challenge_create_requests_challenge_id_user_id_fkey";
            columns: ["challenge_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "challenges";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      challenge_goals: {
        Row: {
          challenge_id: string;
          created_at: string;
          id: string;
          name: string;
          target_value: number;
          unit: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          challenge_id: string;
          created_at?: string;
          id?: string;
          name: string;
          target_value: number;
          unit: string;
          user_id: string;
        };
        Update: {
          challenge_id?: string;
          created_at?: string;
          id?: string;
          name?: string;
          target_value?: number;
          unit?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "challenge_goals_challenge_id_user_id_fkey";
            columns: ["challenge_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "challenges";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      challenge_milestones: {
        Row: {
          challenge_id: string;
          created_at: string;
          id: string;
          milestone_date: string;
          name: string;
          notes: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          challenge_id: string;
          created_at?: string;
          id?: string;
          milestone_date: string;
          name: string;
          notes?: string;
          user_id: string;
        };
        Update: {
          challenge_id?: string;
          created_at?: string;
          id?: string;
          milestone_date?: string;
          name?: string;
          notes?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "challenge_milestones_challenge_id_user_id_fkey";
            columns: ["challenge_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "challenges";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      challenge_routines: {
        Row: {
          category: string;
          challenge_id: string;
          created_at: string;
          end_date: string;
          estimated_minutes: number;
          frequency: string;
          id: string;
          lineage_id: string;
          name: string;
          notes: string;
          required: boolean;
          revision: number;
          start_date: string;
          user_id: string;
          weekdays: number[];
        };
        ComputedFields: never;
        Insert: {
          category: string;
          challenge_id: string;
          created_at?: string;
          end_date: string;
          estimated_minutes: number;
          frequency: string;
          id?: string;
          lineage_id?: string;
          name: string;
          notes?: string;
          required?: boolean;
          revision?: number;
          start_date: string;
          user_id: string;
          weekdays?: number[];
        };
        Update: {
          category?: string;
          challenge_id?: string;
          created_at?: string;
          end_date?: string;
          estimated_minutes?: number;
          frequency?: string;
          id?: string;
          lineage_id?: string;
          name?: string;
          notes?: string;
          required?: boolean;
          revision?: number;
          start_date?: string;
          user_id?: string;
          weekdays?: number[];
        };
        Relationships: [
          {
            foreignKeyName: "challenge_routines_challenge_id_user_id_fkey";
            columns: ["challenge_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "challenges";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      challenge_status_events: {
        Row: {
          challenge_id: string;
          id: string;
          idempotency_key: string;
          previous_status: string;
          recorded_at: string;
          status: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          challenge_id: string;
          id?: string;
          idempotency_key: string;
          previous_status: string;
          recorded_at?: string;
          status: string;
          user_id: string;
        };
        Update: {
          challenge_id?: string;
          id?: string;
          idempotency_key?: string;
          previous_status?: string;
          recorded_at?: string;
          status?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "challenge_status_events_challenge_id_user_id_fkey";
            columns: ["challenge_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "challenges";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      challenge_task_events: {
        Row: {
          actual_minutes: number | null;
          assigned_date: string;
          id: string;
          idempotency_key: string;
          recorded_at: string;
          status: string;
          task_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          actual_minutes?: number | null;
          assigned_date: string;
          id?: string;
          idempotency_key: string;
          recorded_at?: string;
          status: string;
          task_id: string;
          user_id: string;
        };
        Update: {
          actual_minutes?: number | null;
          assigned_date?: string;
          id?: string;
          idempotency_key?: string;
          recorded_at?: string;
          status?: string;
          task_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "challenge_task_events_task_id_user_id_fkey";
            columns: ["task_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "challenge_tasks";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      challenge_tasks: {
        Row: {
          actual_minutes: number | null;
          assigned_date: string;
          category: string;
          challenge_id: string;
          created_at: string;
          estimated_minutes: number;
          id: string;
          lineage_id: string;
          name: string;
          notes: string;
          occurrence_date: string;
          required: boolean;
          routine_id: string;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          actual_minutes?: number | null;
          assigned_date: string;
          category: string;
          challenge_id: string;
          created_at?: string;
          estimated_minutes: number;
          id?: string;
          lineage_id: string;
          name: string;
          notes?: string;
          occurrence_date: string;
          required: boolean;
          routine_id: string;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          actual_minutes?: number | null;
          assigned_date?: string;
          category?: string;
          challenge_id?: string;
          created_at?: string;
          estimated_minutes?: number;
          id?: string;
          lineage_id?: string;
          name?: string;
          notes?: string;
          occurrence_date?: string;
          required?: boolean;
          routine_id?: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "challenge_tasks_routine_id_user_id_challenge_id_lineage_id_fkey";
            columns: ["routine_id", "user_id", "challenge_id", "lineage_id"];
            isOneToOne: false;
            referencedRelation: "challenge_routines";
            referencedColumns: ["id", "user_id", "challenge_id", "lineage_id"];
          },
        ];
      };
      challenges: {
        Row: {
          category: string;
          created_at: string;
          description: string;
          duration_days: number;
          id: string;
          name: string;
          objective: string;
          start_date: string;
          status: string;
          timezone: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          created_at?: string;
          description?: string;
          duration_days: number;
          id?: string;
          name: string;
          objective: string;
          start_date: string;
          status?: string;
          timezone: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          description?: string;
          duration_days?: number;
          id?: string;
          name?: string;
          objective?: string;
          start_date?: string;
          status?: string;
          timezone?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      create_challenge: {
        Args: { p_idempotency_key: string; p_payload: Json };
        Returns: string;
      };
      generate_challenge_tasks: {
        Args: {
          p_end_date: string;
          p_routine_id: string;
          p_start_date: string;
        };
        Returns: number;
      };
      record_challenge_task: {
        Args: {
          p_actual_minutes: number;
          p_assigned_date: string;
          p_idempotency_key: string;
          p_status: string;
          p_task_id: string;
        };
        Returns: {
          actual_minutes: number | null;
          assigned_date: string;
          id: string;
          idempotency_key: string;
          recorded_at: string;
          status: string;
          task_id: string;
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "challenge_task_events";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      set_challenge_status: {
        Args: {
          p_challenge_id: string;
          p_idempotency_key: string;
          p_status: string;
        };
        Returns: {
          challenge_id: string;
          id: string;
          idempotency_key: string;
          previous_status: string;
          recorded_at: string;
          status: string;
          user_id: string;
        };
        SetofOptions: {
          from: "*";
          to: "challenge_status_events";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
