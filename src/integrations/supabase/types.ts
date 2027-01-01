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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      alarms: {
        Row: {
          alarm_time: string
          created_at: string
          days_of_week: number[] | null
          deleted_at: string | null
          id: string
          is_active: boolean | null
          is_deleted: boolean
          snooze_minutes: number | null
          sound_enabled: boolean | null
          title: string
          updated_at: string
          user_id: string
          vibration_enabled: boolean | null
        }
        ComputedFields: never
        Insert: {
          alarm_time: string
          created_at?: string
          days_of_week?: number[] | null
          deleted_at?: string | null
          id?: string
          is_active?: boolean | null
          is_deleted?: boolean
          snooze_minutes?: number | null
          sound_enabled?: boolean | null
          title: string
          updated_at?: string
          user_id: string
          vibration_enabled?: boolean | null
        }
        Update: {
          alarm_time?: string
          created_at?: string
          days_of_week?: number[] | null
          deleted_at?: string | null
          id?: string
          is_active?: boolean | null
          is_deleted?: boolean
          snooze_minutes?: number | null
          sound_enabled?: boolean | null
          title?: string
          updated_at?: string
          user_id?: string
          vibration_enabled?: boolean | null
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      blocked_users: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          id?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      blog_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          is_approved: boolean
          is_hidden: boolean
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_approved?: boolean
          is_hidden?: boolean
          post_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_approved?: boolean
          is_hidden?: boolean
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "blog_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "blog_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "blog_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "blog_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_posts: {
        Row: {
          comments_count: number
          content: string
          created_at: string
          id: string
          is_approved: boolean
          is_hidden: boolean
          likes_count: number
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comments_count?: number
          content: string
          created_at?: string
          id?: string
          is_approved?: boolean
          is_hidden?: boolean
          likes_count?: number
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          comments_count?: number
          content?: string
          created_at?: string
          id?: string
          is_approved?: boolean
          is_hidden?: boolean
          likes_count?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      blog_reports: {
        Row: {
          content_id: string
          content_type: string
          created_at: string
          id: string
          reason: string
          reported_user_id: string
          reporter_id: string
        }
        ComputedFields: never
        Insert: {
          content_id: string
          content_type: string
          created_at?: string
          id?: string
          reason?: string
          reported_user_id: string
          reporter_id: string
        }
        Update: {
          content_id?: string
          content_type?: string
          created_at?: string
          id?: string
          reason?: string
          reported_user_id?: string
          reporter_id?: string
        }
        Relationships: []
      }
      calendar_connections: {
        Row: {
          calendar_url: string
          created_at: string
          id: string
          is_active: boolean
          label: string
          last_synced_at: string | null
          password: string | null
          updated_at: string
          user_id: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          calendar_url: string
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string
          last_synced_at?: string | null
          password?: string | null
          updated_at?: string
          user_id: string
          username?: string | null
        }
        Update: {
          calendar_url?: string
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string
          last_synced_at?: string | null
          password?: string | null
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      cassaforte_items: {
        Row: {
          created_at: string
          id: string
          iv: string
          kind: string
          payload: string
          size_bytes: number
          storage_path: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          iv: string
          kind?: string
          payload: string
          size_bytes?: number
          storage_path?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          iv?: string
          kind?: string
          payload?: string
          size_bytes?: number
          storage_path?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          color: string
          created_at: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      cibus_scans: {
        Row: {
          brand: string | null
          created_at: string
          deleted_at: string | null
          ean: string
          id: string
          image_url: string | null
          is_deleted: boolean
          name: string | null
          score: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          created_at?: string
          deleted_at?: string | null
          ean: string
          id?: string
          image_url?: string | null
          is_deleted?: boolean
          name?: string | null
          score?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          brand?: string | null
          created_at?: string
          deleted_at?: string | null
          ean?: string
          id?: string
          image_url?: string | null
          is_deleted?: boolean
          name?: string | null
          score?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          context: string | null
          created_at: string
          email: string
          email_sent: boolean
          id: string
          ip: string | null
          message: string
          name: string
          subject: string
          target: string
        }
        ComputedFields: never
        Insert: {
          context?: string | null
          created_at?: string
          email: string
          email_sent?: boolean
          id?: string
          ip?: string | null
          message: string
          name: string
          subject: string
          target: string
        }
        Update: {
          context?: string | null
          created_at?: string
          email?: string
          email_sent?: boolean
          id?: string
          ip?: string | null
          message?: string
          name?: string
          subject?: string
          target?: string
        }
        Relationships: []
      }
      documenti_gemello: {
        Row: {
          created_at: string
          dati: NonNullable<Json>
          deleted_at: string | null
          id: string
          is_deleted: boolean
          iv: string
          nome_file: string
          storage_path: string
          tipo: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dati?: NonNullable<Json>
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          iv: string
          nome_file: string
          storage_path: string
          tipo: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          dati?: NonNullable<Json>
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          iv?: string
          nome_file?: string
          storage_path?: string
          tipo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      elevenlabs_access: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "elevenlabs_access_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      elevenlabs_usage: {
        Row: {
          characters: number
          created_at: string
          function_name: string
          id: string
          kind: string
          success: boolean
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          characters?: number
          created_at?: string
          function_name: string
          id?: string
          kind?: string
          success?: boolean
          user_id?: string | null
        }
        Update: {
          characters?: number
          created_at?: string
          function_name?: string
          id?: string
          kind?: string
          success?: boolean
          user_id?: string | null
        }
        Relationships: []
      }
      encrypted_exports: {
        Row: {
          created_at: string
          download_count: number | null
          expires_at: string | null
          export_key_hash: string
          id: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          download_count?: number | null
          expires_at?: string | null
          export_key_hash: string
          id?: string
          owner_id: string
        }
        Update: {
          created_at?: string
          download_count?: number | null
          expires_at?: string | null
          export_key_hash?: string
          id?: string
          owner_id?: string
        }
        Relationships: []
      }
      external_memories: {
        Row: {
          api_key_id: string | null
          content_hash: string | null
          created_at: string
          deleted_at: string | null
          id: string
          is_deleted: boolean
          platform: string | null
          privacy_tier: string
          size_bytes: number | null
          source_note_id: string | null
          source_url: string | null
          summary: string | null
          supermemory_id: string
          tags: string[] | null
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          api_key_id?: string | null
          content_hash?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          platform?: string | null
          privacy_tier?: string
          size_bytes?: number | null
          source_note_id?: string | null
          source_url?: string | null
          summary?: string | null
          supermemory_id: string
          tags?: string[] | null
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          api_key_id?: string | null
          content_hash?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          platform?: string | null
          privacy_tier?: string
          size_bytes?: number | null
          source_note_id?: string | null
          source_url?: string | null
          summary?: string | null
          supermemory_id?: string
          tags?: string[] | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "external_memories_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "user_api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      family_tree_members: {
        Row: {
          birth_year: string | null
          created_at: string
          deleted_at: string | null
          email: string | null
          generation: number
          id: string
          is_deceased: boolean
          is_deleted: boolean
          link: string | null
          name: string
          notes: string | null
          phone: string | null
          photo_url: string | null
          position: number
          relation_label: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          birth_year?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          generation?: number
          id?: string
          is_deceased?: boolean
          is_deleted?: boolean
          link?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          photo_url?: string | null
          position?: number
          relation_label?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          birth_year?: string | null
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          generation?: number
          id?: string
          is_deceased?: boolean
          is_deleted?: boolean
          link?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          photo_url?: string | null
          position?: number
          relation_label?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      faq_conversations: {
        Row: {
          answer: string
          created_at: string
          id: string
          question: string
          user_id: string
          was_helpful: boolean | null
        }
        ComputedFields: never
        Insert: {
          answer: string
          created_at?: string
          id?: string
          question: string
          user_id: string
          was_helpful?: boolean | null
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          question?: string
          user_id?: string
          was_helpful?: boolean | null
        }
        Relationships: []
      }
      faq_entries: {
        Row: {
          answer: string
          category: string | null
          created_at: string
          helpful_count: number | null
          id: string
          is_active: boolean | null
          not_helpful_count: number | null
          question: string
          source: string | null
          updated_at: string
          usage_count: number | null
        }
        ComputedFields: never
        Insert: {
          answer: string
          category?: string | null
          created_at?: string
          helpful_count?: number | null
          id?: string
          is_active?: boolean | null
          not_helpful_count?: number | null
          question: string
          source?: string | null
          updated_at?: string
          usage_count?: number | null
        }
        Update: {
          answer?: string
          category?: string | null
          created_at?: string
          helpful_count?: number | null
          id?: string
          is_active?: boolean | null
          not_helpful_count?: number | null
          question?: string
          source?: string | null
          updated_at?: string
          usage_count?: number | null
        }
        Relationships: []
      }
      faq_guest_rate_limits: {
        Row: {
          request_count: number
          updated_at: string
          visitor_hash: string
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          request_count?: number
          updated_at?: string
          visitor_hash: string
          window_started_at?: string
        }
        Update: {
          request_count?: number
          updated_at?: string
          visitor_hash?: string
          window_started_at?: string
        }
        Relationships: []
      }
      favorite_places: {
        Row: {
          city: string
          created_at: string
          id: string
          latitude: number
          longitude: number
          notes: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          city?: string
          created_at?: string
          id?: string
          latitude: number
          longitude: number
          notes?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          city?: string
          created_at?: string
          id?: string
          latitude?: number
          longitude?: number
          notes?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorite_places_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      favorite_team_matches: {
        Row: {
          created_at: string
          id: string
          match_at: string
          notes: string
          opponent: string
          reminder_at: string | null
          result: string
          sport: string
          standings: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          match_at: string
          notes?: string
          opponent?: string
          reminder_at?: string | null
          result?: string
          sport?: string
          standings?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          match_at?: string
          notes?: string
          opponent?: string
          reminder_at?: string | null
          result?: string
          sport?: string
          standings?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorite_team_matches_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      gift_email_log: {
        Row: {
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      globe_alert_feed: {
        Row: {
          coverage: NonNullable<Json>
          events: NonNullable<Json>
          fetched_at: string | null
          id: number
          lease_until: string | null
        }
        ComputedFields: never
        Insert: {
          coverage?: NonNullable<Json>
          events?: NonNullable<Json>
          fetched_at?: string | null
          id: number
          lease_until?: string | null
        }
        Update: {
          coverage?: NonNullable<Json>
          events?: NonNullable<Json>
          fetched_at?: string | null
          id?: number
          lease_until?: string | null
        }
        Relationships: []
      }
      globe_alert_settings: {
        Row: {
          language: string
          last_check_at: string | null
          latitude: number
          level: string
          location_name: string
          longitude: number
          next_check_at: string
          radius_km: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          language?: string
          last_check_at?: string | null
          latitude: number
          level?: string
          location_name?: string
          longitude: number
          next_check_at?: string
          radius_km?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          language?: string
          last_check_at?: string | null
          latitude?: number
          level?: string
          location_name?: string
          longitude?: number
          next_check_at?: string
          radius_km?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "globe_alert_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      gratitude_entries: {
        Row: {
          created_at: string
          entry_date: string
          id: string
          moment_one: string
          moment_three: string
          moment_two: string
          notes: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entry_date?: string
          id?: string
          moment_one?: string
          moment_three?: string
          moment_two?: string
          notes?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          entry_date?: string
          id?: string
          moment_one?: string
          moment_three?: string
          moment_two?: string
          notes?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gratitude_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      grocery_items: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          is_bought: boolean
          is_deleted: boolean
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_bought?: boolean
          is_deleted?: boolean
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_bought?: boolean
          is_deleted?: boolean
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      health_access_tokens: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          otp_code: string
          session_token: string | null
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          otp_code: string
          session_token?: string | null
          used_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          otp_code?: string
          session_token?: string | null
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      health_activities: {
        Row: {
          activity_type: string
          created_at: string
          encrypted_data: string
          id: string
          recorded_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_type: string
          created_at?: string
          encrypted_data: string
          id?: string
          recorded_at: string
          updated_at?: string
          user_id: string
        }
        Update: {
          activity_type?: string
          created_at?: string
          encrypted_data?: string
          id?: string
          recorded_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      health_documents: {
        Row: {
          created_at: string
          deleted_at: string | null
          document_date: string | null
          document_type: string
          encrypted_file_path: string
          file_name: string
          file_type: string
          id: string
          is_deleted: boolean
          notes: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          document_date?: string | null
          document_type: string
          encrypted_file_path: string
          file_name: string
          file_type: string
          id?: string
          is_deleted?: boolean
          notes?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          document_date?: string | null
          document_type?: string
          encrypted_file_path?: string
          file_name?: string
          file_type?: string
          id?: string
          is_deleted?: boolean
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      health_encryption_keys: {
        Row: {
          created_at: string
          id: string
          key_salt: string
          key_verification: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key_salt: string
          key_verification: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          key_salt?: string
          key_verification?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      health_medical_records: {
        Row: {
          created_at: string
          encrypted_data: string
          id: string
          record_date: string | null
          record_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          encrypted_data: string
          id?: string
          record_date?: string | null
          record_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          encrypted_data?: string
          id?: string
          record_date?: string | null
          record_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      health_metrics: {
        Row: {
          created_at: string
          encrypted_data: string
          id: string
          metric_type: string
          recorded_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          encrypted_data: string
          id?: string
          metric_type: string
          recorded_at: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          encrypted_data?: string
          id?: string
          metric_type?: string
          recorded_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      health_prescriptions: {
        Row: {
          created_at: string
          encrypted_data: string
          expiry_date: string | null
          id: string
          prescription_date: string | null
          prescription_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          encrypted_data: string
          expiry_date?: string | null
          id?: string
          prescription_date?: string | null
          prescription_type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          encrypted_data?: string
          expiry_date?: string | null
          id?: string
          prescription_date?: string | null
          prescription_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      health_reminders: {
        Row: {
          created_at: string
          days_of_week: number[] | null
          encrypted_data: string
          end_date: string | null
          id: string
          is_active: boolean | null
          last_triggered_at: string | null
          remind_time: string
          reminder_type: string
          start_date: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days_of_week?: number[] | null
          encrypted_data: string
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          last_triggered_at?: string | null
          remind_time: string
          reminder_type?: string
          start_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          days_of_week?: number[] | null
          encrypted_data?: string
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          last_triggered_at?: string | null
          remind_time?: string
          reminder_type?: string
          start_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      heir_access_tokens: {
        Row: {
          anniversary_year: number
          created_at: string
          expires_at: string
          heir_id: string
          id: string
          otp_code: string
          owner_id: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          anniversary_year: number
          created_at?: string
          expires_at: string
          heir_id: string
          id?: string
          otp_code: string
          owner_id: string
          used_at?: string | null
        }
        Update: {
          anniversary_year?: number
          created_at?: string
          expires_at?: string
          heir_id?: string
          id?: string
          otp_code?: string
          owner_id?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "heir_access_tokens_heir_id_fkey"
            columns: ["heir_id"]
            isOneToOne: false
            referencedRelation: "heirs"
            referencedColumns: ["id"]
          },
        ]
      }
      heirs: {
        Row: {
          access_granted_at: string | null
          created_at: string
          deleted_at: string | null
          heir_email: string
          heir_name: string | null
          heir_user_id: string | null
          id: string
          is_deleted: boolean
          is_hidden: boolean | null
          notes: string | null
          owner_id: string
          relationship: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_granted_at?: string | null
          created_at?: string
          deleted_at?: string | null
          heir_email: string
          heir_name?: string | null
          heir_user_id?: string | null
          id?: string
          is_deleted?: boolean
          is_hidden?: boolean | null
          notes?: string | null
          owner_id: string
          relationship?: string | null
          updated_at?: string
        }
        Update: {
          access_granted_at?: string | null
          created_at?: string
          deleted_at?: string | null
          heir_email?: string
          heir_name?: string | null
          heir_user_id?: string | null
          id?: string
          is_deleted?: boolean
          is_hidden?: boolean | null
          notes?: string | null
          owner_id?: string
          relationship?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      legal_acceptances: {
        Row: {
          accepted_at: string
          document_key: string
          document_label: string | null
          id: string
          user_agent: string | null
          user_id: string
          version: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          document_key: string
          document_label?: string | null
          id?: string
          user_agent?: string | null
          user_id: string
          version?: string
        }
        Update: {
          accepted_at?: string
          document_key?: string
          document_label?: string | null
          id?: string
          user_agent?: string | null
          user_id?: string
          version?: string
        }
        Relationships: []
      }
      lm_conversations: {
        Row: {
          created_at: string
          id: string
          max_tokens: number | null
          model_id: string
          system_prompt: string | null
          temperature: number | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          max_tokens?: number | null
          model_id: string
          system_prompt?: string | null
          temperature?: number | null
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          max_tokens?: number | null
          model_id?: string
          system_prompt?: string | null
          temperature?: number | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      lm_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          duration_ms: number | null
          id: string
          role: string
          tokens_used: number | null
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          duration_ms?: number | null
          id?: string
          role: string
          tokens_used?: number | null
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          duration_ms?: number | null
          id?: string
          role?: string
          tokens_used?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "lm_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "lm_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      lm_settings: {
        Row: {
          created_at: string
          default_model: string | null
          id: string
          lmstudio_url: string | null
          stream_enabled: boolean | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_model?: string | null
          id?: string
          lmstudio_url?: string | null
          stream_enabled?: boolean | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          default_model?: string | null
          id?: string
          lmstudio_url?: string | null
          stream_enabled?: boolean | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      loyalty_cards: {
        Row: {
          card_number: string
          category: string
          created_at: string
          deleted_at: string | null
          expiry: string | null
          format: string
          gradient: string
          id: string
          is_deleted: boolean
          last_used_at: string | null
          name: string
          notes: string
          points: number | null
          text_color: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          card_number: string
          category?: string
          created_at?: string
          deleted_at?: string | null
          expiry?: string | null
          format?: string
          gradient?: string
          id?: string
          is_deleted?: boolean
          last_used_at?: string | null
          name: string
          notes?: string
          points?: number | null
          text_color?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          card_number?: string
          category?: string
          created_at?: string
          deleted_at?: string | null
          expiry?: string | null
          format?: string
          gradient?: string
          id?: string
          is_deleted?: boolean
          last_used_at?: string | null
          name?: string
          notes?: string
          points?: number | null
          text_color?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      memories: {
        Row: {
          created_at: string
          deleted_at: string | null
          description: string | null
          file_path: string
          file_type: string
          id: string
          is_deleted: boolean
          title: string
          updated_at: string
          user_id: string
          year: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          file_path: string
          file_type: string
          id?: string
          is_deleted?: boolean
          title: string
          updated_at?: string
          user_id: string
          year?: number | null
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          file_path?: string
          file_type?: string
          id?: string
          is_deleted?: boolean
          title?: string
          updated_at?: string
          user_id?: string
          year?: number | null
        }
        Relationships: []
      }
      music_preferences: {
        Row: {
          album: string | null
          artist: string | null
          created_at: string
          deleted_at: string | null
          genre: string | null
          id: string
          is_deleted: boolean
          source: string | null
          source_url: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          album?: string | null
          artist?: string | null
          created_at?: string
          deleted_at?: string | null
          genre?: string | null
          id?: string
          is_deleted?: boolean
          source?: string | null
          source_url?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          album?: string | null
          artist?: string | null
          created_at?: string
          deleted_at?: string | null
          genre?: string | null
          id?: string
          is_deleted?: boolean
          source?: string | null
          source_url?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      openvoice_usage: {
        Row: {
          characters: number
          created_at: string
          function_name: string
          id: string
          kind: string
          success: boolean
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          characters?: number
          created_at?: string
          function_name: string
          id?: string
          kind?: string
          success: boolean
          user_id?: string | null
        }
        Update: {
          characters?: number
          created_at?: string
          function_name?: string
          id?: string
          kind?: string
          success?: boolean
          user_id?: string | null
        }
        Relationships: []
      }
      personal_bills: {
        Row: {
          amount_cents: number
          billing_interval: string
          created_at: string
          due_at: string
          id: string
          notes: string
          reminder_at: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number
          billing_interval?: string
          created_at?: string
          due_at: string
          id?: string
          notes?: string
          reminder_at?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_cents?: number
          billing_interval?: string
          created_at?: string
          due_at?: string
          id?: string
          notes?: string
          reminder_at?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "personal_bills_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      personal_books: {
        Row: {
          author: string
          created_at: string
          id: string
          notes: string
          pages_read: number
          pages_total: number
          quotation: string
          rating: number
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author?: string
          created_at?: string
          id?: string
          notes?: string
          pages_read?: number
          pages_total?: number
          quotation?: string
          rating?: number
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          author?: string
          created_at?: string
          id?: string
          notes?: string
          pages_read?: number
          pages_total?: number
          quotation?: string
          rating?: number
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "personal_books_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      personal_checklists: {
        Row: {
          created_at: string
          id: string
          items: NonNullable<Json>
          notes: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          items?: NonNullable<Json>
          notes?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          items?: NonNullable<Json>
          notes?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "personal_checklists_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      personal_countdowns: {
        Row: {
          category: string
          created_at: string
          event_at: string
          id: string
          notes: string
          reminder_at: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          event_at: string
          id?: string
          notes?: string
          reminder_at?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          event_at?: string
          id?: string
          notes?: string
          reminder_at?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "personal_countdowns_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      personal_plants: {
        Row: {
          created_at: string
          exposure: string
          id: string
          last_watered_at: string
          notes: string
          reminder_enabled: boolean
          title: string
          updated_at: string
          user_id: string
          watering_days: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exposure?: string
          id?: string
          last_watered_at?: string
          notes?: string
          reminder_enabled?: boolean
          title: string
          updated_at?: string
          user_id: string
          watering_days?: number
        }
        Update: {
          created_at?: string
          exposure?: string
          id?: string
          last_watered_at?: string
          notes?: string
          reminder_enabled?: boolean
          title?: string
          updated_at?: string
          user_id?: string
          watering_days?: number
        }
        Relationships: [
          {
            foreignKeyName: "personal_plants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      personal_restaurants: {
        Row: {
          address: string
          city: string
          created_at: string
          cuisine: string
          favorite_dishes: string
          id: string
          notes: string
          rating: number
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          city?: string
          created_at?: string
          cuisine?: string
          favorite_dishes?: string
          id?: string
          notes?: string
          rating?: number
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string
          city?: string
          created_at?: string
          cuisine?: string
          favorite_dishes?: string
          id?: string
          notes?: string
          rating?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "personal_restaurants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          birth_date: string | null
          created_at: string
          death_date: string | null
          display_name: string | null
          email: string | null
          first_name: string | null
          id: string
          language: string | null
          last_name: string | null
          phone: string | null
          relationship: string | null
          release_active: boolean | null
          release_mode: string | null
          theme: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          birth_date?: string | null
          created_at?: string
          death_date?: string | null
          display_name?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          language?: string | null
          last_name?: string | null
          phone?: string | null
          relationship?: string | null
          release_active?: boolean | null
          release_mode?: string | null
          theme?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          birth_date?: string | null
          created_at?: string
          death_date?: string | null
          display_name?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          language?: string | null
          last_name?: string | null
          phone?: string | null
          relationship?: string | null
          release_active?: boolean | null
          release_mode?: string | null
          theme?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          subscription_json: Json | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          subscription_json?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          subscription_json?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      qwen3_messages: {
        Row: {
          content: string
          created_at: string | null
          duration_ms: number | null
          id: string
          model: string | null
          role: string
          session_id: string
          thinking: string | null
          tokens_eval: number | null
          tokens_prompt: number | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string | null
          duration_ms?: number | null
          id?: string
          model?: string | null
          role: string
          session_id: string
          thinking?: string | null
          tokens_eval?: number | null
          tokens_prompt?: number | null
        }
        Update: {
          content?: string
          created_at?: string | null
          duration_ms?: number | null
          id?: string
          model?: string | null
          role?: string
          session_id?: string
          thinking?: string | null
          tokens_eval?: number | null
          tokens_prompt?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "qwen3_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "qwen3_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      qwen3_models: {
        Row: {
          context_len: number | null
          created_at: string | null
          display_name: string
          id: string
          is_default: boolean | null
          name: string
          size_gb: number | null
        }
        ComputedFields: never
        Insert: {
          context_len?: number | null
          created_at?: string | null
          display_name: string
          id?: string
          is_default?: boolean | null
          name: string
          size_gb?: number | null
        }
        Update: {
          context_len?: number | null
          created_at?: string | null
          display_name?: string
          id?: string
          is_default?: boolean | null
          name?: string
          size_gb?: number | null
        }
        Relationships: []
      }
      qwen3_sessions: {
        Row: {
          archived: boolean | null
          created_at: string | null
          id: string
          model: string
          pinned: boolean | null
          temperature: number | null
          thinking_mode: boolean | null
          title: string
          total_tokens: number | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean | null
          created_at?: string | null
          id?: string
          model?: string
          pinned?: boolean | null
          temperature?: number | null
          thinking_mode?: boolean | null
          title?: string
          total_tokens?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          archived?: boolean | null
          created_at?: string | null
          id?: string
          model?: string
          pinned?: boolean | null
          temperature?: number | null
          thinking_mode?: boolean | null
          title?: string
          total_tokens?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      qwen3_settings: {
        Row: {
          created_at: string | null
          default_model: string
          id: string
          max_tokens: number | null
          ollama_url: string
          system_prompt: string | null
          temperature: number | null
          thinking_enabled: boolean | null
          top_k: number | null
          top_p: number | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          default_model?: string
          id?: string
          max_tokens?: number | null
          ollama_url?: string
          system_prompt?: string | null
          temperature?: number | null
          thinking_enabled?: boolean | null
          top_k?: number | null
          top_p?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          default_model?: string
          id?: string
          max_tokens?: number | null
          ollama_url?: string
          system_prompt?: string | null
          temperature?: number | null
          thinking_enabled?: boolean | null
          top_k?: number | null
          top_p?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      reminders: {
        Row: {
          created_at: string
          deleted_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          is_deleted: boolean
          last_triggered_at: string | null
          recurrence_days: number[] | null
          recurrence_type: string | null
          remind_at: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_deleted?: boolean
          last_triggered_at?: string | null
          recurrence_days?: number[] | null
          recurrence_type?: string | null
          remind_at: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_deleted?: boolean
          last_triggered_at?: string | null
          recurrence_days?: number[] | null
          recurrence_type?: string | null
          remind_at?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      routines: {
        Row: {
          created_at: string
          days_of_week: number[] | null
          deleted_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          is_deleted: boolean
          routine_type: string | null
          steps: Json | null
          title: string
          trigger_time: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days_of_week?: number[] | null
          deleted_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_deleted?: boolean
          routine_type?: string | null
          steps?: Json | null
          title: string
          trigger_time?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          days_of_week?: number[] | null
          deleted_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          is_deleted?: boolean
          routine_type?: string | null
          steps?: Json | null
          title?: string
          trigger_time?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_chats: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          is_deleted: boolean
          message_count: number
          messages: NonNullable<Json>
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          message_count?: number
          messages?: NonNullable<Json>
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          message_count?: number
          messages?: NonNullable<Json>
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_diets: {
        Row: {
          created_at: string | null
          id: string
          plan: NonNullable<Json>
          profile: NonNullable<Json>
          profile_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          plan: NonNullable<Json>
          profile: NonNullable<Json>
          profile_name: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          plan?: NonNullable<Json>
          profile?: NonNullable<Json>
          profile_name?: string
          user_id?: string
        }
        Relationships: []
      }
      social_content: {
        Row: {
          content_text: string | null
          content_type: string
          content_url: string | null
          created_at: string
          deleted_at: string | null
          id: string
          is_deleted: boolean
          is_visible: boolean | null
          media_urls: string[] | null
          original_date: string | null
          scraped_at: string
          social_link_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content_text?: string | null
          content_type: string
          content_url?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          is_visible?: boolean | null
          media_urls?: string[] | null
          original_date?: string | null
          scraped_at?: string
          social_link_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content_text?: string | null
          content_type?: string
          content_url?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          is_visible?: boolean | null
          media_urls?: string[] | null
          original_date?: string | null
          scraped_at?: string
          social_link_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_content_social_link_id_fkey"
            columns: ["social_link_id"]
            isOneToOne: false
            referencedRelation: "social_links"
            referencedColumns: ["id"]
          },
        ]
      }
      social_links: {
        Row: {
          created_at: string
          id: string
          is_active: boolean | null
          last_scan_at: string | null
          platform: string
          scan_frequency_days: number | null
          updated_at: string
          url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean | null
          last_scan_at?: string | null
          platform: string
          scan_frequency_days?: number | null
          updated_at?: string
          url: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean | null
          last_scan_at?: string | null
          platform?: string
          scan_frequency_days?: number | null
          updated_at?: string
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      sport_activities: {
        Row: {
          activity_date: string | null
          activity_type: string
          calories: number | null
          created_at: string
          deleted_at: string | null
          description: string | null
          distance_km: number | null
          duration_minutes: number | null
          id: string
          is_deleted: boolean
          notes: string | null
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_date?: string | null
          activity_type: string
          calories?: number | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          distance_km?: number | null
          duration_minutes?: number | null
          id?: string
          is_deleted?: boolean
          notes?: string | null
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          activity_date?: string | null
          activity_type?: string
          calories?: number | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          distance_km?: number | null
          duration_minutes?: number | null
          id?: string
          is_deleted?: boolean
          notes?: string | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      stories: {
        Row: {
          content: string
          created_at: string
          deleted_at: string | null
          id: string
          is_deleted: boolean
          story_date: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          story_date?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_deleted?: boolean
          story_date?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      stt_transcripts: {
        Row: {
          content: string
          created_at: string
          duration_seconds: number | null
          id: string
          language: string | null
          user_id: string
          word_count: number | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          duration_seconds?: number | null
          id?: string
          language?: string | null
          user_id: string
          word_count?: number | null
        }
        Update: {
          content?: string
          created_at?: string
          duration_seconds?: number | null
          id?: string
          language?: string | null
          user_id?: string
          word_count?: number | null
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          admin_action_at: string | null
          admin_action_by: string | null
          created_at: string
          expires_at: string
          id: string
          is_active: boolean
          paid_at: string | null
          plan: string
          price_yearly: number
          source: string
          starts_at: string
          storage_limit_gb: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_action_at?: string | null
          admin_action_by?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          is_active?: boolean
          paid_at?: string | null
          plan?: string
          price_yearly?: number
          source?: string
          starts_at?: string
          storage_limit_gb?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_action_at?: string | null
          admin_action_by?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          is_active?: boolean
          paid_at?: string | null
          plan?: string
          price_yearly?: number
          source?: string
          starts_at?: string
          storage_limit_gb?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tabata_history: {
        Row: {
          completed_at: string
          id: string
          preset_name: string | null
          rest_seconds: number
          rounds: number
          sets: number
          total_duration_seconds: number
          user_id: string
          work_seconds: number
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          id?: string
          preset_name?: string | null
          rest_seconds: number
          rounds: number
          sets: number
          total_duration_seconds: number
          user_id: string
          work_seconds: number
        }
        Update: {
          completed_at?: string
          id?: string
          preset_name?: string | null
          rest_seconds?: number
          rounds?: number
          sets?: number
          total_duration_seconds?: number
          user_id?: string
          work_seconds?: number
        }
        Relationships: []
      }
      tabata_presets: {
        Row: {
          cooldown_seconds: number
          created_at: string
          exercises: Json | null
          id: string
          name: string
          rest_seconds: number
          rounds: number
          sets: number
          updated_at: string
          user_id: string
          warmup_seconds: number
          work_seconds: number
        }
        ComputedFields: never
        Insert: {
          cooldown_seconds?: number
          created_at?: string
          exercises?: Json | null
          id?: string
          name: string
          rest_seconds?: number
          rounds?: number
          sets?: number
          updated_at?: string
          user_id: string
          warmup_seconds?: number
          work_seconds?: number
        }
        Update: {
          cooldown_seconds?: number
          created_at?: string
          exercises?: Json | null
          id?: string
          name?: string
          rest_seconds?: number
          rounds?: number
          sets?: number
          updated_at?: string
          user_id?: string
          warmup_seconds?: number
          work_seconds?: number
        }
        Relationships: []
      }
      telfy_calls: {
        Row: {
          answered_at: string | null
          attempt: number
          completed_at: string | null
          created_at: string
          due_at: string
          event_due_at: string | null
          id: string
          joke_id: number | null
          kind: string
          lead_minutes: number
          message: string | null
          occurrence_key: string
          push_attempts: number
          push_error: string | null
          push_id: string | null
          push_sent_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answered_at?: string | null
          attempt?: number
          completed_at?: string | null
          created_at?: string
          due_at: string
          event_due_at?: string | null
          id?: string
          joke_id?: number | null
          kind: string
          lead_minutes?: number
          message?: string | null
          occurrence_key: string
          push_attempts?: number
          push_error?: string | null
          push_id?: string | null
          push_sent_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          answered_at?: string | null
          attempt?: number
          completed_at?: string | null
          created_at?: string
          due_at?: string
          event_due_at?: string | null
          id?: string
          joke_id?: number | null
          kind?: string
          lead_minutes?: number
          message?: string | null
          occurrence_key?: string
          push_attempts?: number
          push_error?: string | null
          push_id?: string | null
          push_sent_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "telfy_calls_joke_id_fkey"
            columns: ["joke_id"]
            isOneToOne: false
            referencedRelation: "telfy_jokes"
            referencedColumns: ["id"]
          },
        ]
      }
      telfy_catalog_config: {
        Row: {
          enabled: boolean
          id: number
          lease_id: string | null
          lease_until: string | null
          pause_reason: string | null
          paused: boolean
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          id?: number
          lease_id?: string | null
          lease_until?: string | null
          pause_reason?: string | null
          paused?: boolean
          token?: string
          updated_at?: string
        }
        Update: {
          enabled?: boolean
          id?: number
          lease_id?: string | null
          lease_until?: string | null
          pause_reason?: string | null
          paused?: boolean
          token?: string
          updated_at?: string
        }
        Relationships: []
      }
      telfy_catalog_runs: {
        Row: {
          added: number
          completed_at: string | null
          error: string | null
          period: string
          rejected: number
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          added?: number
          completed_at?: string | null
          error?: string | null
          period: string
          rejected?: number
          started_at?: string
          status: string
        }
        Update: {
          added?: number
          completed_at?: string | null
          error?: string | null
          period?: string
          rejected?: number
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      telfy_catalog_sources: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          id: string
          name: string
          permission_note: string | null
          status: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          id: string
          name: string
          permission_note?: string | null
          status?: string
          url?: string | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          id?: string
          name?: string
          permission_note?: string | null
          status?: string
          url?: string | null
        }
        Relationships: []
      }
      telfy_dispatch_config: {
        Row: {
          dispatch_url: string | null
          id: number
          token: string
        }
        ComputedFields: never
        Insert: {
          dispatch_url?: string | null
          id?: number
          token?: string
        }
        Update: {
          dispatch_url?: string | null
          id?: number
          token?: string
        }
        Relationships: []
      }
      telfy_function_events: {
        Row: {
          active: boolean
          connection_id: string | null
          due_at: string
          id: string
          message: string
          source: string
          source_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          connection_id?: string | null
          due_at: string
          id?: string
          message: string
          source: string
          source_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          connection_id?: string | null
          due_at?: string
          id?: string
          message?: string
          source?: string
          source_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "telfy_function_events_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "calendar_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "telfy_function_events_user_profile_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      telfy_jokes: {
        Row: {
          active: boolean
          catalog_period: string | null
          created_at: string
          id: number
          kind: string
          language: string
          origin: string
          permission_note: string | null
          source: string
          source_hash: string
          source_url: string | null
          text: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          catalog_period?: string | null
          created_at?: string
          id?: never
          kind?: string
          language?: string
          origin?: string
          permission_note?: string | null
          source?: string
          source_hash: string
          source_url?: string | null
          text: string
        }
        Update: {
          active?: boolean
          catalog_period?: string | null
          created_at?: string
          id?: never
          kind?: string
          language?: string
          origin?: string
          permission_note?: string | null
          source?: string
          source_hash?: string
          source_url?: string | null
          text?: string
        }
        Relationships: []
      }
      telfy_push_devices: {
        Row: {
          platform: string
          subscription_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          platform: string
          subscription_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          platform?: string
          subscription_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      telfy_push_queue: {
        Row: {
          attempt: number
          attempts: number
          call_id: string
          id: string
          message_id: string | null
          phase: string
          scheduled_for: string
          state: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempt: number
          attempts?: number
          call_id: string
          id?: string
          message_id?: string | null
          phase: string
          scheduled_for: string
          state?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attempt?: number
          attempts?: number
          call_id?: string
          id?: string
          message_id?: string | null
          phase?: string
          scheduled_for?: string
          state?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "telfy_push_queue_call_id_fkey"
            columns: ["call_id"]
            isOneToOne: false
            referencedRelation: "telfy_calls"
            referencedColumns: ["id"]
          },
        ]
      }
      telfy_settings: {
        Row: {
          alert_preferences: NonNullable<Json>
          days: number[]
          enabled: boolean
          hour: number
          minute: number
          reminders_enabled: boolean
          sound_enabled: boolean
          timezone: string
          updated_at: string
          user_id: string
          vibration_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          alert_preferences?: NonNullable<Json>
          days?: number[]
          enabled?: boolean
          hour?: number
          minute?: number
          reminders_enabled?: boolean
          sound_enabled?: boolean
          timezone?: string
          updated_at?: string
          user_id: string
          vibration_enabled?: boolean
        }
        Update: {
          alert_preferences?: NonNullable<Json>
          days?: number[]
          enabled?: boolean
          hour?: number
          minute?: number
          reminders_enabled?: boolean
          sound_enabled?: boolean
          timezone?: string
          updated_at?: string
          user_id?: string
          vibration_enabled?: boolean
        }
        Relationships: []
      }
      telfy_usage: {
        Row: {
          joke_id: number
          used_at: string
          used_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          joke_id: number
          used_at?: string
          used_date: string
          user_id: string
        }
        Update: {
          joke_id?: number
          used_at?: string
          used_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "telfy_usage_joke_id_fkey"
            columns: ["joke_id"]
            isOneToOne: false
            referencedRelation: "telfy_jokes"
            referencedColumns: ["id"]
          },
        ]
      }
      tips: {
        Row: {
          category: string
          created_at: string
          deleted_at: string | null
          description: string | null
          id: string
          is_deleted: boolean
          title: string
          updated_at: string
          url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          id?: string
          is_deleted?: boolean
          title: string
          updated_at?: string
          url: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          id?: string
          is_deleted?: boolean
          title?: string
          updated_at?: string
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      todo_tags: {
        Row: {
          category_id: string
          todo_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          todo_id: string
        }
        Update: {
          category_id?: string
          todo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "todo_tags_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "todo_tags_todo_id_fkey"
            columns: ["todo_id"]
            isOneToOne: false
            referencedRelation: "todos"
            referencedColumns: ["id"]
          },
        ]
      }
      todos: {
        Row: {
          created_at: string
          deleted_at: string | null
          done: boolean
          id: string
          is_deleted: boolean
          remind_at: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          done?: boolean
          id?: string
          is_deleted?: boolean
          remind_at?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          done?: boolean
          id?: string
          is_deleted?: boolean
          remind_at?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tts_usage: {
        Row: {
          chars: number
          created_at: string
          id: string
          provider: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chars: number
          created_at?: string
          id?: string
          provider: string
          user_id: string
        }
        Update: {
          chars?: number
          created_at?: string
          id?: string
          provider?: string
          user_id?: string
        }
        Relationships: []
      }
      twin_conversations: {
        Row: {
          created_at: string
          id: string
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      twin_learning_checkpoints: {
        Row: {
          created_at: string
          data_category: string
          id: string
          items_count: number
          last_learned_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data_category: string
          id?: string
          items_count?: number
          last_learned_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          data_category?: string
          id?: string
          items_count?: number
          last_learned_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      twin_messages: {
        Row: {
          audio_url: string | null
          content: string
          conversation_id: string
          created_at: string
          id: string
          model: string | null
          role: string
          tokens_used: number | null
        }
        ComputedFields: never
        Insert: {
          audio_url?: string | null
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          model?: string | null
          role: string
          tokens_used?: number | null
        }
        Update: {
          audio_url?: string | null
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          model?: string | null
          role?: string
          tokens_used?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "twin_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "twin_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      twin_notes: {
        Row: {
          content: string
          created_at: string
          deleted_at: string | null
          file_name: string
          id: string
          tags: string[]
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          deleted_at?: string | null
          file_name: string
          id?: string
          tags?: string[]
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          deleted_at?: string | null
          file_name?: string
          id?: string
          tags?: string[]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_api_keys: {
        Row: {
          created_at: string
          id: string
          key_ciphertext: string
          provider: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key_ciphertext: string
          provider: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          key_ciphertext?: string
          provider?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          created_at: string
          id: string
          key: string
          updated_at: string
          user_id: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key: string
          updated_at?: string
          user_id: string
          value?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          updated_at?: string
          user_id?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vapid_keys: {
        Row: {
          created_at: string
          id: string
          private_key: string
          public_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          private_key: string
          public_key: string
        }
        Update: {
          created_at?: string
          id?: string
          private_key?: string
          public_key?: string
        }
        Relationships: []
      }
      videos: {
        Row: {
          created_at: string
          deleted_at: string | null
          description: string | null
          duration_seconds: number | null
          file_path: string
          id: string
          is_deleted: boolean
          thumbnail_path: string | null
          title: string
          updated_at: string
          user_id: string
          video_date: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          duration_seconds?: number | null
          file_path: string
          id?: string
          is_deleted?: boolean
          thumbnail_path?: string | null
          title: string
          updated_at?: string
          user_id: string
          video_date?: string | null
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          duration_seconds?: number | null
          file_path?: string
          id?: string
          is_deleted?: boolean
          thumbnail_path?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          video_date?: string | null
        }
        Relationships: []
      }
      voice_profiles: {
        Row: {
          created_at: string | null
          id: string
          is_default: boolean | null
          lang: string | null
          name: string
          pitch: number | null
          rate: number | null
          updated_at: string | null
          user_id: string
          voice_uri: string
          volume: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          lang?: string | null
          name: string
          pitch?: number | null
          rate?: number | null
          updated_at?: string | null
          user_id: string
          voice_uri: string
          volume?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_default?: boolean | null
          lang?: string | null
          name?: string
          pitch?: number | null
          rate?: number | null
          updated_at?: string | null
          user_id?: string
          voice_uri?: string
          volume?: number | null
        }
        Relationships: []
      }
      voice_samples: {
        Row: {
          created_at: string
          deleted_at: string | null
          duration_seconds: number | null
          elevenlabs_voice_id: string | null
          file_name: string
          file_path: string
          file_type: string
          fish_voice_id: string | null
          id: string
          is_deleted: boolean
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          duration_seconds?: number | null
          elevenlabs_voice_id?: string | null
          file_name: string
          file_path: string
          file_type: string
          fish_voice_id?: string | null
          id?: string
          is_deleted?: boolean
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          duration_seconds?: number | null
          elevenlabs_voice_id?: string | null
          file_name?: string
          file_path?: string
          file_type?: string
          fish_voice_id?: string | null
          id?: string
          is_deleted?: boolean
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      watchlist_items: {
        Row: {
          created_at: string
          episode: number
          id: string
          kind: string
          notes: string
          rating: number
          release_at: string | null
          reminder_at: string | null
          season: number
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          episode?: number
          id?: string
          kind?: string
          notes?: string
          rating?: number
          release_at?: string | null
          reminder_at?: string | null
          season?: number
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          episode?: number
          id?: string
          kind?: string
          notes?: string
          rating?: number
          release_at?: string | null
          reminder_at?: string | null
          season?: number
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "watchlist_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      webauthn_challenges: {
        Row: {
          challenge: string
          created_at: string
          email: string | null
          expires_at: string
          id: string
          type: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          challenge: string
          created_at?: string
          email?: string | null
          expires_at: string
          id?: string
          type: string
          user_id?: string | null
        }
        Update: {
          challenge?: string
          created_at?: string
          email?: string | null
          expires_at?: string
          id?: string
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      webauthn_credentials: {
        Row: {
          counter: number
          created_at: string
          credential_id: string
          device_name: string | null
          id: string
          public_key: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          counter?: number
          created_at?: string
          credential_id: string
          device_name?: string | null
          id?: string
          public_key: string
          updated_at?: string
          user_id: string
        }
        Update: {
          counter?: number
          created_at?: string
          credential_id?: string
          device_name?: string | null
          id?: string
          public_key?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      weekly_meals: {
        Row: {
          created_at: string
          id: string
          ingredients: string[]
          meal_slot: string
          notes: string
          title: string
          updated_at: string
          user_id: string
          week_start: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ingredients?: string[]
          meal_slot?: string
          notes?: string
          title: string
          updated_at?: string
          user_id: string
          week_start: string
          weekday: number
        }
        Update: {
          created_at?: string
          id?: string
          ingredients?: string[]
          meal_slot?: string
          notes?: string
          title?: string
          updated_at?: string
          user_id?: string
          week_start?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "weekly_meals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      work_experiences: {
        Row: {
          company: string
          created_at: string
          deleted_at: string | null
          description: string | null
          end_date: string | null
          id: string
          is_current: boolean | null
          is_deleted: boolean
          notes: string | null
          role: string | null
          sector: string | null
          skills: string[] | null
          start_date: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company: string
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          is_current?: boolean | null
          is_deleted?: boolean
          notes?: string | null
          role?: string | null
          sector?: string | null
          skills?: string[] | null
          start_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          company?: string
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          is_current?: boolean | null
          is_deleted?: boolean
          notes?: string | null
          role?: string | null
          sector?: string | null
          skills?: string[] | null
          start_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_get_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          display_name: string
          email: string
          first_name: string
          last_name: string
          phone: string
          user_id: string
        }[]
      }
      admin_get_settings: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_get_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_get_subscription_details: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_get_subscriptions: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          email: string
          expires_at: string
          first_name: string
          is_active: boolean
          last_name: string
          plan: string
          price_yearly: number
          starts_at: string
          storage_limit_gb: number
          subscription_id: string
          user_id: string
        }[]
      }
      admin_modal_usage: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_set_subscription: {
        Args: {
          _plan: string
          _price_yearly: number
          _storage_limit_gb: number
          _user_id: string
        }
        Returns: undefined
      }
      admin_update_setting: {
        Args: { _key: string; _value: Json }
        Returns: undefined
      }
      admin_update_subscription_dates: {
        Args: {
          _expires_at: string
          _starts_at: string
          _subscription_id: string
        }
        Returns: undefined
      }
      claim_heir_slots: { Args: Record<PropertyKey, never>; Returns: number }
      consume_faq_guest_quota: {
        Args: {
          p_limit: number
          p_visitor_hash: string
          p_window_seconds: number
        }
        Returns: boolean
      }
      current_verified_email: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      globe_claim_feed: { Args: Record<PropertyKey, never>; Returns: boolean }
      globe_enqueue_call: {
        Args: {
          _event_key: string
          _level: string
          _message: string
          _user: string
        }
        Returns: {
          answered_at: string | null
          attempt: number
          completed_at: string | null
          created_at: string
          due_at: string
          event_due_at: string | null
          id: string
          joke_id: number | null
          kind: string
          lead_minutes: number
          message: string | null
          occurrence_key: string
          push_attempts: number
          push_error: string | null
          push_id: string | null
          push_sent_at: string | null
          status: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "telfy_calls"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      has_active_subscription: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      hash_otp_code: { Args: { otp: string }; Returns: string }
      increment_faq_counter: {
        Args: { _counter: string; _entry_id: string }
        Returns: undefined
      }
      is_granted_heir: { Args: { _owner_id: string }; Returns: boolean }
      personal_bill_totals: { Args: Record<PropertyKey, never>; Returns: Json }
      reserve_tts_usage: {
        Args: {
          _chars: number
          _monthly_cap: number
          _provider: string
          _user_daily_cap: number
          _user_id: string
        }
        Returns: string
      }
      telfy_alert_offsets: {
        Args: { _category: string; _prefs: Json }
        Returns: number[]
      }
      telfy_catalog_claim: {
        Args: { _period: string; _resume?: boolean }
        Returns: string
      }
      telfy_catalog_fail: {
        Args: {
          _lease: string
          _pause: boolean
          _period: string
          _reason: string
        }
        Returns: undefined
      }
      telfy_catalog_finish: {
        Args: {
          _items: Json
          _lease: string
          _period: string
          _rejected?: number
        }
        Returns: number
      }
      telfy_daily_joke: {
        Args: { _date: string; _language?: string; _user_id: string }
        Returns: {
          active: boolean
          catalog_period: string | null
          created_at: string
          id: number
          kind: string
          language: string
          origin: string
          permission_note: string | null
          source: string
          source_hash: string
          source_url: string | null
          text: string
        }
        SetofOptions: {
          from: "*"
          to: "telfy_jokes"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      telfy_device_enqueue_at: {
        Args: { _clock: string; _user: string }
        Returns: undefined
      }
      telfy_device_enqueue_functions_at: {
        Args: { _clock: string; _user: string }
        Returns: undefined
      }
      telfy_device_schedule: {
        Args: { _user: string }
        Returns: {
          answered_at: string | null
          attempt: number
          completed_at: string | null
          created_at: string
          due_at: string
          event_due_at: string | null
          id: string
          joke_id: number | null
          kind: string
          lead_minutes: number
          message: string | null
          occurrence_key: string
          push_attempts: number
          push_error: string | null
          push_id: string | null
          push_sent_at: string | null
          status: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "telfy_calls"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      telfy_enqueue_at: { Args: { _clock: string }; Returns: undefined }
      telfy_enqueue_due: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      telfy_enqueue_functions_at: {
        Args: { _clock: string }
        Returns: undefined
      }
      telfy_expire_calls: {
        Args: { _clock: string; _user?: string }
        Returns: undefined
      }
      telfy_insert_alerts: {
        Args: {
          _clock: string
          _instant: string
          _key: string
          _kind: string
          _message: string
          _offsets: number[]
          _timezone: string
          _user: string
        }
        Returns: undefined
      }
      telfy_reconcile_calendar: {
        Args: { _connection_id: string; _events: Json; _user_id: string }
        Returns: undefined
      }
      telfy_transition: {
        Args: {
          _action: string
          _id: string
          _minutes?: number
          _user_id: string
        }
        Returns: {
          answered_at: string | null
          attempt: number
          completed_at: string | null
          created_at: string
          due_at: string
          event_due_at: string | null
          id: string
          joke_id: number | null
          kind: string
          lead_minutes: number
          message: string | null
          occurrence_key: string
          push_attempts: number
          push_error: string | null
          push_id: string | null
          push_sent_at: string | null
          status: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "telfy_calls"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      telfy_valid_alert_preferences: {
        Args: { _prefs: Json }
        Returns: boolean
      }
      telfy_word_count: { Args: { _text: string }; Returns: number }
      valid_personal_checklist: { Args: { _items: Json }; Returns: boolean }
      verify_health_otp: {
        Args: { _otp_hash: string }
        Returns: {
          expires_at: string
          token_id: string
        }[]
      }
      verify_heir_otp: {
        Args: { _heir_email: string; _otp_hash: string }
        Returns: {
          anniversary_year: number
          expires_at: string
          heir_id: string
          owner_id: string
          token_id: string
        }[]
      }
      weekly_menu_to_grocery: { Args: { _week: string }; Returns: number }
    }
    Enums: {
      app_role: "admin" | "manager"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "manager"],
    },
  },
} as const
