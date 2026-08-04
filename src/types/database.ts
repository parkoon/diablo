/**
 * ⚠️ 자동 생성 파일 — 손대지 않는다.
 *
 * supabase-js 의 타입 추론은 이 파일의 정확한 형태(특히 Relationships)에 의존한다.
 * 요약하거나 공통 타입으로 묶으면 from()/rpc() 의 인자·반환 타입이 never 로 무너진다.
 *
 * 스키마를 바꾸면 다시 생성한다:
 *   Supabase MCP 의 generate_typescript_types
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      fixed_pairs: {
        Row: {
          created_at: string
          id: string
          member_a: string
          member_b: string
          round_id: string | null
          scope: string
        }
        Insert: {
          created_at?: string
          id?: string
          member_a: string
          member_b: string
          round_id?: string | null
          scope: string
        }
        Update: {
          created_at?: string
          id?: string
          member_a?: string
          member_b?: string
          round_id?: string | null
          scope?: string
        }
        Relationships: [
          {
            foreignKeyName: "fixed_pairs_member_a_fkey"
            columns: ["member_a"]
            isOneToOne: false
            referencedRelation: "member_rankings"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "fixed_pairs_member_a_fkey"
            columns: ["member_a"]
            isOneToOne: false
            referencedRelation: "member_stats"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "fixed_pairs_member_a_fkey"
            columns: ["member_a"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fixed_pairs_member_b_fkey"
            columns: ["member_b"]
            isOneToOne: false
            referencedRelation: "member_rankings"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "fixed_pairs_member_b_fkey"
            columns: ["member_b"]
            isOneToOne: false
            referencedRelation: "member_stats"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "fixed_pairs_member_b_fkey"
            columns: ["member_b"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fixed_pairs_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          a1: string
          a2: string
          b1: string
          b2: string
          court_no: number
          created_at: string
          games_a: number | null
          games_b: number | null
          id: string
          recorded_at: string | null
          recorded_by: string | null
          round_id: string
          status: string
        }
        Insert: {
          a1: string
          a2: string
          b1: string
          b2: string
          court_no: number
          created_at?: string
          games_a?: number | null
          games_b?: number | null
          id?: string
          recorded_at?: string | null
          recorded_by?: string | null
          round_id: string
          status?: string
        }
        Update: {
          a1?: string
          a2?: string
          b1?: string
          b2?: string
          court_no?: number
          created_at?: string
          games_a?: number | null
          games_b?: number | null
          id?: string
          recorded_at?: string | null
          recorded_by?: string | null
          round_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "matches_a1_fkey"
            columns: ["a1"]
            isOneToOne: false
            referencedRelation: "member_rankings"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "matches_a1_fkey"
            columns: ["a1"]
            isOneToOne: false
            referencedRelation: "member_stats"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "matches_a1_fkey"
            columns: ["a1"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_a2_fkey"
            columns: ["a2"]
            isOneToOne: false
            referencedRelation: "member_rankings"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "matches_a2_fkey"
            columns: ["a2"]
            isOneToOne: false
            referencedRelation: "member_stats"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "matches_a2_fkey"
            columns: ["a2"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_b1_fkey"
            columns: ["b1"]
            isOneToOne: false
            referencedRelation: "member_rankings"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "matches_b1_fkey"
            columns: ["b1"]
            isOneToOne: false
            referencedRelation: "member_stats"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "matches_b1_fkey"
            columns: ["b1"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_b2_fkey"
            columns: ["b2"]
            isOneToOne: false
            referencedRelation: "member_rankings"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "matches_b2_fkey"
            columns: ["b2"]
            isOneToOne: false
            referencedRelation: "member_stats"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "matches_b2_fkey"
            columns: ["b2"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "member_rankings"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "matches_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "member_stats"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "matches_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          active: boolean
          auth_id: string | null
          created_at: string
          id: string
          is_guest: boolean
          name: string
          role: string
        }
        Insert: {
          active?: boolean
          auth_id?: string | null
          created_at?: string
          id?: string
          is_guest?: boolean
          name: string
          role?: string
        }
        Update: {
          active?: boolean
          auth_id?: string | null
          created_at?: string
          id?: string
          is_guest?: boolean
          name?: string
          role?: string
        }
        Relationships: []
      }
      round_rosters: {
        Row: {
          member_id: string
          round_id: string
        }
        Insert: {
          member_id: string
          round_id: string
        }
        Update: {
          member_id?: string
          round_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "round_rosters_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "member_rankings"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "round_rosters_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "member_stats"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "round_rosters_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "round_rosters_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      rounds: {
        Row: {
          created_at: string
          id: string
          play_date: string
          seq: number
          status: string
        }
        Insert: {
          created_at?: string
          id?: string
          play_date: string
          seq: number
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          play_date?: string
          seq?: number
          status?: string
        }
        Relationships: []
      }
      titles: {
        Row: {
          association: string | null
          created_at: string
          division: string
          id: string
          member_id: string
          name: string
          result: string
          tier: string
          year: number
        }
        Insert: {
          association?: string | null
          created_at?: string
          division: string
          id?: string
          member_id: string
          name: string
          result: string
          tier: string
          year: number
        }
        Update: {
          association?: string | null
          created_at?: string
          division?: string
          id?: string
          member_id?: string
          name?: string
          result?: string
          tier?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "titles_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "member_rankings"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "titles_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "member_stats"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "titles_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      match_players: {
        Row: {
          court_no: number | null
          games_against: number | null
          games_for: number | null
          match_id: string | null
          member_id: string | null
          round_id: string | null
          status: string | null
          team: string | null
        }
        Relationships: [
          {
            foreignKeyName: "matches_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      member_rankings: {
        Row: {
          club_points: number | null
          game_win_rate: number | null
          losses: number | null
          member_id: string | null
          name: string | null
          title_points: number | null
          total_points: number | null
          wins: number | null
        }
        Relationships: []
      }
      member_stats: {
        Row: {
          game_win_rate: number | null
          games_lost: number | null
          games_won: number | null
          losses: number | null
          member_id: string | null
          sets_played: number | null
          skill: number | null
          wins: number | null
        }
        Relationships: []
      }
      title_points: {
        Row: {
          association: string | null
          division: string | null
          id: string | null
          member_id: string | null
          name: string | null
          points: number | null
          result: string | null
          tier: string | null
          year: number | null
        }
        Insert: {
          association?: string | null
          division?: string | null
          id?: string | null
          member_id?: string | null
          name?: string | null
          points?: never
          result?: string | null
          tier?: string | null
          year?: number | null
        }
        Update: {
          association?: string | null
          division?: string | null
          id?: string | null
          member_id?: string | null
          name?: string | null
          points?: never
          result?: string | null
          tier?: string | null
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "titles_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "member_rankings"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "titles_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "member_stats"
            referencedColumns: ["member_id"]
          },
          {
            foreignKeyName: "titles_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      create_round: {
        Args: {
          p_matches: Json
          p_play_date: string
          p_roster_ids: string[]
          p_seq: number
        }
        Returns: {
          created_at: string
          id: string
          play_date: string
          seq: number
          status: string
        }
        SetofOptions: {
          from: "*"
          to: "rounds"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      current_member_id: { Args: never; Returns: string }
      daily_play_rates: {
        Args: { p_date: string }
        Returns: {
          idle_rounds: number
          member_id: string
          play_rate: number
          played_count: number
          roster_count: number
        }[]
      }
      is_admin: { Args: never; Returns: boolean }
      link_member_account: {
        Args: { p_email: string; p_member_id: string }
        Returns: undefined
      }
      member_account_emails: {
        Args: never
        Returns: {
          email: string
          member_id: string
        }[]
      }
      recent_encounters: {
        Args: { p_sessions?: number }
        Returns: {
          cnt: number
          member_a: string
          member_b: string
        }[]
      }
      unlink_member_account: {
        Args: { p_member_id: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
