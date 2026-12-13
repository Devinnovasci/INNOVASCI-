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
      approval_matrix: {
        Row: {
          content_type: Database["public"]["Enums"]["content_type"];
          required_scope: string;
        };
        ComputedFields: never;
        Insert: {
          content_type: Database["public"]["Enums"]["content_type"];
          required_scope: string;
        };
        Update: {
          content_type?: Database["public"]["Enums"]["content_type"];
          required_scope?: string;
        };
        Relationships: [];
      };
      approval_scopes: {
        Row: {
          granted_at: string;
          granted_by: string | null;
          scope: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          granted_at?: string;
          granted_by?: string | null;
          scope: string;
          user_id: string;
        };
        Update: {
          granted_at?: string;
          granted_by?: string | null;
          scope?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "approval_scopes_granted_by_fkey";
            columns: ["granted_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "approval_scopes_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_log: {
        Row: {
          action: string;
          actor: string | null;
          actor_role: string | null;
          at: string;
          diff: Json | null;
          id: number;
          row_id: string | null;
          table_name: string;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor?: string | null;
          actor_role?: string | null;
          at?: string;
          diff?: Json | null;
          id?: never;
          row_id?: string | null;
          table_name: string;
        };
        Update: {
          action?: string;
          actor?: string | null;
          actor_role?: string | null;
          at?: string;
          diff?: Json | null;
          id?: never;
          row_id?: string | null;
          table_name?: string;
        };
        Relationships: [];
      };
      authors: {
        Row: {
          archived_at: string | null;
          bio: string | null;
          created_at: string;
          created_by: string | null;
          full_name: string;
          id: string;
          photo_id: string | null;
          researcher_id: string | null;
          role_title: string | null;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          bio?: string | null;
          created_at?: string;
          created_by?: string | null;
          full_name: string;
          id?: string;
          photo_id?: string | null;
          researcher_id?: string | null;
          role_title?: string | null;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          bio?: string | null;
          created_at?: string;
          created_by?: string | null;
          full_name?: string;
          id?: string;
          photo_id?: string | null;
          researcher_id?: string | null;
          role_title?: string | null;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "authors_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "authors_photo_id_fkey";
            columns: ["photo_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "authors_photo_id_fkey";
            columns: ["photo_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["file_id"];
          },
          {
            foreignKeyName: "authors_researcher_id_fkey";
            columns: ["researcher_id"];
            isOneToOne: false;
            referencedRelation: "researchers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "authors_researcher_id_fkey";
            columns: ["researcher_id"];
            isOneToOne: false;
            referencedRelation: "v_research_researchers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "authors_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      branch_categories: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          display_order: number;
          id: string;
          is_visible: boolean;
          name: string;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          tagline: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order: number;
          id?: string;
          is_visible?: boolean;
          name: string;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          tagline?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_visible?: boolean;
          name?: string;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          tagline?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "branch_categories_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branch_categories_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      branch_events: {
        Row: {
          branch_id: string;
          count: number;
          day: string;
          event: string;
          id: number;
        };
        ComputedFields: never;
        Insert: {
          branch_id: string;
          count?: number;
          day?: string;
          event: string;
          id?: never;
        };
        Update: {
          branch_id?: string;
          count?: number;
          day?: string;
          event?: string;
          id?: never;
        };
        Relationships: [
          {
            foreignKeyName: "branch_events_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branch_events_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "v_public_branches";
            referencedColumns: ["id"];
          },
        ];
      };
      branch_media: {
        Row: {
          branch_id: string;
          created_at: string;
          created_by: string | null;
          display_order: number;
          id: string;
          kind: string;
          media_id: string;
        };
        ComputedFields: never;
        Insert: {
          branch_id: string;
          created_at?: string;
          created_by?: string | null;
          display_order?: number;
          id?: string;
          kind: string;
          media_id: string;
        };
        Update: {
          branch_id?: string;
          created_at?: string;
          created_by?: string | null;
          display_order?: number;
          id?: string;
          kind?: string;
          media_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "branch_media_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branch_media_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "v_public_branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branch_media_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branch_media_media_id_fkey";
            columns: ["media_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branch_media_media_id_fkey";
            columns: ["media_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["file_id"];
          },
        ];
      };
      branch_nav_items: {
        Row: {
          branch_id: string;
          created_at: string;
          created_by: string | null;
          display_order: number;
          group_label: string | null;
          id: string;
          is_visible: boolean;
          label: string;
          route: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          branch_id: string;
          created_at?: string;
          created_by?: string | null;
          display_order?: number;
          group_label?: string | null;
          id?: string;
          is_visible?: boolean;
          label: string;
          route: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          branch_id?: string;
          created_at?: string;
          created_by?: string | null;
          display_order?: number;
          group_label?: string | null;
          id?: string;
          is_visible?: boolean;
          label?: string;
          route?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "branch_nav_items_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branch_nav_items_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "v_public_branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branch_nav_items_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branch_nav_items_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      branches: {
        Row: {
          archived_at: string | null;
          category_id: string | null;
          created_at: string;
          created_by: string | null;
          cta_label: string | null;
          destination_type: Database["public"]["Enums"]["branch_destination"];
          display_order: number;
          entity_type: Database["public"]["Enums"]["branch_entity_type"];
          external_url: string | null;
          external_url_checked_at: string | null;
          external_url_confirmed: boolean;
          external_url_confirmed_reason: string | null;
          external_url_ok: boolean | null;
          featured: boolean;
          id: string;
          internal_route: string | null;
          is_demo: boolean;
          is_visible: boolean;
          key_focus: string[];
          launch_behavior: Database["public"]["Enums"]["launch_behavior"];
          launch_date: string | null;
          launch_status: Database["public"]["Enums"]["branch_launch_status"];
          logo_id: string | null;
          long_description: string | null;
          name: string;
          route_override: boolean;
          route_override_reason: string | null;
          short_description: string | null;
          short_name: string | null;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          tagline: string | null;
          thumbnail_id: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          category_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          cta_label?: string | null;
          destination_type: Database["public"]["Enums"]["branch_destination"];
          display_order?: number;
          entity_type: Database["public"]["Enums"]["branch_entity_type"];
          external_url?: string | null;
          external_url_checked_at?: string | null;
          external_url_confirmed?: boolean;
          external_url_confirmed_reason?: string | null;
          external_url_ok?: boolean | null;
          featured?: boolean;
          id?: string;
          internal_route?: string | null;
          is_demo?: boolean;
          is_visible?: boolean;
          key_focus?: string[];
          launch_behavior?: Database["public"]["Enums"]["launch_behavior"];
          launch_date?: string | null;
          launch_status?: Database["public"]["Enums"]["branch_launch_status"];
          logo_id?: string | null;
          long_description?: string | null;
          name: string;
          route_override?: boolean;
          route_override_reason?: string | null;
          short_description?: string | null;
          short_name?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          tagline?: string | null;
          thumbnail_id?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          category_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          cta_label?: string | null;
          destination_type?: Database["public"]["Enums"]["branch_destination"];
          display_order?: number;
          entity_type?: Database["public"]["Enums"]["branch_entity_type"];
          external_url?: string | null;
          external_url_checked_at?: string | null;
          external_url_confirmed?: boolean;
          external_url_confirmed_reason?: string | null;
          external_url_ok?: boolean | null;
          featured?: boolean;
          id?: string;
          internal_route?: string | null;
          is_demo?: boolean;
          is_visible?: boolean;
          key_focus?: string[];
          launch_behavior?: Database["public"]["Enums"]["launch_behavior"];
          launch_date?: string | null;
          launch_status?: Database["public"]["Enums"]["branch_launch_status"];
          logo_id?: string | null;
          long_description?: string | null;
          name?: string;
          route_override?: boolean;
          route_override_reason?: string | null;
          short_description?: string | null;
          short_name?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          tagline?: string | null;
          thumbnail_id?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "branches_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "branch_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branches_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branches_logo_id_fkey";
            columns: ["logo_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branches_logo_id_fkey";
            columns: ["logo_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["file_id"];
          },
          {
            foreignKeyName: "branches_thumbnail_id_fkey";
            columns: ["thumbnail_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branches_thumbnail_id_fkey";
            columns: ["thumbnail_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["file_id"];
          },
          {
            foreignKeyName: "branches_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      contact_routes: {
        Row: {
          cc_emails: string[];
          created_at: string;
          created_by: string | null;
          default_priority: string;
          destination_email: string | null;
          display_order: number;
          id: string;
          is_active: boolean;
          is_default: boolean;
          label: string;
          label_public: boolean;
          route_key: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          cc_emails?: string[];
          created_at?: string;
          created_by?: string | null;
          default_priority?: string;
          destination_email?: string | null;
          display_order?: number;
          id?: string;
          is_active?: boolean;
          is_default?: boolean;
          label: string;
          label_public?: boolean;
          route_key: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          cc_emails?: string[];
          created_at?: string;
          created_by?: string | null;
          default_priority?: string;
          destination_email?: string | null;
          display_order?: number;
          id?: string;
          is_active?: boolean;
          is_default?: boolean;
          label?: string;
          label_public?: boolean;
          route_key?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "contact_routes_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "contact_routes_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      content_categories: {
        Row: {
          archived_at: string | null;
          content_type: Database["public"]["Enums"]["content_type"] | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          display_order: number;
          id: string;
          name: string;
          show_in_menu: boolean;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          content_type?: Database["public"]["Enums"]["content_type"] | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          name: string;
          show_in_menu?: boolean;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          content_type?: Database["public"]["Enums"]["content_type"] | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          name?: string;
          show_in_menu?: boolean;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "content_categories_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_categories_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      content_item_authors: {
        Row: {
          author_id: string;
          content_item_id: string;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          author_id: string;
          content_item_id: string;
          position?: number;
        };
        Update: {
          author_id?: string;
          content_item_id?: string;
          position?: number;
        };
        Relationships: [
          {
            foreignKeyName: "content_item_authors_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "authors";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_item_authors_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: false;
            referencedRelation: "content_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_item_authors_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: false;
            referencedRelation: "v_media_content";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_item_authors_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: false;
            referencedRelation: "v_media_coverage";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_item_authors_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: false;
            referencedRelation: "v_media_events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_item_authors_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["id"];
          },
        ];
      };
      content_items: {
        Row: {
          archived_at: string | null;
          body: Json | null;
          canonical_url: string | null;
          category_id: string | null;
          content_type: Database["public"]["Enums"]["content_type"];
          created_at: string;
          created_by: string | null;
          excerpt: string | null;
          featured: boolean;
          hero_image_id: string | null;
          id: string;
          is_demo: boolean;
          og_image_id: string | null;
          published_at: string | null;
          scheduled_for: string | null;
          seo_description: string | null;
          seo_title: string | null;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          tags: string[];
          thumbnail_id: string | null;
          title: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          body?: Json | null;
          canonical_url?: string | null;
          category_id?: string | null;
          content_type: Database["public"]["Enums"]["content_type"];
          created_at?: string;
          created_by?: string | null;
          excerpt?: string | null;
          featured?: boolean;
          hero_image_id?: string | null;
          id?: string;
          is_demo?: boolean;
          og_image_id?: string | null;
          published_at?: string | null;
          scheduled_for?: string | null;
          seo_description?: string | null;
          seo_title?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          tags?: string[];
          thumbnail_id?: string | null;
          title: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          body?: Json | null;
          canonical_url?: string | null;
          category_id?: string | null;
          content_type?: Database["public"]["Enums"]["content_type"];
          created_at?: string;
          created_by?: string | null;
          excerpt?: string | null;
          featured?: boolean;
          hero_image_id?: string | null;
          id?: string;
          is_demo?: boolean;
          og_image_id?: string | null;
          published_at?: string | null;
          scheduled_for?: string | null;
          seo_description?: string | null;
          seo_title?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          tags?: string[];
          thumbnail_id?: string | null;
          title?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "content_items_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "content_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_items_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_items_hero_image_id_fkey";
            columns: ["hero_image_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_items_hero_image_id_fkey";
            columns: ["hero_image_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["file_id"];
          },
          {
            foreignKeyName: "content_items_og_image_id_fkey";
            columns: ["og_image_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_items_og_image_id_fkey";
            columns: ["og_image_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["file_id"];
          },
          {
            foreignKeyName: "content_items_thumbnail_id_fkey";
            columns: ["thumbnail_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_items_thumbnail_id_fkey";
            columns: ["thumbnail_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["file_id"];
          },
          {
            foreignKeyName: "content_items_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      content_relations: {
        Row: {
          content_item_id: string;
          id: string;
          target_id: string;
          target_type: Database["public"]["Enums"]["relation_target"];
        };
        ComputedFields: never;
        Insert: {
          content_item_id: string;
          id?: string;
          target_id: string;
          target_type: Database["public"]["Enums"]["relation_target"];
        };
        Update: {
          content_item_id?: string;
          id?: string;
          target_id?: string;
          target_type?: Database["public"]["Enums"]["relation_target"];
        };
        Relationships: [
          {
            foreignKeyName: "content_relations_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: false;
            referencedRelation: "content_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_relations_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: false;
            referencedRelation: "v_media_content";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_relations_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: false;
            referencedRelation: "v_media_coverage";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_relations_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: false;
            referencedRelation: "v_media_events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_relations_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["id"];
          },
        ];
      };
      content_revisions: {
        Row: {
          change_kind: string;
          content_id: string;
          content_type: string;
          created_at: string;
          created_by: string | null;
          id: number;
          snapshot: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          change_kind?: string;
          content_id: string;
          content_type: string;
          created_at?: string;
          created_by?: string | null;
          id?: never;
          snapshot: NonNullable<Json>;
        };
        Update: {
          change_kind?: string;
          content_id?: string;
          content_type?: string;
          created_at?: string;
          created_by?: string | null;
          id?: never;
          snapshot?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "content_revisions_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      content_views: {
        Row: {
          content_item_id: string;
          day: string;
          views: number;
        };
        ComputedFields: never;
        Insert: {
          content_item_id: string;
          day?: string;
          views?: number;
        };
        Update: {
          content_item_id?: string;
          day?: string;
          views?: number;
        };
        Relationships: [
          {
            foreignKeyName: "content_views_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: false;
            referencedRelation: "content_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_views_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: false;
            referencedRelation: "v_media_content";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_views_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: false;
            referencedRelation: "v_media_coverage";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_views_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: false;
            referencedRelation: "v_media_events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "content_views_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["id"];
          },
        ];
      };
      departments: {
        Row: {
          acronym: string | null;
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          display_order: number;
          id: string;
          infrastructure: string | null;
          is_demo: boolean;
          name: string;
          overview: string | null;
          research_strategy: string | null;
          research_vision: string | null;
          scientific_domains: string[];
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          acronym?: string | null;
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          display_order?: number;
          id?: string;
          infrastructure?: string | null;
          is_demo?: boolean;
          name: string;
          overview?: string | null;
          research_strategy?: string | null;
          research_vision?: string | null;
          scientific_domains?: string[];
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          acronym?: string | null;
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          display_order?: number;
          id?: string;
          infrastructure?: string | null;
          is_demo?: boolean;
          name?: string;
          overview?: string | null;
          research_strategy?: string | null;
          research_vision?: string | null;
          scientific_domains?: string[];
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "departments_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "departments_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      event_items: {
        Row: {
          content_item_id: string;
          ends_at: string | null;
          event_status: Database["public"]["Enums"]["event_status"];
          event_type: string;
          location: string | null;
          organizer: string | null;
          recording_url: string | null;
          registration_url: string | null;
          slides_resources_url: string | null;
          speakers: NonNullable<Json>;
          starts_at: string;
          timezone: string | null;
        };
        ComputedFields: never;
        Insert: {
          content_item_id: string;
          ends_at?: string | null;
          event_status?: Database["public"]["Enums"]["event_status"];
          event_type: string;
          location?: string | null;
          organizer?: string | null;
          recording_url?: string | null;
          registration_url?: string | null;
          slides_resources_url?: string | null;
          speakers?: NonNullable<Json>;
          starts_at: string;
          timezone?: string | null;
        };
        Update: {
          content_item_id?: string;
          ends_at?: string | null;
          event_status?: Database["public"]["Enums"]["event_status"];
          event_type?: string;
          location?: string | null;
          organizer?: string | null;
          recording_url?: string | null;
          registration_url?: string | null;
          slides_resources_url?: string | null;
          speakers?: NonNullable<Json>;
          starts_at?: string;
          timezone?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "event_items_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: true;
            referencedRelation: "content_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "event_items_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: true;
            referencedRelation: "v_media_content";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "event_items_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: true;
            referencedRelation: "v_media_coverage";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "event_items_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: true;
            referencedRelation: "v_media_events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "event_items_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: true;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["id"];
          },
        ];
      };
      form_submissions: {
        Row: {
          created_at: string;
          form_type: string;
          id: string;
          payload: NonNullable<Json>;
          source_path: string | null;
          status: string;
          turnstile_ok: boolean;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          form_type: string;
          id?: string;
          payload?: NonNullable<Json>;
          source_path?: string | null;
          status?: string;
          turnstile_ok?: boolean;
        };
        Update: {
          created_at?: string;
          form_type?: string;
          id?: string;
          payload?: NonNullable<Json>;
          source_path?: string | null;
          status?: string;
          turnstile_ok?: boolean;
        };
        Relationships: [];
      };
      iaist_lifecycle_stages: {
        Row: {
          archived_at: string | null;
          id: string;
          is_demo: boolean;
          key: string;
          label: string;
          line_id: string | null;
          loops_to_rd: boolean;
          position: number;
          status: Database["public"]["Enums"]["content_status"];
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          id?: string;
          is_demo?: boolean;
          key: string;
          label: string;
          line_id?: string | null;
          loops_to_rd?: boolean;
          position: number;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Update: {
          archived_at?: string | null;
          id?: string;
          is_demo?: boolean;
          key?: string;
          label?: string;
          line_id?: string | null;
          loops_to_rd?: boolean;
          position?: number;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Relationships: [
          {
            foreignKeyName: "iaist_lifecycle_stages_line_id_fkey";
            columns: ["line_id"];
            isOneToOne: false;
            referencedRelation: "iaist_product_lines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "iaist_lifecycle_stages_line_id_fkey";
            columns: ["line_id"];
            isOneToOne: false;
            referencedRelation: "v_public_iaist_lines";
            referencedColumns: ["id"];
          },
        ];
      };
      iaist_org_units: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          display_order: number;
          id: string;
          is_demo: boolean;
          name: string;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          name: string;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          name?: string;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "iaist_org_units_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "iaist_org_units_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      iaist_product_lines: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          display_order: number;
          id: string;
          is_baseline: boolean;
          is_demo: boolean;
          name: string;
          origin_label: string | null;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_baseline?: boolean;
          is_demo?: boolean;
          name: string;
          origin_label?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_baseline?: boolean;
          is_demo?: boolean;
          name?: string;
          origin_label?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "iaist_product_lines_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "iaist_product_lines_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      iaist_product_types: {
        Row: {
          archived_at: string | null;
          display_order: number;
          id: string;
          is_demo: boolean;
          line_id: string;
          name: string;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          line_id: string;
          name: string;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Update: {
          archived_at?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          line_id?: string;
          name?: string;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Relationships: [
          {
            foreignKeyName: "iaist_product_types_line_id_fkey";
            columns: ["line_id"];
            isOneToOne: false;
            referencedRelation: "iaist_product_lines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "iaist_product_types_line_id_fkey";
            columns: ["line_id"];
            isOneToOne: false;
            referencedRelation: "v_public_iaist_lines";
            referencedColumns: ["id"];
          },
        ];
      };
      iaist_products: {
        Row: {
          archived_at: string | null;
          availability: string | null;
          confirmed_stage: string | null;
          created_at: string;
          created_by: string | null;
          id: string;
          is_demo: boolean;
          line_id: string;
          name: string;
          origin_handoff_id: string | null;
          slug: string;
          stage_confirmed_at: string | null;
          status: Database["public"]["Enums"]["content_status"];
          summary: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          availability?: string | null;
          confirmed_stage?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_demo?: boolean;
          line_id: string;
          name: string;
          origin_handoff_id?: string | null;
          slug: string;
          stage_confirmed_at?: string | null;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          availability?: string | null;
          confirmed_stage?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_demo?: boolean;
          line_id?: string;
          name?: string;
          origin_handoff_id?: string | null;
          slug?: string;
          stage_confirmed_at?: string | null;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "iaist_products_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "iaist_products_line_id_fkey";
            columns: ["line_id"];
            isOneToOne: false;
            referencedRelation: "iaist_product_lines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "iaist_products_line_id_fkey";
            columns: ["line_id"];
            isOneToOne: false;
            referencedRelation: "v_public_iaist_lines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "iaist_products_origin_handoff_id_fkey";
            columns: ["origin_handoff_id"];
            isOneToOne: false;
            referencedRelation: "iaist_technology_handoffs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "iaist_products_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      iaist_retired_paths: {
        Row: {
          http_status: number;
          note: string | null;
          path: string;
        };
        ComputedFields: never;
        Insert: {
          http_status?: number;
          note?: string | null;
          path: string;
        };
        Update: {
          http_status?: number;
          note?: string | null;
          path?: string;
        };
        Relationships: [];
      };
      iaist_technology_handoffs: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          id: string;
          is_demo: boolean;
          slug: string;
          source_pipeline_id: string | null;
          source_project_id: string | null;
          state: string;
          status: Database["public"]["Enums"]["content_status"];
          summary: string | null;
          title: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_demo?: boolean;
          slug: string;
          source_pipeline_id?: string | null;
          source_project_id?: string | null;
          state?: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string | null;
          title: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_demo?: boolean;
          slug?: string;
          source_pipeline_id?: string | null;
          source_project_id?: string | null;
          state?: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string | null;
          title?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "iaist_technology_handoffs_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "iaist_technology_handoffs_source_pipeline_id_fkey";
            columns: ["source_pipeline_id"];
            isOneToOne: false;
            referencedRelation: "pipelines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "iaist_technology_handoffs_source_pipeline_id_fkey";
            columns: ["source_pipeline_id"];
            isOneToOne: false;
            referencedRelation: "v_public_pipelines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "iaist_technology_handoffs_source_project_id_fkey";
            columns: ["source_project_id"];
            isOneToOne: false;
            referencedRelation: "research_projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "iaist_technology_handoffs_source_project_id_fkey";
            columns: ["source_project_id"];
            isOneToOne: false;
            referencedRelation: "v_research_projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "iaist_technology_handoffs_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      iaist_topics: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          display_order: number;
          id: string;
          is_demo: boolean;
          label: string;
          section_key: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          label: string;
          section_key: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          label?: string;
          section_key?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "iaist_topics_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "iaist_topics_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      laboratories: {
        Row: {
          archived_at: string | null;
          capabilities: string[];
          created_at: string;
          created_by: string | null;
          department_id: string;
          display_order: number;
          domain_group: string | null;
          id: string;
          is_demo: boolean;
          name: string;
          overview: string | null;
          platform_id: string | null;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          capabilities?: string[];
          created_at?: string;
          created_by?: string | null;
          department_id: string;
          display_order?: number;
          domain_group?: string | null;
          id?: string;
          is_demo?: boolean;
          name: string;
          overview?: string | null;
          platform_id?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          capabilities?: string[];
          created_at?: string;
          created_by?: string | null;
          department_id?: string;
          display_order?: number;
          domain_group?: string | null;
          id?: string;
          is_demo?: boolean;
          name?: string;
          overview?: string | null;
          platform_id?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "laboratories_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "laboratories_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "laboratories_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "laboratories_platform_id_fkey";
            columns: ["platform_id"];
            isOneToOne: false;
            referencedRelation: "platforms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "laboratories_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      laboratory_platforms: {
        Row: {
          created_at: string;
          created_by: string | null;
          display_order: number;
          id: string;
          laboratory_id: string;
          platform_id: string;
          status: Database["public"]["Enums"]["content_status"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          display_order?: number;
          id?: string;
          laboratory_id: string;
          platform_id: string;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          display_order?: number;
          id?: string;
          laboratory_id?: string;
          platform_id?: string;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Relationships: [
          {
            foreignKeyName: "laboratory_platforms_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "laboratory_platforms_laboratory_id_fkey";
            columns: ["laboratory_id"];
            isOneToOne: false;
            referencedRelation: "laboratories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "laboratory_platforms_laboratory_id_fkey";
            columns: ["laboratory_id"];
            isOneToOne: false;
            referencedRelation: "v_research_laboratories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "laboratory_platforms_platform_id_fkey";
            columns: ["platform_id"];
            isOneToOne: false;
            referencedRelation: "platforms";
            referencedColumns: ["id"];
          },
        ];
      };
      media_assets: {
        Row: {
          alt_text: string | null;
          archived_at: string | null;
          bucket: string;
          created_at: string;
          created_by: string | null;
          file_name: string;
          height: number | null;
          id: string;
          is_public: boolean;
          mime_type: string;
          path: string;
          size_bytes: number;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
          width: number | null;
        };
        ComputedFields: never;
        Insert: {
          alt_text?: string | null;
          archived_at?: string | null;
          bucket?: string;
          created_at?: string;
          created_by?: string | null;
          file_name: string;
          height?: number | null;
          id?: string;
          is_public?: boolean;
          mime_type: string;
          path: string;
          size_bytes: number;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
          width?: number | null;
        };
        Update: {
          alt_text?: string | null;
          archived_at?: string | null;
          bucket?: string;
          created_at?: string;
          created_by?: string | null;
          file_name?: string;
          height?: number | null;
          id?: string;
          is_public?: boolean;
          mime_type?: string;
          path?: string;
          size_bytes?: number;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
          width?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "media_assets_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "media_assets_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      media_coverage_items: {
        Row: {
          content_item_id: string;
          coverage_type: Database["public"]["Enums"]["coverage_type"];
          external_url: string;
          publication_name: string;
          related_topic: string | null;
          source: string;
          summary: string | null;
        };
        ComputedFields: never;
        Insert: {
          content_item_id: string;
          coverage_type: Database["public"]["Enums"]["coverage_type"];
          external_url: string;
          publication_name: string;
          related_topic?: string | null;
          source: string;
          summary?: string | null;
        };
        Update: {
          content_item_id?: string;
          coverage_type?: Database["public"]["Enums"]["coverage_type"];
          external_url?: string;
          publication_name?: string;
          related_topic?: string | null;
          source?: string;
          summary?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "media_coverage_items_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: true;
            referencedRelation: "content_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "media_coverage_items_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: true;
            referencedRelation: "v_media_content";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "media_coverage_items_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: true;
            referencedRelation: "v_media_coverage";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "media_coverage_items_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: true;
            referencedRelation: "v_media_events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "media_coverage_items_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: true;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["id"];
          },
        ];
      };
      newsletter_subscribers: {
        Row: {
          confirmed_at: string | null;
          consent_text_version: string;
          created_at: string;
          email: string;
          id: string;
          unsubscribed_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          confirmed_at?: string | null;
          consent_text_version: string;
          created_at?: string;
          email: string;
          id?: string;
          unsubscribed_at?: string | null;
        };
        Update: {
          confirmed_at?: string | null;
          consent_text_version?: string;
          created_at?: string;
          email?: string;
          id?: string;
          unsubscribed_at?: string | null;
        };
        Relationships: [];
      };
      page_sections: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          data: NonNullable<Json>;
          id: string;
          page_id: string;
          position: number;
          status: Database["public"]["Enums"]["content_status"];
          type: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          data?: NonNullable<Json>;
          id?: string;
          page_id: string;
          position?: number;
          status?: Database["public"]["Enums"]["content_status"];
          type: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          data?: NonNullable<Json>;
          id?: string;
          page_id?: string;
          position?: number;
          status?: Database["public"]["Enums"]["content_status"];
          type?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "page_sections_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "page_sections_page_id_fkey";
            columns: ["page_id"];
            isOneToOne: false;
            referencedRelation: "pages";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "page_sections_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      pages: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          id: string;
          is_visible: boolean;
          published_at: string | null;
          route: string;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          title: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_visible?: boolean;
          published_at?: string | null;
          route: string;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          title: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_visible?: boolean;
          published_at?: string | null;
          route?: string;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          title?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pages_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pages_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      partnerships: {
        Row: {
          archived_at: string | null;
          country: string | null;
          created_at: string;
          created_by: string | null;
          department_id: string | null;
          display_order: number;
          id: string;
          is_demo: boolean;
          name: string;
          partner_type: Database["public"]["Enums"]["partner_type"];
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          summary: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          country?: string | null;
          created_at?: string;
          created_by?: string | null;
          department_id?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          name: string;
          partner_type?: Database["public"]["Enums"]["partner_type"];
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          country?: string | null;
          created_at?: string;
          created_by?: string | null;
          department_id?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          name?: string;
          partner_type?: Database["public"]["Enums"]["partner_type"];
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "partnerships_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "partnerships_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "partnerships_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "partnerships_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      patents_ip: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          department_id: string | null;
          display_order: number;
          filed_on: string | null;
          granted_on: string | null;
          id: string;
          ip_type: Database["public"]["Enums"]["ip_type"];
          is_demo: boolean;
          published_at: string | null;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          summary: string | null;
          title: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          department_id?: string | null;
          display_order?: number;
          filed_on?: string | null;
          granted_on?: string | null;
          id?: string;
          ip_type?: Database["public"]["Enums"]["ip_type"];
          is_demo?: boolean;
          published_at?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string | null;
          title: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          department_id?: string | null;
          display_order?: number;
          filed_on?: string | null;
          granted_on?: string | null;
          id?: string;
          ip_type?: Database["public"]["Enums"]["ip_type"];
          is_demo?: boolean;
          published_at?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string | null;
          title?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "patents_ip_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "patents_ip_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "patents_ip_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "patents_ip_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      pharma_assets: {
        Row: {
          archived_at: string | null;
          confirmed_stage: string | null;
          created_at: string;
          created_by: string | null;
          display_order: number;
          featured: boolean;
          handoff_id: string | null;
          id: string;
          indication: string | null;
          is_demo: boolean;
          modality: string | null;
          name: string;
          program_name: string | null;
          provenance: string;
          slug: string;
          stage_confirmed_at: string | null;
          status: Database["public"]["Enums"]["content_status"];
          target: string | null;
          therapeutic_area: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          confirmed_stage?: string | null;
          created_at?: string;
          created_by?: string | null;
          display_order?: number;
          featured?: boolean;
          handoff_id?: string | null;
          id?: string;
          indication?: string | null;
          is_demo?: boolean;
          modality?: string | null;
          name: string;
          program_name?: string | null;
          provenance?: string;
          slug: string;
          stage_confirmed_at?: string | null;
          status?: Database["public"]["Enums"]["content_status"];
          target?: string | null;
          therapeutic_area?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          confirmed_stage?: string | null;
          created_at?: string;
          created_by?: string | null;
          display_order?: number;
          featured?: boolean;
          handoff_id?: string | null;
          id?: string;
          indication?: string | null;
          is_demo?: boolean;
          modality?: string | null;
          name?: string;
          program_name?: string | null;
          provenance?: string;
          slug?: string;
          stage_confirmed_at?: string | null;
          status?: Database["public"]["Enums"]["content_status"];
          target?: string | null;
          therapeutic_area?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pharma_assets_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pharma_assets_handoff_id_fkey";
            columns: ["handoff_id"];
            isOneToOne: true;
            referencedRelation: "pharma_development_handoffs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pharma_assets_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      pharma_departments: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          display_order: number;
          id: string;
          is_demo: boolean;
          is_independent_function: boolean;
          name: string;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          is_independent_function?: boolean;
          name: string;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          is_independent_function?: boolean;
          name?: string;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pharma_departments_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pharma_departments_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      pharma_development_handoffs: {
        Row: {
          approved_at: string | null;
          approved_by: string | null;
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          handoff_route: string;
          id: string;
          is_demo: boolean;
          package_summary: string | null;
          source_project_id: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          approved_at?: string | null;
          approved_by?: string | null;
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          handoff_route: string;
          id?: string;
          is_demo?: boolean;
          package_summary?: string | null;
          source_project_id: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          approved_at?: string | null;
          approved_by?: string | null;
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          handoff_route?: string;
          id?: string;
          is_demo?: boolean;
          package_summary?: string | null;
          source_project_id?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pharma_development_handoffs_approved_by_fkey";
            columns: ["approved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pharma_development_handoffs_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pharma_development_handoffs_source_project_id_fkey";
            columns: ["source_project_id"];
            isOneToOne: false;
            referencedRelation: "research_projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pharma_development_handoffs_source_project_id_fkey";
            columns: ["source_project_id"];
            isOneToOne: false;
            referencedRelation: "v_research_projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pharma_development_handoffs_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      pharma_lifecycle_stages: {
        Row: {
          archived_at: string | null;
          description: string | null;
          id: string;
          is_demo: boolean;
          key: string;
          label: string;
          lane: string;
          loops_to_rd: boolean;
          maps_to_stage: string | null;
          overview_stage_id: string | null;
          position: number;
          status: Database["public"]["Enums"]["content_status"];
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          description?: string | null;
          id?: string;
          is_demo?: boolean;
          key: string;
          label: string;
          lane?: string;
          loops_to_rd?: boolean;
          maps_to_stage?: string | null;
          overview_stage_id?: string | null;
          position: number;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Update: {
          archived_at?: string | null;
          description?: string | null;
          id?: string;
          is_demo?: boolean;
          key?: string;
          label?: string;
          lane?: string;
          loops_to_rd?: boolean;
          maps_to_stage?: string | null;
          overview_stage_id?: string | null;
          position?: number;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Relationships: [
          {
            foreignKeyName: "pharma_lifecycle_stages_overview_stage_id_fkey";
            columns: ["overview_stage_id"];
            isOneToOne: false;
            referencedRelation: "pharma_overview_stages";
            referencedColumns: ["id"];
          },
        ];
      };
      pharma_overview_stages: {
        Row: {
          archived_at: string | null;
          description: string | null;
          id: string;
          is_demo: boolean;
          label: string;
          position: number;
          status: Database["public"]["Enums"]["content_status"];
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          description?: string | null;
          id?: string;
          is_demo?: boolean;
          label: string;
          position: number;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Update: {
          archived_at?: string | null;
          description?: string | null;
          id?: string;
          is_demo?: boolean;
          label?: string;
          position?: number;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Relationships: [];
      };
      pharma_partnerships: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          id: string;
          is_demo: boolean;
          partner_name: string;
          partnership_type: string;
          public_consent: boolean;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_demo?: boolean;
          partner_name: string;
          partnership_type: string;
          public_consent?: boolean;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_demo?: boolean;
          partner_name?: string;
          partnership_type?: string;
          public_consent?: boolean;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pharma_partnerships_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pharma_partnerships_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      pharma_products: {
        Row: {
          archived_at: string | null;
          asset_id: string;
          commercial_confirmed_at: string | null;
          created_at: string;
          created_by: string | null;
          development_history: string | null;
          id: string;
          indication: string | null;
          is_demo: boolean;
          name: string;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          asset_id: string;
          commercial_confirmed_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          development_history?: string | null;
          id?: string;
          indication?: string | null;
          is_demo?: boolean;
          name: string;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          asset_id?: string;
          commercial_confirmed_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          development_history?: string | null;
          id?: string;
          indication?: string | null;
          is_demo?: boolean;
          name?: string;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pharma_products_asset_id_fkey";
            columns: ["asset_id"];
            isOneToOne: true;
            referencedRelation: "pharma_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pharma_products_asset_id_fkey";
            columns: ["asset_id"];
            isOneToOne: true;
            referencedRelation: "v_public_pharma_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pharma_products_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pharma_products_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      pharma_regulatory_milestones: {
        Row: {
          archived_at: string | null;
          asset_id: string;
          authority: string;
          created_at: string;
          created_by: string | null;
          id: string;
          is_approval: boolean;
          is_demo: boolean;
          milestone_date: string | null;
          milestone_status: string;
          milestone_type: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          asset_id: string;
          authority: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_approval?: boolean;
          is_demo?: boolean;
          milestone_date?: string | null;
          milestone_status: string;
          milestone_type: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          asset_id?: string;
          authority?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_approval?: boolean;
          is_demo?: boolean;
          milestone_date?: string | null;
          milestone_status?: string;
          milestone_type?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pharma_regulatory_milestones_asset_id_fkey";
            columns: ["asset_id"];
            isOneToOne: false;
            referencedRelation: "pharma_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pharma_regulatory_milestones_asset_id_fkey";
            columns: ["asset_id"];
            isOneToOne: false;
            referencedRelation: "v_public_pharma_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pharma_regulatory_milestones_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pharma_regulatory_milestones_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      pharma_topics: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          display_order: number;
          id: string;
          is_demo: boolean;
          label: string;
          section_key: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          label: string;
          section_key: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          label?: string;
          section_key?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pharma_topics_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pharma_topics_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      pipeline_stage_template_stages: {
        Row: {
          filter_group: string | null;
          id: string;
          is_advanced: boolean;
          key: string;
          label: string;
          position: number;
          template_id: string;
        };
        ComputedFields: never;
        Insert: {
          filter_group?: string | null;
          id?: string;
          is_advanced?: boolean;
          key: string;
          label: string;
          position: number;
          template_id: string;
        };
        Update: {
          filter_group?: string | null;
          id?: string;
          is_advanced?: boolean;
          key?: string;
          label?: string;
          position?: number;
          template_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pipeline_stage_template_stages_template_id_fkey";
            columns: ["template_id"];
            isOneToOne: false;
            referencedRelation: "pipeline_stage_templates";
            referencedColumns: ["id"];
          },
        ];
      };
      pipeline_stage_templates: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          name: string;
          platform_id: string | null;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name: string;
          platform_id?: string | null;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          name?: string;
          platform_id?: string | null;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pipeline_stage_templates_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pipeline_stage_templates_platform_id_fkey";
            columns: ["platform_id"];
            isOneToOne: false;
            referencedRelation: "platforms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pipeline_stage_templates_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      pipelines: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          display_order: number;
          domain: string | null;
          domain_slug: string | null;
          end_product_type: string | null;
          featured: boolean;
          hero_image_id: string | null;
          id: string;
          is_demo: boolean;
          is_visible: boolean;
          name: string;
          pipeline_type: string | null;
          platform_id: string;
          slug: string;
          stage_template_id: string | null;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          domain?: string | null;
          domain_slug?: string | null;
          end_product_type?: string | null;
          featured?: boolean;
          hero_image_id?: string | null;
          id?: string;
          is_demo?: boolean;
          is_visible?: boolean;
          name: string;
          pipeline_type?: string | null;
          platform_id: string;
          slug: string;
          stage_template_id?: string | null;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          domain?: string | null;
          domain_slug?: string | null;
          end_product_type?: string | null;
          featured?: boolean;
          hero_image_id?: string | null;
          id?: string;
          is_demo?: boolean;
          is_visible?: boolean;
          name?: string;
          pipeline_type?: string | null;
          platform_id?: string;
          slug?: string;
          stage_template_id?: string | null;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pipelines_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pipelines_hero_image_id_fkey";
            columns: ["hero_image_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pipelines_hero_image_id_fkey";
            columns: ["hero_image_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["file_id"];
          },
          {
            foreignKeyName: "pipelines_platform_id_fkey";
            columns: ["platform_id"];
            isOneToOne: false;
            referencedRelation: "platforms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pipelines_stage_template_id_fkey";
            columns: ["stage_template_id"];
            isOneToOne: false;
            referencedRelation: "pipeline_stage_templates";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pipelines_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      platform_branch_links: {
        Row: {
          branch_id: string;
          platform_id: string;
        };
        ComputedFields: never;
        Insert: {
          branch_id: string;
          platform_id: string;
        };
        Update: {
          branch_id?: string;
          platform_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "platform_branch_links_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "platform_branch_links_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "v_public_branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "platform_branch_links_platform_id_fkey";
            columns: ["platform_id"];
            isOneToOne: false;
            referencedRelation: "platforms";
            referencedColumns: ["id"];
          },
        ];
      };
      platform_capabilities: {
        Row: {
          description: string | null;
          display_order: number;
          id: string;
          label: string;
          platform_id: string;
          status: Database["public"]["Enums"]["content_status"];
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          display_order?: number;
          id?: string;
          label: string;
          platform_id: string;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Update: {
          description?: string | null;
          display_order?: number;
          id?: string;
          label?: string;
          platform_id?: string;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Relationships: [
          {
            foreignKeyName: "platform_capabilities_platform_id_fkey";
            columns: ["platform_id"];
            isOneToOne: false;
            referencedRelation: "platforms";
            referencedColumns: ["id"];
          },
        ];
      };
      platform_categories: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          display_order: number;
          icon: string | null;
          id: string;
          is_visible: boolean;
          name: string;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          thumbnail_id: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order: number;
          icon?: string | null;
          id?: string;
          is_visible?: boolean;
          name: string;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          thumbnail_id?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          icon?: string | null;
          id?: string;
          is_visible?: boolean;
          name?: string;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          thumbnail_id?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "platform_categories_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "platform_categories_thumbnail_id_fkey";
            columns: ["thumbnail_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "platform_categories_thumbnail_id_fkey";
            columns: ["thumbnail_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["file_id"];
          },
          {
            foreignKeyName: "platform_categories_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      platform_components: {
        Row: {
          description: string | null;
          display_order: number;
          id: string;
          name: string;
          parent_platform_id: string;
          status: Database["public"]["Enums"]["content_status"];
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          display_order?: number;
          id?: string;
          name: string;
          parent_platform_id: string;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Update: {
          description?: string | null;
          display_order?: number;
          id?: string;
          name?: string;
          parent_platform_id?: string;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Relationships: [
          {
            foreignKeyName: "platform_components_parent_platform_id_fkey";
            columns: ["parent_platform_id"];
            isOneToOne: false;
            referencedRelation: "platforms";
            referencedColumns: ["id"];
          },
        ];
      };
      platform_redirects: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          new_slug: string;
          old_slug: string;
          platform_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          new_slug: string;
          old_slug: string;
          platform_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          new_slug?: string;
          old_slug?: string;
          platform_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "platform_redirects_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "platform_redirects_platform_id_fkey";
            columns: ["platform_id"];
            isOneToOne: false;
            referencedRelation: "platforms";
            referencedColumns: ["id"];
          },
        ];
      };
      platform_relationships: {
        Row: {
          created_at: string;
          created_by: string | null;
          display_order: number;
          from_platform_id: string;
          id: string;
          kind: Database["public"]["Enums"]["relationship_kind"];
          label: string | null;
          status: Database["public"]["Enums"]["content_status"];
          to_platform_id: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          display_order?: number;
          from_platform_id: string;
          id?: string;
          kind: Database["public"]["Enums"]["relationship_kind"];
          label?: string | null;
          status?: Database["public"]["Enums"]["content_status"];
          to_platform_id: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          display_order?: number;
          from_platform_id?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["relationship_kind"];
          label?: string | null;
          status?: Database["public"]["Enums"]["content_status"];
          to_platform_id?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "platform_relationships_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "platform_relationships_from_platform_id_fkey";
            columns: ["from_platform_id"];
            isOneToOne: false;
            referencedRelation: "platforms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "platform_relationships_to_platform_id_fkey";
            columns: ["to_platform_id"];
            isOneToOne: false;
            referencedRelation: "platforms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "platform_relationships_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      platform_technology_links: {
        Row: {
          display_order: number;
          id: string;
          label: string;
          platform_id: string;
          url: string | null;
        };
        ComputedFields: never;
        Insert: {
          display_order?: number;
          id?: string;
          label: string;
          platform_id: string;
          url?: string | null;
        };
        Update: {
          display_order?: number;
          id?: string;
          label?: string;
          platform_id?: string;
          url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "platform_technology_links_platform_id_fkey";
            columns: ["platform_id"];
            isOneToOne: false;
            referencedRelation: "platforms";
            referencedColumns: ["id"];
          },
        ];
      };
      platform_views: {
        Row: {
          day: string;
          id: number;
          platform_id: string | null;
          views: number;
        };
        ComputedFields: never;
        Insert: {
          day?: string;
          id?: never;
          platform_id?: string | null;
          views?: number;
        };
        Update: {
          day?: string;
          id?: never;
          platform_id?: string | null;
          views?: number;
        };
        Relationships: [
          {
            foreignKeyName: "platform_views_platform_id_fkey";
            columns: ["platform_id"];
            isOneToOne: false;
            referencedRelation: "platforms";
            referencedColumns: ["id"];
          },
        ];
      };
      platforms: {
        Row: {
          acronym: string | null;
          archived_at: string | null;
          category_id: string | null;
          created_at: string;
          created_by: string | null;
          destination_type: Database["public"]["Enums"]["platform_destination"];
          display_order: number;
          external_url: string | null;
          featured: boolean;
          id: string;
          is_demo: boolean;
          is_visible: boolean;
          logo_id: string | null;
          long_description: string | null;
          name: string;
          platform_type: Database["public"]["Enums"]["platform_type"];
          route: string | null;
          short_description: string | null;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          tagline: string | null;
          thumbnail_id: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          acronym?: string | null;
          archived_at?: string | null;
          category_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          destination_type?: Database["public"]["Enums"]["platform_destination"];
          display_order?: number;
          external_url?: string | null;
          featured?: boolean;
          id?: string;
          is_demo?: boolean;
          is_visible?: boolean;
          logo_id?: string | null;
          long_description?: string | null;
          name: string;
          platform_type?: Database["public"]["Enums"]["platform_type"];
          route?: string | null;
          short_description?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          tagline?: string | null;
          thumbnail_id?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          acronym?: string | null;
          archived_at?: string | null;
          category_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          destination_type?: Database["public"]["Enums"]["platform_destination"];
          display_order?: number;
          external_url?: string | null;
          featured?: boolean;
          id?: string;
          is_demo?: boolean;
          is_visible?: boolean;
          logo_id?: string | null;
          long_description?: string | null;
          name?: string;
          platform_type?: Database["public"]["Enums"]["platform_type"];
          route?: string | null;
          short_description?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          tagline?: string | null;
          thumbnail_id?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "platforms_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "platform_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "platforms_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "platforms_logo_id_fkey";
            columns: ["logo_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "platforms_logo_id_fkey";
            columns: ["logo_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["file_id"];
          },
          {
            foreignKeyName: "platforms_thumbnail_id_fkey";
            columns: ["thumbnail_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "platforms_thumbnail_id_fkey";
            columns: ["thumbnail_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["file_id"];
          },
          {
            foreignKeyName: "platforms_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      press_resource_files: {
        Row: {
          content_item_id: string;
          display_order: number;
          file_id: string;
          group_label: string | null;
          kit: string;
        };
        ComputedFields: never;
        Insert: {
          content_item_id: string;
          display_order?: number;
          file_id: string;
          group_label?: string | null;
          kit: string;
        };
        Update: {
          content_item_id?: string;
          display_order?: number;
          file_id?: string;
          group_label?: string | null;
          kit?: string;
        };
        Relationships: [
          {
            foreignKeyName: "press_resource_files_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: true;
            referencedRelation: "content_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "press_resource_files_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: true;
            referencedRelation: "v_media_content";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "press_resource_files_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: true;
            referencedRelation: "v_media_coverage";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "press_resource_files_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: true;
            referencedRelation: "v_media_events";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "press_resource_files_content_item_id_fkey";
            columns: ["content_item_id"];
            isOneToOne: true;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "press_resource_files_file_id_fkey";
            columns: ["file_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "press_resource_files_file_id_fkey";
            columns: ["file_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["file_id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          full_name: string | null;
          id: string;
          mfa_enrolled: boolean;
          role: Database["public"]["Enums"]["app_role"] | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          full_name?: string | null;
          id: string;
          mfa_enrolled?: boolean;
          role?: Database["public"]["Enums"]["app_role"] | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          full_name?: string | null;
          id?: string;
          mfa_enrolled?: boolean;
          role?: Database["public"]["Enums"]["app_role"] | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      program_links: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          label: string | null;
          link_type: string;
          program_id: string;
          ref_id: string | null;
          updated_at: string;
          updated_by: string | null;
          url: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          label?: string | null;
          link_type: string;
          program_id: string;
          ref_id?: string | null;
          updated_at?: string;
          updated_by?: string | null;
          url?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          label?: string | null;
          link_type?: string;
          program_id?: string;
          ref_id?: string | null;
          updated_at?: string;
          updated_by?: string | null;
          url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "program_links_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "program_links_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "program_links_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "v_public_programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "program_links_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      program_milestones: {
        Row: {
          created_at: string;
          created_by: string | null;
          description: string | null;
          event_date: string | null;
          id: string;
          program_id: string;
          stage_key: string;
          state: Database["public"]["Enums"]["milestone_state"];
          status: Database["public"]["Enums"]["content_status"];
          title: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          event_date?: string | null;
          id?: string;
          program_id: string;
          stage_key: string;
          state?: Database["public"]["Enums"]["milestone_state"];
          status?: Database["public"]["Enums"]["content_status"];
          title?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          event_date?: string | null;
          id?: string;
          program_id?: string;
          stage_key?: string;
          state?: Database["public"]["Enums"]["milestone_state"];
          status?: Database["public"]["Enums"]["content_status"];
          title?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "program_milestones_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "program_milestones_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "program_milestones_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "v_public_programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "program_milestones_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      programs: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          current_stage_key: string | null;
          description: string | null;
          detail_sections: NonNullable<Json>;
          domain_metadata: NonNullable<Json>;
          featured: boolean;
          id: string;
          is_demo: boolean;
          is_visible: boolean;
          licensing_status: string | null;
          name: string;
          partnership_confirmed_at: string | null;
          partnership_confirmed_by: string | null;
          partnership_status:
            | Database["public"]["Enums"]["partnership_status"]
            | null;
          pipeline_id: string;
          platform_id: string;
          priority: number;
          product_type: string | null;
          program_type: string | null;
          scientific_domain: string[];
          show_in_public_lists: boolean;
          slug: string;
          status: Database["public"]["Enums"]["program_status"];
          status_content: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          current_stage_key?: string | null;
          description?: string | null;
          detail_sections?: NonNullable<Json>;
          domain_metadata?: NonNullable<Json>;
          featured?: boolean;
          id?: string;
          is_demo?: boolean;
          is_visible?: boolean;
          licensing_status?: string | null;
          name: string;
          partnership_confirmed_at?: string | null;
          partnership_confirmed_by?: string | null;
          partnership_status?:
            | Database["public"]["Enums"]["partnership_status"]
            | null;
          pipeline_id: string;
          platform_id: string;
          priority?: number;
          product_type?: string | null;
          program_type?: string | null;
          scientific_domain?: string[];
          show_in_public_lists?: boolean;
          slug: string;
          status?: Database["public"]["Enums"]["program_status"];
          status_content?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          current_stage_key?: string | null;
          description?: string | null;
          detail_sections?: NonNullable<Json>;
          domain_metadata?: NonNullable<Json>;
          featured?: boolean;
          id?: string;
          is_demo?: boolean;
          is_visible?: boolean;
          licensing_status?: string | null;
          name?: string;
          partnership_confirmed_at?: string | null;
          partnership_confirmed_by?: string | null;
          partnership_status?:
            | Database["public"]["Enums"]["partnership_status"]
            | null;
          pipeline_id?: string;
          platform_id?: string;
          priority?: number;
          product_type?: string | null;
          program_type?: string | null;
          scientific_domain?: string[];
          show_in_public_lists?: boolean;
          slug?: string;
          status?: Database["public"]["Enums"]["program_status"];
          status_content?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "programs_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "programs_partnership_confirmed_by_fkey";
            columns: ["partnership_confirmed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "programs_pipeline_id_fkey";
            columns: ["pipeline_id"];
            isOneToOne: false;
            referencedRelation: "pipelines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "programs_pipeline_id_fkey";
            columns: ["pipeline_id"];
            isOneToOne: false;
            referencedRelation: "v_public_pipelines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "programs_platform_id_fkey";
            columns: ["platform_id"];
            isOneToOne: false;
            referencedRelation: "platforms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "programs_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      publication_authors: {
        Row: {
          position: number;
          publication_id: string;
          researcher_id: string;
        };
        ComputedFields: never;
        Insert: {
          position: number;
          publication_id: string;
          researcher_id: string;
        };
        Update: {
          position?: number;
          publication_id?: string;
          researcher_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "publication_authors_publication_id_fkey";
            columns: ["publication_id"];
            isOneToOne: false;
            referencedRelation: "publications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publication_authors_publication_id_fkey";
            columns: ["publication_id"];
            isOneToOne: false;
            referencedRelation: "v_media_publications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publication_authors_publication_id_fkey";
            columns: ["publication_id"];
            isOneToOne: false;
            referencedRelation: "v_research_publications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publication_authors_researcher_id_fkey";
            columns: ["researcher_id"];
            isOneToOne: false;
            referencedRelation: "researchers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publication_authors_researcher_id_fkey";
            columns: ["researcher_id"];
            isOneToOne: false;
            referencedRelation: "v_research_researchers";
            referencedColumns: ["id"];
          },
        ];
      };
      publication_media_presentation: {
        Row: {
          created_at: string;
          created_by: string | null;
          featured: boolean;
          id: string;
          media_facing_summary: string | null;
          publication_id: string;
          related_media_asset_ids: string[];
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          featured?: boolean;
          id?: string;
          media_facing_summary?: string | null;
          publication_id: string;
          related_media_asset_ids?: string[];
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          featured?: boolean;
          id?: string;
          media_facing_summary?: string | null;
          publication_id?: string;
          related_media_asset_ids?: string[];
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "publication_media_presentation_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publication_media_presentation_publication_id_fkey";
            columns: ["publication_id"];
            isOneToOne: true;
            referencedRelation: "publications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publication_media_presentation_publication_id_fkey";
            columns: ["publication_id"];
            isOneToOne: true;
            referencedRelation: "v_media_publications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publication_media_presentation_publication_id_fkey";
            columns: ["publication_id"];
            isOneToOne: true;
            referencedRelation: "v_research_publications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publication_media_presentation_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      publications: {
        Row: {
          abstract: string | null;
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          department_id: string | null;
          display_order: number;
          doi: string | null;
          id: string;
          is_demo: boolean;
          laboratory_id: string | null;
          publication_type: Database["public"]["Enums"]["publication_type"];
          published_at: string | null;
          published_year: number;
          research_area_id: string | null;
          search_vector: unknown;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          title: string;
          updated_at: string;
          updated_by: string | null;
          url: string | null;
        };
        ComputedFields: never;
        Insert: {
          abstract?: string | null;
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          department_id?: string | null;
          display_order?: number;
          doi?: string | null;
          id?: string;
          is_demo?: boolean;
          laboratory_id?: string | null;
          publication_type?: Database["public"]["Enums"]["publication_type"];
          published_at?: string | null;
          published_year: number;
          research_area_id?: string | null;
          search_vector?: never;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          title: string;
          updated_at?: string;
          updated_by?: string | null;
          url?: string | null;
        };
        Update: {
          abstract?: string | null;
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          department_id?: string | null;
          display_order?: number;
          doi?: string | null;
          id?: string;
          is_demo?: boolean;
          laboratory_id?: string | null;
          publication_type?: Database["public"]["Enums"]["publication_type"];
          published_at?: string | null;
          published_year?: number;
          research_area_id?: string | null;
          search_vector?: never;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          title?: string;
          updated_at?: string;
          updated_by?: string | null;
          url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "publications_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publications_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publications_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publications_laboratory_id_fkey";
            columns: ["laboratory_id"];
            isOneToOne: false;
            referencedRelation: "laboratories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publications_laboratory_id_fkey";
            columns: ["laboratory_id"];
            isOneToOne: false;
            referencedRelation: "v_research_laboratories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publications_research_area_id_fkey";
            columns: ["research_area_id"];
            isOneToOne: false;
            referencedRelation: "research_areas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publications_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      publish_approvals: {
        Row: {
          approved_at: string | null;
          approved_by: string | null;
          content_id: string;
          content_type: string;
          created_at: string;
          id: string;
          notes: string | null;
          requested_by: string | null;
          required_scope: string | null;
          required_signoff_role: Database["public"]["Enums"]["app_role"] | null;
          status: Database["public"]["Enums"]["approval_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          approved_at?: string | null;
          approved_by?: string | null;
          content_id: string;
          content_type: string;
          created_at?: string;
          id?: string;
          notes?: string | null;
          requested_by?: string | null;
          required_scope?: string | null;
          required_signoff_role?:
            | Database["public"]["Enums"]["app_role"]
            | null;
          status?: Database["public"]["Enums"]["approval_status"];
          updated_at?: string;
        };
        Update: {
          approved_at?: string | null;
          approved_by?: string | null;
          content_id?: string;
          content_type?: string;
          created_at?: string;
          id?: string;
          notes?: string | null;
          requested_by?: string | null;
          required_scope?: string | null;
          required_signoff_role?:
            | Database["public"]["Enums"]["app_role"]
            | null;
          status?: Database["public"]["Enums"]["approval_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "publish_approvals_approved_by_fkey";
            columns: ["approved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publish_approvals_requested_by_fkey";
            columns: ["requested_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      rate_limits: {
        Row: {
          bucket: string;
          count: number;
          window_start: string;
        };
        ComputedFields: never;
        Insert: {
          bucket: string;
          count?: number;
          window_start: string;
        };
        Update: {
          bucket?: string;
          count?: number;
          window_start?: string;
        };
        Relationships: [];
      };
      research_areas: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          department_id: string;
          description: string | null;
          display_order: number;
          id: string;
          is_demo: boolean;
          name: string;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          department_id: string;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          name: string;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          department_id?: string;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          name?: string;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "research_areas_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_areas_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_areas_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_areas_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      research_hub_content: {
        Row: {
          archived_at: string | null;
          content: NonNullable<Json>;
          created_at: string;
          created_by: string | null;
          display_order: number;
          featured_department_ids: string[];
          featured_institute_id: string | null;
          featured_laboratory_ids: string[];
          featured_program_ids: string[];
          featured_project_ids: string[];
          featured_publication_ids: string[];
          featured_researcher_ids: string[];
          id: string;
          impact_config: NonNullable<Json>;
          is_visible: boolean;
          section_key: Database["public"]["Enums"]["research_hub_section"];
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          content?: NonNullable<Json>;
          created_at?: string;
          created_by?: string | null;
          display_order?: number;
          featured_department_ids?: string[];
          featured_institute_id?: string | null;
          featured_laboratory_ids?: string[];
          featured_program_ids?: string[];
          featured_project_ids?: string[];
          featured_publication_ids?: string[];
          featured_researcher_ids?: string[];
          id?: string;
          impact_config?: NonNullable<Json>;
          is_visible?: boolean;
          section_key: Database["public"]["Enums"]["research_hub_section"];
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          content?: NonNullable<Json>;
          created_at?: string;
          created_by?: string | null;
          display_order?: number;
          featured_department_ids?: string[];
          featured_institute_id?: string | null;
          featured_laboratory_ids?: string[];
          featured_program_ids?: string[];
          featured_project_ids?: string[];
          featured_publication_ids?: string[];
          featured_researcher_ids?: string[];
          id?: string;
          impact_config?: NonNullable<Json>;
          is_visible?: boolean;
          section_key?: Database["public"]["Enums"]["research_hub_section"];
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "research_hub_content_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_hub_content_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      research_programs: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          department_id: string;
          display_order: number;
          featured: boolean;
          id: string;
          is_demo: boolean;
          name: string;
          objectives: string[];
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          summary: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          department_id: string;
          display_order?: number;
          featured?: boolean;
          id?: string;
          is_demo?: boolean;
          name: string;
          objectives?: string[];
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          department_id?: string;
          display_order?: number;
          featured?: boolean;
          id?: string;
          is_demo?: boolean;
          name?: string;
          objectives?: string[];
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "research_programs_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_programs_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_programs_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_programs_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      research_projects: {
        Row: {
          archived_at: string | null;
          collaborative: boolean;
          completed_on: string | null;
          created_at: string;
          created_by: string | null;
          department_id: string;
          display_order: number;
          flagship: boolean;
          id: string;
          is_demo: boolean;
          laboratory_id: string | null;
          name: string;
          program_id: string | null;
          slug: string;
          started_on: string | null;
          state: Database["public"]["Enums"]["research_project_state"];
          status: Database["public"]["Enums"]["content_status"];
          summary: string | null;
          translational: boolean;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          collaborative?: boolean;
          completed_on?: string | null;
          created_at?: string;
          created_by?: string | null;
          department_id: string;
          display_order?: number;
          flagship?: boolean;
          id?: string;
          is_demo?: boolean;
          laboratory_id?: string | null;
          name: string;
          program_id?: string | null;
          slug: string;
          started_on?: string | null;
          state?: Database["public"]["Enums"]["research_project_state"];
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string | null;
          translational?: boolean;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          collaborative?: boolean;
          completed_on?: string | null;
          created_at?: string;
          created_by?: string | null;
          department_id?: string;
          display_order?: number;
          flagship?: boolean;
          id?: string;
          is_demo?: boolean;
          laboratory_id?: string | null;
          name?: string;
          program_id?: string | null;
          slug?: string;
          started_on?: string | null;
          state?: Database["public"]["Enums"]["research_project_state"];
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string | null;
          translational?: boolean;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "research_projects_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_projects_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_projects_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_projects_laboratory_id_fkey";
            columns: ["laboratory_id"];
            isOneToOne: false;
            referencedRelation: "laboratories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_projects_laboratory_id_fkey";
            columns: ["laboratory_id"];
            isOneToOne: false;
            referencedRelation: "v_research_laboratories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_projects_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "research_programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_projects_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "v_research_programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_projects_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      research_technologies: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          department_id: string | null;
          display_order: number;
          id: string;
          is_demo: boolean;
          name: string;
          platform_id: string | null;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          summary: string | null;
          technology_type: Database["public"]["Enums"]["research_technology_type"];
          updated_at: string;
          updated_by: string | null;
          url: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          department_id?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          name: string;
          platform_id?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string | null;
          technology_type?: Database["public"]["Enums"]["research_technology_type"];
          updated_at?: string;
          updated_by?: string | null;
          url?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          department_id?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          name?: string;
          platform_id?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string | null;
          technology_type?: Database["public"]["Enums"]["research_technology_type"];
          updated_at?: string;
          updated_by?: string | null;
          url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "research_technologies_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_technologies_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_technologies_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_technologies_platform_id_fkey";
            columns: ["platform_id"];
            isOneToOne: false;
            referencedRelation: "platforms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_technologies_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      researchers: {
        Row: {
          archived_at: string | null;
          bio: string | null;
          consent_public: boolean;
          created_at: string;
          created_by: string | null;
          department_id: string | null;
          display_order: number;
          external_links: NonNullable<Json>;
          id: string;
          is_demo: boolean;
          laboratory_id: string | null;
          name: string;
          orcid: string | null;
          researcher_kind: Database["public"]["Enums"]["researcher_kind"];
          role_title: string | null;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          bio?: string | null;
          consent_public?: boolean;
          created_at?: string;
          created_by?: string | null;
          department_id?: string | null;
          display_order?: number;
          external_links?: NonNullable<Json>;
          id?: string;
          is_demo?: boolean;
          laboratory_id?: string | null;
          name: string;
          orcid?: string | null;
          researcher_kind?: Database["public"]["Enums"]["researcher_kind"];
          role_title?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          bio?: string | null;
          consent_public?: boolean;
          created_at?: string;
          created_by?: string | null;
          department_id?: string | null;
          display_order?: number;
          external_links?: NonNullable<Json>;
          id?: string;
          is_demo?: boolean;
          laboratory_id?: string | null;
          name?: string;
          orcid?: string | null;
          researcher_kind?: Database["public"]["Enums"]["researcher_kind"];
          role_title?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "researchers_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "researchers_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "researchers_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "researchers_laboratory_id_fkey";
            columns: ["laboratory_id"];
            isOneToOne: false;
            referencedRelation: "laboratories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "researchers_laboratory_id_fkey";
            columns: ["laboratory_id"];
            isOneToOne: false;
            referencedRelation: "v_research_laboratories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "researchers_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      routes_registry: {
        Row: {
          created_at: string;
          is_active: boolean;
          label: string;
          route: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          is_active?: boolean;
          label: string;
          route: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          is_active?: boolean;
          label?: string;
          route?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      safs_development_handoffs: {
        Row: {
          approved_at: string | null;
          approved_by: string | null;
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          handoff_route: string;
          id: string;
          is_demo: boolean;
          receiving_entity: string | null;
          source_project_id: string;
          status: Database["public"]["Enums"]["content_status"];
          summary: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          approved_at?: string | null;
          approved_by?: string | null;
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          handoff_route: string;
          id?: string;
          is_demo?: boolean;
          receiving_entity?: string | null;
          source_project_id: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          approved_at?: string | null;
          approved_by?: string | null;
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          handoff_route?: string;
          id?: string;
          is_demo?: boolean;
          receiving_entity?: string | null;
          source_project_id?: string;
          status?: Database["public"]["Enums"]["content_status"];
          summary?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "safs_development_handoffs_approved_by_fkey";
            columns: ["approved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "safs_development_handoffs_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "safs_development_handoffs_source_project_id_fkey";
            columns: ["source_project_id"];
            isOneToOne: false;
            referencedRelation: "research_projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "safs_development_handoffs_source_project_id_fkey";
            columns: ["source_project_id"];
            isOneToOne: false;
            referencedRelation: "v_research_projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "safs_development_handoffs_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      safs_lifecycle_stages: {
        Row: {
          archived_at: string | null;
          description: string | null;
          id: string;
          is_demo: boolean;
          key: string;
          label: string;
          lane: string;
          loops_to_rd: boolean;
          position: number;
          status: Database["public"]["Enums"]["content_status"];
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          description?: string | null;
          id?: string;
          is_demo?: boolean;
          key: string;
          label: string;
          lane?: string;
          loops_to_rd?: boolean;
          position: number;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Update: {
          archived_at?: string | null;
          description?: string | null;
          id?: string;
          is_demo?: boolean;
          key?: string;
          label?: string;
          lane?: string;
          loops_to_rd?: boolean;
          position?: number;
          status?: Database["public"]["Enums"]["content_status"];
        };
        Relationships: [];
      };
      safs_portfolio_categories: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          display_order: number;
          id: string;
          is_demo: boolean;
          name: string;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          name: string;
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          name?: string;
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "safs_portfolio_categories_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "safs_portfolio_categories_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      safs_products: {
        Row: {
          archived_at: string | null;
          category_id: string | null;
          commercial_confirmed_at: string | null;
          confirmed_stage: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          id: string;
          is_demo: boolean;
          name: string;
          slug: string;
          stage_confirmed_at: string | null;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          category_id?: string | null;
          commercial_confirmed_at?: string | null;
          confirmed_stage?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          is_demo?: boolean;
          name: string;
          slug: string;
          stage_confirmed_at?: string | null;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          category_id?: string | null;
          commercial_confirmed_at?: string | null;
          confirmed_stage?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          is_demo?: boolean;
          name?: string;
          slug?: string;
          stage_confirmed_at?: string | null;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "safs_products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "safs_portfolio_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "safs_products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "v_public_safs_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "safs_products_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "safs_products_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      safs_topics: {
        Row: {
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          display_order: number;
          id: string;
          is_demo: boolean;
          label: string;
          section_key: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          label: string;
          section_key: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          label?: string;
          section_key?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "safs_topics_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "safs_topics_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      scientific_resources: {
        Row: {
          access_level: Database["public"]["Enums"]["resource_access_level"];
          archived_at: string | null;
          created_at: string;
          created_by: string | null;
          department_id: string | null;
          description: string | null;
          display_order: number;
          id: string;
          is_demo: boolean;
          license: string | null;
          name: string;
          program_id: string | null;
          project_id: string | null;
          resource_type: Database["public"]["Enums"]["scientific_resource_type"];
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          updated_at: string;
          updated_by: string | null;
          url: string | null;
        };
        ComputedFields: never;
        Insert: {
          access_level?: Database["public"]["Enums"]["resource_access_level"];
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          department_id?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          license?: string | null;
          name: string;
          program_id?: string | null;
          project_id?: string | null;
          resource_type?: Database["public"]["Enums"]["scientific_resource_type"];
          slug: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
          url?: string | null;
        };
        Update: {
          access_level?: Database["public"]["Enums"]["resource_access_level"];
          archived_at?: string | null;
          created_at?: string;
          created_by?: string | null;
          department_id?: string | null;
          description?: string | null;
          display_order?: number;
          id?: string;
          is_demo?: boolean;
          license?: string | null;
          name?: string;
          program_id?: string | null;
          project_id?: string | null;
          resource_type?: Database["public"]["Enums"]["scientific_resource_type"];
          slug?: string;
          status?: Database["public"]["Enums"]["content_status"];
          updated_at?: string;
          updated_by?: string | null;
          url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "scientific_resources_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scientific_resources_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scientific_resources_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scientific_resources_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "research_programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scientific_resources_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "v_research_programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scientific_resources_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "research_projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scientific_resources_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "v_research_projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scientific_resources_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      seo_meta: {
        Row: {
          canonical_path: string | null;
          content_id: string;
          content_type: string;
          created_at: string;
          created_by: string | null;
          description: string | null;
          id: string;
          json_ld: Json | null;
          noindex: boolean;
          og_image_id: string | null;
          structured_data_reviewed: boolean;
          title: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          canonical_path?: string | null;
          content_id: string;
          content_type: string;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          json_ld?: Json | null;
          noindex?: boolean;
          og_image_id?: string | null;
          structured_data_reviewed?: boolean;
          title?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          canonical_path?: string | null;
          content_id?: string;
          content_type?: string;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          json_ld?: Json | null;
          noindex?: boolean;
          og_image_id?: string | null;
          structured_data_reviewed?: boolean;
          title?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "seo_meta_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "seo_meta_og_image_id_fkey";
            columns: ["og_image_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "seo_meta_og_image_id_fkey";
            columns: ["og_image_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["file_id"];
          },
          {
            foreignKeyName: "seo_meta_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      mv_research_impact: {
        Row: {
          metric: string | null;
          value: number | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      v_media_content: {
        Row: {
          authors: Json | null;
          body: Json | null;
          canonical_url: string | null;
          category_name: string | null;
          category_slug: string | null;
          content_type: Database["public"]["Enums"]["content_type"];
          excerpt: string | null;
          featured: boolean;
          hero_alt: string | null;
          hero_bucket: string | null;
          hero_path: string | null;
          id: string;
          published_at: string | null;
          scheduled_for: string | null;
          seo_description: string | null;
          seo_title: string | null;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          tags: string[];
          thumbnail_alt: string | null;
          thumbnail_bucket: string | null;
          thumbnail_path: string | null;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [];
      };
      v_media_coverage: {
        Row: {
          coverage_type: Database["public"]["Enums"]["coverage_type"];
          excerpt: string | null;
          external_url: string;
          id: string;
          publication_name: string;
          published_at: string | null;
          related_topic: string | null;
          slug: string;
          source: string;
          summary: string | null;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [];
      };
      v_media_events: {
        Row: {
          ends_at: string | null;
          event_status: Database["public"]["Enums"]["event_status"];
          event_type: string;
          excerpt: string | null;
          id: string;
          location: string | null;
          organizer: string | null;
          published_at: string | null;
          recording_url: string | null;
          registration_url: string | null;
          slides_resources_url: string | null;
          slug: string;
          speakers: NonNullable<Json>;
          starts_at: string;
          tags: string[];
          timezone: string | null;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [];
      };
      v_media_press_resources: {
        Row: {
          alt_text: string | null;
          bucket: string;
          display_order: number;
          excerpt: string | null;
          featured: boolean;
          file_id: string;
          file_name: string;
          group_label: string | null;
          id: string;
          kit: string;
          mime_type: string;
          path: string;
          published_at: string | null;
          size_bytes: number;
          slug: string;
          title: string;
        };
        ComputedFields: never;
        Relationships: [];
      };
      v_media_publications: {
        Row: {
          abstract: string | null;
          authors: Json | null;
          department_id: string | null;
          department_name: string | null;
          department_slug: string | null;
          doi: string | null;
          featured: boolean | null;
          id: string;
          laboratory_name: string | null;
          media_facing_summary: string | null;
          presentation_id: string | null;
          publication_type: Database["public"]["Enums"]["publication_type"];
          published_at: string | null;
          published_year: number;
          related_media_asset_ids: string[] | null;
          research_area_name: string | null;
          slug: string;
          title: string;
          updated_at: string;
          url: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "publications_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publications_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
        ];
      };
      v_media_relations: {
        Row: {
          content_item_id: string | null;
          name: string | null;
          route: string | null;
          slug: string | null;
          target_id: string | null;
          target_type: Database["public"]["Enums"]["relation_target"] | null;
        };
        ComputedFields: never;
        Relationships: [];
      };
      v_public_branch_nav: {
        Row: {
          branch_id: string;
          branch_slug: string;
          display_order: number;
          group_label: string | null;
          id: string;
          label: string;
          route: string;
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "branch_nav_items_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "branches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branch_nav_items_branch_id_fkey";
            columns: ["branch_id"];
            isOneToOne: false;
            referencedRelation: "v_public_branches";
            referencedColumns: ["id"];
          },
        ];
      };
      v_public_branches: {
        Row: {
          category_description: string | null;
          category_display_order: number;
          category_id: string | null;
          category_name: string;
          category_slug: string;
          category_tagline: string | null;
          cta_label: string | null;
          destination_type: Database["public"]["Enums"]["branch_destination"];
          display_order: number;
          entity_type: Database["public"]["Enums"]["branch_entity_type"];
          external_url: string | null;
          featured: boolean;
          id: string;
          internal_route: string | null;
          key_focus: string[];
          launch_behavior: Database["public"]["Enums"]["launch_behavior"];
          launch_date: string | null;
          launch_status: Database["public"]["Enums"]["branch_launch_status"];
          logo_alt: string | null;
          logo_bucket: string | null;
          logo_id: string | null;
          logo_path: string | null;
          name: string;
          short_description: string | null;
          short_name: string | null;
          slug: string;
          status: Database["public"]["Enums"]["content_status"];
          tagline: string | null;
          thumbnail_alt: string | null;
          thumbnail_bucket: string | null;
          thumbnail_id: string | null;
          thumbnail_path: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "branches_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "branch_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branches_logo_id_fkey";
            columns: ["logo_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branches_logo_id_fkey";
            columns: ["logo_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["file_id"];
          },
          {
            foreignKeyName: "branches_thumbnail_id_fkey";
            columns: ["thumbnail_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "branches_thumbnail_id_fkey";
            columns: ["thumbnail_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["file_id"];
          },
        ];
      };
      v_public_iaist_lifecycle: {
        Row: {
          id: string;
          key: string;
          label: string;
          line_id: string | null;
          line_slug: string;
          loops_to_rd: boolean;
          position: number;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "iaist_lifecycle_stages_line_id_fkey";
            columns: ["line_id"];
            isOneToOne: false;
            referencedRelation: "iaist_product_lines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "iaist_lifecycle_stages_line_id_fkey";
            columns: ["line_id"];
            isOneToOne: false;
            referencedRelation: "v_public_iaist_lines";
            referencedColumns: ["id"];
          },
        ];
      };
      v_public_iaist_lines: {
        Row: {
          description: string | null;
          display_order: number;
          id: string;
          is_baseline: boolean;
          name: string;
          origin_label: string | null;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          display_order?: number | null;
          id?: string | null;
          is_baseline?: boolean | null;
          name?: string | null;
          origin_label?: string | null;
          slug?: string | null;
        };
        Update: {
          description?: string | null;
          display_order?: number | null;
          id?: string | null;
          is_baseline?: boolean | null;
          name?: string | null;
          origin_label?: string | null;
          slug?: string | null;
        };
        Relationships: [];
      };
      v_public_iaist_org_units: {
        Row: {
          description: string | null;
          display_order: number;
          id: string;
          name: string;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          display_order?: number | null;
          id?: string | null;
          name?: string | null;
          slug?: string | null;
        };
        Update: {
          description?: string | null;
          display_order?: number | null;
          id?: string | null;
          name?: string | null;
          slug?: string | null;
        };
        Relationships: [];
      };
      v_public_iaist_products: {
        Row: {
          availability: string | null;
          confirmed_stage: string | null;
          handoff_slug: string | null;
          handoff_title: string | null;
          id: string;
          line_name: string;
          line_slug: string;
          name: string;
          slug: string;
          summary: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [];
      };
      v_public_iaist_topics: {
        Row: {
          description: string | null;
          display_order: number;
          id: string;
          label: string;
          section_key: string;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          display_order?: number | null;
          id?: string | null;
          label?: string | null;
          section_key?: string | null;
        };
        Update: {
          description?: string | null;
          display_order?: number | null;
          id?: string | null;
          label?: string | null;
          section_key?: string | null;
        };
        Relationships: [];
      };
      v_public_pharma_assets: {
        Row: {
          confirmed_stage: string | null;
          display_order: number;
          featured: boolean;
          id: string;
          indication: string | null;
          modality: string | null;
          name: string;
          program_name: string | null;
          provenance: string;
          slug: string;
          target: string | null;
          therapeutic_area: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          confirmed_stage?: string | null;
          display_order?: number | null;
          featured?: boolean | null;
          id?: string | null;
          indication?: string | null;
          modality?: string | null;
          name?: string | null;
          program_name?: string | null;
          provenance?: string | null;
          slug?: string | null;
          target?: string | null;
          therapeutic_area?: string | null;
          updated_at?: string | null;
        };
        Update: {
          confirmed_stage?: string | null;
          display_order?: number | null;
          featured?: boolean | null;
          id?: string | null;
          indication?: string | null;
          modality?: string | null;
          name?: string | null;
          program_name?: string | null;
          provenance?: string | null;
          slug?: string | null;
          target?: string | null;
          therapeutic_area?: string | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      v_public_pharma_departments: {
        Row: {
          description: string | null;
          display_order: number;
          id: string;
          is_independent_function: boolean;
          name: string;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          display_order?: number | null;
          id?: string | null;
          is_independent_function?: boolean | null;
          name?: string | null;
          slug?: string | null;
        };
        Update: {
          description?: string | null;
          display_order?: number | null;
          id?: string | null;
          is_independent_function?: boolean | null;
          name?: string | null;
          slug?: string | null;
        };
        Relationships: [];
      };
      v_public_pharma_lifecycle: {
        Row: {
          asset_count: number | null;
          description: string | null;
          id: string;
          key: string;
          label: string;
          lane: string;
          loops_to_rd: boolean;
          maps_to_stage: string | null;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          asset_count?: never;
          description?: string | null;
          id?: string | null;
          key?: string | null;
          label?: string | null;
          lane?: string | null;
          loops_to_rd?: boolean | null;
          maps_to_stage?: string | null;
          position?: number | null;
        };
        Update: {
          asset_count?: never;
          description?: string | null;
          id?: string | null;
          key?: string | null;
          label?: string | null;
          lane?: string | null;
          loops_to_rd?: boolean | null;
          maps_to_stage?: string | null;
          position?: number | null;
        };
        Relationships: [];
      };
      v_public_pharma_products: {
        Row: {
          asset_slug: string;
          commercial_confirmed_at: string | null;
          confirmed_stage: string | null;
          development_history: string | null;
          id: string;
          indication: string | null;
          name: string;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [];
      };
      v_public_pharma_topics: {
        Row: {
          description: string | null;
          display_order: number;
          id: string;
          label: string;
          section_key: string;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          display_order?: number | null;
          id?: string | null;
          label?: string | null;
          section_key?: string | null;
        };
        Update: {
          description?: string | null;
          display_order?: number | null;
          id?: string | null;
          label?: string | null;
          section_key?: string | null;
        };
        Relationships: [];
      };
      v_public_pipelines: {
        Row: {
          description: string | null;
          display_order: number;
          domain: string | null;
          domain_slug: string | null;
          end_product_type: string | null;
          featured: boolean;
          hero_image_id: string | null;
          id: string;
          name: string;
          pipeline_type: string | null;
          platform_display_order: number;
          platform_id: string;
          platform_name: string;
          platform_slug: string;
          slug: string;
          stage_template_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "pipelines_hero_image_id_fkey";
            columns: ["hero_image_id"];
            isOneToOne: false;
            referencedRelation: "media_assets";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pipelines_hero_image_id_fkey";
            columns: ["hero_image_id"];
            isOneToOne: false;
            referencedRelation: "v_media_press_resources";
            referencedColumns: ["file_id"];
          },
          {
            foreignKeyName: "pipelines_platform_id_fkey";
            columns: ["platform_id"];
            isOneToOne: false;
            referencedRelation: "platforms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pipelines_stage_template_id_fkey";
            columns: ["stage_template_id"];
            isOneToOne: false;
            referencedRelation: "pipeline_stage_templates";
            referencedColumns: ["id"];
          },
        ];
      };
      v_public_programs: {
        Row: {
          current_stage_key: string | null;
          current_stage_label: string | null;
          current_stage_position: number | null;
          description: string | null;
          detail_sections: NonNullable<Json>;
          domain: string | null;
          domain_metadata: NonNullable<Json>;
          domain_slug: string | null;
          featured: boolean;
          id: string;
          licensing_status: string | null;
          name: string;
          partnership_status:
            | Database["public"]["Enums"]["partnership_status"]
            | null;
          pipeline_id: string;
          pipeline_name: string;
          pipeline_slug: string;
          platform_id: string;
          platform_name: string;
          platform_slug: string;
          priority: number;
          product_type: string | null;
          program_type: string | null;
          scientific_domain: string[];
          slug: string;
          stage_filter_group: string | null;
          stage_is_advanced: boolean | null;
          status: Database["public"]["Enums"]["program_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "programs_pipeline_id_fkey";
            columns: ["pipeline_id"];
            isOneToOne: false;
            referencedRelation: "pipelines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "programs_pipeline_id_fkey";
            columns: ["pipeline_id"];
            isOneToOne: false;
            referencedRelation: "v_public_pipelines";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "programs_platform_id_fkey";
            columns: ["platform_id"];
            isOneToOne: false;
            referencedRelation: "platforms";
            referencedColumns: ["id"];
          },
        ];
      };
      v_public_safs_categories: {
        Row: {
          description: string | null;
          display_order: number;
          id: string;
          name: string;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          display_order?: number | null;
          id?: string | null;
          name?: string | null;
          slug?: string | null;
        };
        Update: {
          description?: string | null;
          display_order?: number | null;
          id?: string | null;
          name?: string | null;
          slug?: string | null;
        };
        Relationships: [];
      };
      v_public_safs_lifecycle: {
        Row: {
          description: string | null;
          id: string;
          key: string;
          label: string;
          lane: string;
          loops_to_rd: boolean;
          position: number;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          id?: string | null;
          key?: string | null;
          label?: string | null;
          lane?: string | null;
          loops_to_rd?: boolean | null;
          position?: number | null;
        };
        Update: {
          description?: string | null;
          id?: string | null;
          key?: string | null;
          label?: string | null;
          lane?: string | null;
          loops_to_rd?: boolean | null;
          position?: number | null;
        };
        Relationships: [];
      };
      v_public_safs_products: {
        Row: {
          category_name: string | null;
          category_slug: string | null;
          commercial_confirmed_at: string | null;
          confirmed_stage: string | null;
          description: string | null;
          id: string;
          name: string;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [];
      };
      v_public_safs_topics: {
        Row: {
          description: string | null;
          display_order: number;
          id: string;
          label: string;
          section_key: string;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          display_order?: number | null;
          id?: string | null;
          label?: string | null;
          section_key?: string | null;
        };
        Update: {
          description?: string | null;
          display_order?: number | null;
          id?: string | null;
          label?: string | null;
          section_key?: string | null;
        };
        Relationships: [];
      };
      v_research_departments: {
        Row: {
          acronym: string | null;
          display_order: number;
          id: string;
          infrastructure: string | null;
          laboratory_count: number | null;
          laboratory_names: string[] | null;
          name: string;
          overview: string | null;
          program_count: number | null;
          publication_count: number | null;
          research_areas: string[] | null;
          research_strategy: string | null;
          research_vision: string | null;
          researcher_count: number | null;
          scientific_domains: string[];
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          acronym?: string | null;
          display_order?: number | null;
          id?: string | null;
          infrastructure?: string | null;
          laboratory_count?: never;
          laboratory_names?: never;
          name?: string | null;
          overview?: string | null;
          program_count?: never;
          publication_count?: never;
          research_areas?: never;
          research_strategy?: string | null;
          research_vision?: string | null;
          researcher_count?: never;
          scientific_domains?: string[] | null;
          slug?: string | null;
          updated_at?: string | null;
        };
        Update: {
          acronym?: string | null;
          display_order?: number | null;
          id?: string | null;
          infrastructure?: string | null;
          laboratory_count?: never;
          laboratory_names?: never;
          name?: string | null;
          overview?: string | null;
          program_count?: never;
          publication_count?: never;
          research_areas?: never;
          research_strategy?: string | null;
          research_vision?: string | null;
          researcher_count?: never;
          scientific_domains?: string[] | null;
          slug?: string | null;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      v_research_ip: {
        Row: {
          department_id: string | null;
          department_name: string | null;
          display_order: number;
          filed_on: string | null;
          granted_on: string | null;
          id: string;
          ip_type: Database["public"]["Enums"]["ip_type"];
          published_at: string | null;
          slug: string;
          summary: string | null;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "patents_ip_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "patents_ip_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
        ];
      };
      v_research_laboratories: {
        Row: {
          capabilities: string[];
          department_id: string;
          department_name: string;
          department_slug: string;
          display_order: number;
          domain_group: string | null;
          id: string;
          name: string;
          overview: string | null;
          platforms: Json | null;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "laboratories_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "laboratories_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
        ];
      };
      v_research_partnerships: {
        Row: {
          country: string | null;
          department_id: string | null;
          department_name: string | null;
          display_order: number;
          id: string;
          name: string;
          partner_type: Database["public"]["Enums"]["partner_type"];
          slug: string;
          summary: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "partnerships_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "partnerships_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
        ];
      };
      v_research_programs: {
        Row: {
          department_id: string;
          department_name: string;
          department_slug: string;
          display_order: number;
          featured: boolean;
          id: string;
          name: string;
          objectives: string[];
          project_count: number | null;
          slug: string;
          summary: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "research_programs_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_programs_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
        ];
      };
      v_research_projects: {
        Row: {
          collaborative: boolean;
          completed_on: string | null;
          department_id: string;
          department_name: string;
          department_slug: string;
          display_order: number;
          flagship: boolean;
          id: string;
          laboratory_id: string | null;
          laboratory_name: string | null;
          laboratory_slug: string | null;
          name: string;
          program_id: string | null;
          program_name: string | null;
          program_slug: string | null;
          slug: string;
          started_on: string | null;
          state: Database["public"]["Enums"]["research_project_state"];
          summary: string | null;
          translational: boolean;
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "research_projects_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_projects_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_projects_laboratory_id_fkey";
            columns: ["laboratory_id"];
            isOneToOne: false;
            referencedRelation: "laboratories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_projects_laboratory_id_fkey";
            columns: ["laboratory_id"];
            isOneToOne: false;
            referencedRelation: "v_research_laboratories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_projects_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "research_programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_projects_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "v_research_programs";
            referencedColumns: ["id"];
          },
        ];
      };
      v_research_publications: {
        Row: {
          abstract: string | null;
          author_slugs: string[] | null;
          authors: string[] | null;
          department_id: string | null;
          department_name: string | null;
          department_slug: string | null;
          display_order: number;
          doi: string | null;
          id: string;
          laboratory_id: string | null;
          laboratory_name: string | null;
          laboratory_slug: string | null;
          publication_type: Database["public"]["Enums"]["publication_type"];
          published_at: string | null;
          published_year: number;
          research_area_id: string | null;
          research_area_name: string | null;
          search_vector: unknown;
          slug: string;
          title: string;
          updated_at: string;
          url: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "publications_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publications_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publications_laboratory_id_fkey";
            columns: ["laboratory_id"];
            isOneToOne: false;
            referencedRelation: "laboratories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publications_laboratory_id_fkey";
            columns: ["laboratory_id"];
            isOneToOne: false;
            referencedRelation: "v_research_laboratories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publications_research_area_id_fkey";
            columns: ["research_area_id"];
            isOneToOne: false;
            referencedRelation: "research_areas";
            referencedColumns: ["id"];
          },
        ];
      };
      v_research_researchers: {
        Row: {
          bio: string | null;
          department_id: string | null;
          department_name: string | null;
          department_slug: string | null;
          display_order: number;
          external_links: NonNullable<Json>;
          id: string;
          laboratory_id: string | null;
          laboratory_name: string | null;
          name: string;
          orcid: string | null;
          researcher_kind: Database["public"]["Enums"]["researcher_kind"];
          role_title: string | null;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "researchers_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "researchers_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "researchers_laboratory_id_fkey";
            columns: ["laboratory_id"];
            isOneToOne: false;
            referencedRelation: "laboratories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "researchers_laboratory_id_fkey";
            columns: ["laboratory_id"];
            isOneToOne: false;
            referencedRelation: "v_research_laboratories";
            referencedColumns: ["id"];
          },
        ];
      };
      v_research_resources: {
        Row: {
          access_level: Database["public"]["Enums"]["resource_access_level"];
          department_id: string | null;
          department_name: string | null;
          description: string | null;
          display_order: number;
          id: string;
          license: string | null;
          name: string;
          program_id: string | null;
          program_name: string | null;
          project_id: string | null;
          project_name: string | null;
          resource_type: Database["public"]["Enums"]["scientific_resource_type"];
          slug: string;
          updated_at: string;
          url: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "scientific_resources_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scientific_resources_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scientific_resources_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "research_programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scientific_resources_program_id_fkey";
            columns: ["program_id"];
            isOneToOne: false;
            referencedRelation: "v_research_programs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scientific_resources_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "research_projects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "scientific_resources_project_id_fkey";
            columns: ["project_id"];
            isOneToOne: false;
            referencedRelation: "v_research_projects";
            referencedColumns: ["id"];
          },
        ];
      };
      v_research_technologies: {
        Row: {
          department_id: string | null;
          department_name: string | null;
          display_order: number;
          id: string;
          name: string;
          platform_id: string | null;
          platform_name: string | null;
          platform_slug: string | null;
          slug: string;
          summary: string | null;
          technology_type: Database["public"]["Enums"]["research_technology_type"];
          updated_at: string;
          url: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "research_technologies_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_technologies_department_id_fkey";
            columns: ["department_id"];
            isOneToOne: false;
            referencedRelation: "v_research_departments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "research_technologies_platform_id_fkey";
            columns: ["platform_id"];
            isOneToOne: false;
            referencedRelation: "platforms";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      consume_rate_limit: {
        Args: { p_bucket: string; p_limit: number; p_window_seconds: number };
        Returns: boolean;
      };
      current_app_role: {
        Args: Record<PropertyKey, never>;
        Returns: Database["public"]["Enums"]["app_role"];
      };
      custom_access_token_hook: { Args: { event: Json }; Returns: Json };
      flip_media_event_status: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      has_approved_signoff: {
        Args: {
          p_content_id: string;
          p_content_type: string;
          p_role: Database["public"]["Enums"]["app_role"];
        };
        Returns: boolean;
      };
      has_role: { Args: { required: string }; Returns: boolean };
      increment_branch_event: {
        Args: { p_branch_id: string; p_event: string };
        Returns: undefined;
      };
      increment_content_view: {
        Args: { p_content_item_id: string };
        Returns: undefined;
      };
      increment_platform_view: { Args: { p_slug: string }; Returns: undefined };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_privileged: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_reviewer: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_service_role: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      media_relation_target_published: {
        Args: {
          p_target_id: string;
          p_target_type: Database["public"]["Enums"]["relation_target"];
        };
        Returns: boolean;
      };
      move_pipeline_stage: {
        Args: { p_direction: string; p_stage_id: string };
        Returns: undefined;
      };
      public_pipeline_summary: {
        Args: Record<PropertyKey, never>;
        Returns: {
          active_count: number;
          advanced_count: number;
          display_order: number;
          domain: string;
          domain_slug: string;
          end_product_type: string;
          pipeline_id: string;
          pipeline_name: string;
          pipeline_slug: string;
          platform_display_order: number;
          platform_id: string;
          platform_name: string;
          platform_slug: string;
          program_count: number;
          progress_position: number;
          updated_at: string;
        }[];
      };
      publish_scheduled_media: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      purge_newsletter_subscribers: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      refresh_research_impact: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      reorder_pipeline_stages: {
        Args: { p_stage_ids: string[]; p_template_id: string };
        Returns: undefined;
      };
      search_media: {
        Args: {
          p_author?: string;
          p_branch?: string;
          p_domain?: string;
          p_pipeline?: string;
          p_platform?: string;
          p_program?: string;
          p_q?: string;
          p_topic?: string;
          p_type?: string;
          p_year?: number;
        };
        Returns: {
          category_name: string;
          category_slug: string;
          content_type: string;
          excerpt: string;
          external_url: string;
          id: string;
          kind: string;
          publication_name: string;
          published_at: string;
          route: string;
          slug: string;
          source: string;
          thumbnail_alt: string;
          thumbnail_bucket: string;
          thumbnail_path: string;
          title: string;
          year: number;
        }[];
      };
      search_platforms: {
        Args: {
          p_category?: string;
          p_featured?: boolean;
          p_q?: string;
          p_type?: Database["public"]["Enums"]["platform_type"];
        };
        Returns: {
          acronym: string;
          category_slug: string;
          display_order: number;
          featured: boolean;
          id: string;
          name: string;
          platform_type: Database["public"]["Enums"]["platform_type"];
          short_description: string;
          slug: string;
          tagline: string;
        }[];
      };
      search_programs: {
        Args: {
          p_domain?: string;
          p_platform?: string;
          p_q?: string;
          p_stage?: string;
          p_status?: Database["public"]["Enums"]["program_status"];
        };
        Returns: {
          current_stage_key: string;
          current_stage_label: string;
          current_stage_position: number;
          description: string;
          domain: string;
          domain_slug: string;
          featured: boolean;
          id: string;
          name: string;
          partnership_status: Database["public"]["Enums"]["partnership_status"];
          pipeline_id: string;
          pipeline_name: string;
          pipeline_slug: string;
          platform_name: string;
          platform_slug: string;
          product_type: string;
          program_type: string;
          scientific_domain: string[];
          slug: string;
          stage_filter_group: string;
          status: Database["public"]["Enums"]["program_status"];
        }[];
      };
      search_research_publications: {
        Args: {
          p_area?: string;
          p_author?: string;
          p_department?: string;
          p_laboratory?: string;
          p_q?: string;
          p_type?: string;
          p_year?: number;
        };
        Returns: {
          abstract: string;
          author_slugs: string[];
          authors: string[];
          department_name: string;
          department_slug: string;
          doi: string;
          id: string;
          laboratory_name: string;
          laboratory_slug: string;
          publication_type: Database["public"]["Enums"]["publication_type"];
          published_at: string;
          published_year: number;
          research_area_name: string;
          slug: string;
          title: string;
          url: string;
        }[];
      };
    };
    Enums: {
      app_role: "super_admin" | "system_admin" | "content_admin";
      approval_status: "pending" | "approved" | "rejected" | "revoked";
      branch_destination: "INTERNAL" | "EXTERNAL";
      branch_entity_type: "BRANCH" | "INSTITUTE" | "PLATFORM" | "DIVISION";
      branch_launch_status: "launching_soon" | "live";
      content_status:
        | "draft"
        | "in_review"
        | "approved"
        | "published"
        | "archived";
      content_type:
        | "news"
        | "press_release"
        | "insight"
        | "blog"
        | "media_coverage"
        | "event"
        | "platform_update"
        | "pipeline_update"
        | "press_resource"
        | "media_asset";
      coverage_type:
        | "news"
        | "interview"
        | "podcast"
        | "television"
        | "magazine"
        | "scientific_media"
        | "technology_media"
        | "business_media";
      event_status: "upcoming" | "live" | "past";
      ip_type:
        | "patent"
        | "patent_application"
        | "licensed_technology"
        | "proprietary_technology"
        | "technology_disclosure";
      launch_behavior: "same_tab" | "new_tab";
      milestone_state: "completed" | "active" | "upcoming";
      partner_type:
        | "university"
        | "research_institute"
        | "pharmaceutical_company"
        | "technology_company"
        | "government_public_institution"
        | "ngo_development_partner"
        | "international_collaboration";
      partnership_status:
        | "internal"
        | "strategic_partnership"
        | "available_for_partnership"
        | "available_for_licensing"
        | "licensed"
        | "confidential";
      platform_destination: "internal_page" | "internal_route" | "external_url";
      platform_type:
        | "scientific_discovery"
        | "compute_infrastructure"
        | "lab_automation"
        | "model_development"
        | "model_serving"
        | "simulation_virtual_lab"
        | "other";
      program_status:
        | "active"
        | "paused"
        | "completed"
        | "partnered"
        | "licensed"
        | "discontinued"
        | "confidential";
      publication_type:
        | "peer_reviewed"
        | "preprint"
        | "conference_paper"
        | "poster"
        | "technical_report"
        | "white_paper"
        | "research_brief";
      relation_target:
        | "platform"
        | "branch"
        | "department"
        | "research_program"
        | "research_project"
        | "pipeline"
        | "technology"
        | "product";
      relationship_kind:
        | "provisions_compute"
        | "consumes_models"
        | "serves_models"
        | "feeds_data"
        | "executes_experiments"
        | "uses"
        | "produces_for";
      research_hub_section:
        | "hero"
        | "overview"
        | "institute"
        | "impact"
        | "cta"
        | "navigation";
      research_project_state:
        | "proposed"
        | "approved"
        | "active"
        | "validation"
        | "completed"
        | "transferred"
        | "published"
        | "commercialized";
      research_technology_type:
        | "scientific_technology"
        | "ai_model"
        | "research_software"
        | "algorithm"
        | "platform"
        | "prototype"
        | "technology_transfer";
      researcher_kind:
        | "scientist"
        | "research_engineer"
        | "ai_researcher"
        | "computational_scientist"
        | "laboratory_scientist"
        | "research_fellow"
        | "research_leadership";
      resource_access_level: "open" | "restricted" | "private";
      scientific_resource_type:
        | "dataset"
        | "benchmark_dataset"
        | "scientific_benchmark"
        | "research_tool"
        | "protocol"
        | "computational_resource"
        | "open_resource";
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
    Enums: {
      app_role: ["super_admin", "system_admin", "content_admin"],
      approval_status: ["pending", "approved", "rejected", "revoked"],
      branch_destination: ["INTERNAL", "EXTERNAL"],
      branch_entity_type: ["BRANCH", "INSTITUTE", "PLATFORM", "DIVISION"],
      branch_launch_status: ["launching_soon", "live"],
      content_status: [
        "draft",
        "in_review",
        "approved",
        "published",
        "archived",
      ],
      content_type: [
        "news",
        "press_release",
        "insight",
        "blog",
        "media_coverage",
        "event",
        "platform_update",
        "pipeline_update",
        "press_resource",
        "media_asset",
      ],
      coverage_type: [
        "news",
        "interview",
        "podcast",
        "television",
        "magazine",
        "scientific_media",
        "technology_media",
        "business_media",
      ],
      event_status: ["upcoming", "live", "past"],
      ip_type: [
        "patent",
        "patent_application",
        "licensed_technology",
        "proprietary_technology",
        "technology_disclosure",
      ],
      launch_behavior: ["same_tab", "new_tab"],
      milestone_state: ["completed", "active", "upcoming"],
      partner_type: [
        "university",
        "research_institute",
        "pharmaceutical_company",
        "technology_company",
        "government_public_institution",
        "ngo_development_partner",
        "international_collaboration",
      ],
      partnership_status: [
        "internal",
        "strategic_partnership",
        "available_for_partnership",
        "available_for_licensing",
        "licensed",
        "confidential",
      ],
      platform_destination: ["internal_page", "internal_route", "external_url"],
      platform_type: [
        "scientific_discovery",
        "compute_infrastructure",
        "lab_automation",
        "model_development",
        "model_serving",
        "simulation_virtual_lab",
        "other",
      ],
      program_status: [
        "active",
        "paused",
        "completed",
        "partnered",
        "licensed",
        "discontinued",
        "confidential",
      ],
      publication_type: [
        "peer_reviewed",
        "preprint",
        "conference_paper",
        "poster",
        "technical_report",
        "white_paper",
        "research_brief",
      ],
      relation_target: [
        "platform",
        "branch",
        "department",
        "research_program",
        "research_project",
        "pipeline",
        "technology",
        "product",
      ],
      relationship_kind: [
        "provisions_compute",
        "consumes_models",
        "serves_models",
        "feeds_data",
        "executes_experiments",
        "uses",
        "produces_for",
      ],
      research_hub_section: [
        "hero",
        "overview",
        "institute",
        "impact",
        "cta",
        "navigation",
      ],
      research_project_state: [
        "proposed",
        "approved",
        "active",
        "validation",
        "completed",
        "transferred",
        "published",
        "commercialized",
      ],
      research_technology_type: [
        "scientific_technology",
        "ai_model",
        "research_software",
        "algorithm",
        "platform",
        "prototype",
        "technology_transfer",
      ],
      researcher_kind: [
        "scientist",
        "research_engineer",
        "ai_researcher",
        "computational_scientist",
        "laboratory_scientist",
        "research_fellow",
        "research_leadership",
      ],
      resource_access_level: ["open", "restricted", "private"],
      scientific_resource_type: [
        "dataset",
        "benchmark_dataset",
        "scientific_benchmark",
        "research_tool",
        "protocol",
        "computational_resource",
        "open_resource",
      ],
    },
  },
} as const;
