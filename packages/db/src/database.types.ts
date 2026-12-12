export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          actor: string | null
          actor_role: string | null
          at: string
          diff: Json | null
          id: number
          row_id: string | null
          table_name: string
        }
        Insert: {
          action: string
          actor?: string | null
          actor_role?: string | null
          at?: string
          diff?: Json | null
          id?: never
          row_id?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor?: string | null
          actor_role?: string | null
          at?: string
          diff?: Json | null
          id?: never
          row_id?: string | null
          table_name?: string
        }
        Relationships: []
      }
      branch_categories: {
        Row: {
          archived_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          display_order: number
          id: string
          is_visible: boolean
          name: string
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          tagline: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order: number
          id?: string
          is_visible?: boolean
          name: string
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          tagline?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order?: number
          id?: string
          is_visible?: boolean
          name?: string
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          tagline?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "branch_categories_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branch_categories_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      branches: {
        Row: {
          archived_at: string | null
          category_id: string | null
          created_at: string
          created_by: string | null
          cta_label: string | null
          destination_type: Database["public"]["Enums"]["branch_destination"]
          display_order: number
          entity_type: Database["public"]["Enums"]["branch_entity_type"]
          external_url: string | null
          external_url_checked_at: string | null
          external_url_ok: boolean | null
          featured: boolean
          id: string
          internal_route: string | null
          is_demo: boolean
          is_visible: boolean
          key_focus: string[]
          launch_behavior: Database["public"]["Enums"]["launch_behavior"]
          logo_id: string | null
          long_description: string | null
          name: string
          short_description: string | null
          short_name: string | null
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          tagline: string | null
          thumbnail_id: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          archived_at?: string | null
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          cta_label?: string | null
          destination_type: Database["public"]["Enums"]["branch_destination"]
          display_order?: number
          entity_type: Database["public"]["Enums"]["branch_entity_type"]
          external_url?: string | null
          external_url_checked_at?: string | null
          external_url_ok?: boolean | null
          featured?: boolean
          id?: string
          internal_route?: string | null
          is_demo?: boolean
          is_visible?: boolean
          key_focus?: string[]
          launch_behavior?: Database["public"]["Enums"]["launch_behavior"]
          logo_id?: string | null
          long_description?: string | null
          name: string
          short_description?: string | null
          short_name?: string | null
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          tagline?: string | null
          thumbnail_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          archived_at?: string | null
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          cta_label?: string | null
          destination_type?: Database["public"]["Enums"]["branch_destination"]
          display_order?: number
          entity_type?: Database["public"]["Enums"]["branch_entity_type"]
          external_url?: string | null
          external_url_checked_at?: string | null
          external_url_ok?: boolean | null
          featured?: boolean
          id?: string
          internal_route?: string | null
          is_demo?: boolean
          is_visible?: boolean
          key_focus?: string[]
          launch_behavior?: Database["public"]["Enums"]["launch_behavior"]
          logo_id?: string | null
          long_description?: string | null
          name?: string
          short_description?: string | null
          short_name?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          tagline?: string | null
          thumbnail_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "branches_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "branch_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branches_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branches_logo_id_fkey"
            columns: ["logo_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branches_thumbnail_id_fkey"
            columns: ["thumbnail_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branches_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_routes: {
        Row: {
          cc_emails: string[]
          created_at: string
          created_by: string | null
          default_priority: string
          destination_email: string | null
          display_order: number
          id: string
          is_active: boolean
          is_default: boolean
          label: string
          label_public: boolean
          route_key: string
          status: Database["public"]["Enums"]["content_status"]
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          cc_emails?: string[]
          created_at?: string
          created_by?: string | null
          default_priority?: string
          destination_email?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          is_default?: boolean
          label: string
          label_public?: boolean
          route_key: string
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          cc_emails?: string[]
          created_at?: string
          created_by?: string | null
          default_priority?: string
          destination_email?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          is_default?: boolean
          label?: string
          label_public?: boolean
          route_key?: string
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_routes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_routes_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_revisions: {
        Row: {
          change_kind: string
          content_id: string
          content_type: string
          created_at: string
          created_by: string | null
          id: number
          snapshot: Json
        }
        Insert: {
          change_kind?: string
          content_id: string
          content_type: string
          created_at?: string
          created_by?: string | null
          id?: never
          snapshot: Json
        }
        Update: {
          change_kind?: string
          content_id?: string
          content_type?: string
          created_at?: string
          created_by?: string | null
          id?: never
          snapshot?: Json
        }
        Relationships: [
          {
            foreignKeyName: "content_revisions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      form_submissions: {
        Row: {
          created_at: string
          form_type: string
          id: string
          payload: Json
          source_path: string | null
          status: string
          turnstile_ok: boolean
        }
        Insert: {
          created_at?: string
          form_type: string
          id?: string
          payload?: Json
          source_path?: string | null
          status?: string
          turnstile_ok?: boolean
        }
        Update: {
          created_at?: string
          form_type?: string
          id?: string
          payload?: Json
          source_path?: string | null
          status?: string
          turnstile_ok?: boolean
        }
        Relationships: []
      }
      media_assets: {
        Row: {
          alt_text: string | null
          archived_at: string | null
          bucket: string
          created_at: string
          created_by: string | null
          file_name: string
          height: number | null
          id: string
          is_public: boolean
          mime_type: string
          path: string
          size_bytes: number
          status: Database["public"]["Enums"]["content_status"]
          updated_at: string
          updated_by: string | null
          width: number | null
        }
        Insert: {
          alt_text?: string | null
          archived_at?: string | null
          bucket?: string
          created_at?: string
          created_by?: string | null
          file_name: string
          height?: number | null
          id?: string
          is_public?: boolean
          mime_type: string
          path: string
          size_bytes: number
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
          width?: number | null
        }
        Update: {
          alt_text?: string | null
          archived_at?: string | null
          bucket?: string
          created_at?: string
          created_by?: string | null
          file_name?: string
          height?: number | null
          id?: string
          is_public?: boolean
          mime_type?: string
          path?: string
          size_bytes?: number
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "media_assets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "media_assets_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      page_sections: {
        Row: {
          archived_at: string | null
          created_at: string
          created_by: string | null
          data: Json
          id: string
          page_id: string
          position: number
          status: Database["public"]["Enums"]["content_status"]
          type: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          data?: Json
          id?: string
          page_id: string
          position?: number
          status?: Database["public"]["Enums"]["content_status"]
          type: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          data?: Json
          id?: string
          page_id?: string
          position?: number
          status?: Database["public"]["Enums"]["content_status"]
          type?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "page_sections_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_sections_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_sections_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pages: {
        Row: {
          archived_at: string | null
          created_at: string
          created_by: string | null
          id: string
          is_visible: boolean
          published_at: string | null
          route: string
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_visible?: boolean
          published_at?: string | null
          route: string
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_visible?: boolean
          published_at?: string | null
          route?: string
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pages_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pages_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_stage_template_stages: {
        Row: {
          filter_group: string | null
          id: string
          is_advanced: boolean
          key: string
          label: string
          position: number
          template_id: string
        }
        Insert: {
          filter_group?: string | null
          id?: string
          is_advanced?: boolean
          key: string
          label: string
          position: number
          template_id: string
        }
        Update: {
          filter_group?: string | null
          id?: string
          is_advanced?: boolean
          key?: string
          label?: string
          position?: number
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_stage_template_stages_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stage_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      pipeline_stage_templates: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          platform_id: string | null
          status: Database["public"]["Enums"]["content_status"]
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          platform_id?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          platform_id?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pipeline_stage_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipeline_stage_templates_platform_id_fkey"
            columns: ["platform_id"]
            isOneToOne: false
            referencedRelation: "platforms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipeline_stage_templates_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pipelines: {
        Row: {
          archived_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          display_order: number
          domain: string | null
          domain_slug: string | null
          end_product_type: string | null
          featured: boolean
          hero_image_id: string | null
          id: string
          is_demo: boolean
          is_visible: boolean
          name: string
          pipeline_type: string | null
          platform_id: string
          slug: string
          stage_template_id: string | null
          status: Database["public"]["Enums"]["content_status"]
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order?: number
          domain?: string | null
          domain_slug?: string | null
          end_product_type?: string | null
          featured?: boolean
          hero_image_id?: string | null
          id?: string
          is_demo?: boolean
          is_visible?: boolean
          name: string
          pipeline_type?: string | null
          platform_id: string
          slug: string
          stage_template_id?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order?: number
          domain?: string | null
          domain_slug?: string | null
          end_product_type?: string | null
          featured?: boolean
          hero_image_id?: string | null
          id?: string
          is_demo?: boolean
          is_visible?: boolean
          name?: string
          pipeline_type?: string | null
          platform_id?: string
          slug?: string
          stage_template_id?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pipelines_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipelines_hero_image_id_fkey"
            columns: ["hero_image_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipelines_platform_id_fkey"
            columns: ["platform_id"]
            isOneToOne: false
            referencedRelation: "platforms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipelines_stage_template_id_fkey"
            columns: ["stage_template_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stage_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipelines_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_branch_links: {
        Row: {
          branch_id: string
          platform_id: string
        }
        Insert: {
          branch_id: string
          platform_id: string
        }
        Update: {
          branch_id?: string
          platform_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_branch_links_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platform_branch_links_platform_id_fkey"
            columns: ["platform_id"]
            isOneToOne: false
            referencedRelation: "platforms"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_capabilities: {
        Row: {
          description: string | null
          display_order: number
          id: string
          label: string
          platform_id: string
          status: Database["public"]["Enums"]["content_status"]
        }
        Insert: {
          description?: string | null
          display_order?: number
          id?: string
          label: string
          platform_id: string
          status?: Database["public"]["Enums"]["content_status"]
        }
        Update: {
          description?: string | null
          display_order?: number
          id?: string
          label?: string
          platform_id?: string
          status?: Database["public"]["Enums"]["content_status"]
        }
        Relationships: [
          {
            foreignKeyName: "platform_capabilities_platform_id_fkey"
            columns: ["platform_id"]
            isOneToOne: false
            referencedRelation: "platforms"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_categories: {
        Row: {
          archived_at: string | null
          created_at: string
          created_by: string | null
          description: string | null
          display_order: number
          icon: string | null
          id: string
          is_visible: boolean
          name: string
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          thumbnail_id: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order: number
          icon?: string | null
          id?: string
          is_visible?: boolean
          name: string
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          thumbnail_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          display_order?: number
          icon?: string | null
          id?: string
          is_visible?: boolean
          name?: string
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          thumbnail_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "platform_categories_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platform_categories_thumbnail_id_fkey"
            columns: ["thumbnail_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platform_categories_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_components: {
        Row: {
          description: string | null
          display_order: number
          id: string
          name: string
          parent_platform_id: string
          status: Database["public"]["Enums"]["content_status"]
        }
        Insert: {
          description?: string | null
          display_order?: number
          id?: string
          name: string
          parent_platform_id: string
          status?: Database["public"]["Enums"]["content_status"]
        }
        Update: {
          description?: string | null
          display_order?: number
          id?: string
          name?: string
          parent_platform_id?: string
          status?: Database["public"]["Enums"]["content_status"]
        }
        Relationships: [
          {
            foreignKeyName: "platform_components_parent_platform_id_fkey"
            columns: ["parent_platform_id"]
            isOneToOne: false
            referencedRelation: "platforms"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_redirects: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          new_slug: string
          old_slug: string
          platform_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          new_slug: string
          old_slug: string
          platform_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          new_slug?: string
          old_slug?: string
          platform_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_redirects_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platform_redirects_platform_id_fkey"
            columns: ["platform_id"]
            isOneToOne: false
            referencedRelation: "platforms"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_relationships: {
        Row: {
          created_at: string
          created_by: string | null
          display_order: number
          from_platform_id: string
          id: string
          kind: Database["public"]["Enums"]["relationship_kind"]
          label: string | null
          status: Database["public"]["Enums"]["content_status"]
          to_platform_id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          display_order?: number
          from_platform_id: string
          id?: string
          kind: Database["public"]["Enums"]["relationship_kind"]
          label?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          to_platform_id: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          display_order?: number
          from_platform_id?: string
          id?: string
          kind?: Database["public"]["Enums"]["relationship_kind"]
          label?: string | null
          status?: Database["public"]["Enums"]["content_status"]
          to_platform_id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "platform_relationships_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platform_relationships_from_platform_id_fkey"
            columns: ["from_platform_id"]
            isOneToOne: false
            referencedRelation: "platforms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platform_relationships_to_platform_id_fkey"
            columns: ["to_platform_id"]
            isOneToOne: false
            referencedRelation: "platforms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platform_relationships_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_technology_links: {
        Row: {
          display_order: number
          id: string
          label: string
          platform_id: string
          url: string | null
        }
        Insert: {
          display_order?: number
          id?: string
          label: string
          platform_id: string
          url?: string | null
        }
        Update: {
          display_order?: number
          id?: string
          label?: string
          platform_id?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "platform_technology_links_platform_id_fkey"
            columns: ["platform_id"]
            isOneToOne: false
            referencedRelation: "platforms"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_views: {
        Row: {
          day: string
          id: number
          platform_id: string | null
          views: number
        }
        Insert: {
          day?: string
          id?: never
          platform_id?: string | null
          views?: number
        }
        Update: {
          day?: string
          id?: never
          platform_id?: string | null
          views?: number
        }
        Relationships: [
          {
            foreignKeyName: "platform_views_platform_id_fkey"
            columns: ["platform_id"]
            isOneToOne: false
            referencedRelation: "platforms"
            referencedColumns: ["id"]
          },
        ]
      }
      platforms: {
        Row: {
          acronym: string | null
          archived_at: string | null
          category_id: string | null
          created_at: string
          created_by: string | null
          destination_type: Database["public"]["Enums"]["platform_destination"]
          display_order: number
          external_url: string | null
          featured: boolean
          id: string
          is_demo: boolean
          is_visible: boolean
          logo_id: string | null
          long_description: string | null
          name: string
          platform_type: Database["public"]["Enums"]["platform_type"]
          route: string | null
          short_description: string | null
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          tagline: string | null
          thumbnail_id: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          acronym?: string | null
          archived_at?: string | null
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          destination_type?: Database["public"]["Enums"]["platform_destination"]
          display_order?: number
          external_url?: string | null
          featured?: boolean
          id?: string
          is_demo?: boolean
          is_visible?: boolean
          logo_id?: string | null
          long_description?: string | null
          name: string
          platform_type?: Database["public"]["Enums"]["platform_type"]
          route?: string | null
          short_description?: string | null
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          tagline?: string | null
          thumbnail_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          acronym?: string | null
          archived_at?: string | null
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          destination_type?: Database["public"]["Enums"]["platform_destination"]
          display_order?: number
          external_url?: string | null
          featured?: boolean
          id?: string
          is_demo?: boolean
          is_visible?: boolean
          logo_id?: string | null
          long_description?: string | null
          name?: string
          platform_type?: Database["public"]["Enums"]["platform_type"]
          route?: string | null
          short_description?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          tagline?: string | null
          thumbnail_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "platforms_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "platform_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platforms_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platforms_logo_id_fkey"
            columns: ["logo_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platforms_thumbnail_id_fkey"
            columns: ["thumbnail_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platforms_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          mfa_enrolled: boolean
          role: Database["public"]["Enums"]["app_role"] | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          mfa_enrolled?: boolean
          role?: Database["public"]["Enums"]["app_role"] | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          mfa_enrolled?: boolean
          role?: Database["public"]["Enums"]["app_role"] | null
          updated_at?: string
        }
        Relationships: []
      }
      program_links: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          label: string | null
          link_type: string
          program_id: string
          ref_id: string | null
          updated_at: string
          updated_by: string | null
          url: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string | null
          link_type: string
          program_id: string
          ref_id?: string | null
          updated_at?: string
          updated_by?: string | null
          url?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string | null
          link_type?: string
          program_id?: string
          ref_id?: string | null
          updated_at?: string
          updated_by?: string | null
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "program_links_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_links_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_links_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "v_public_programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_links_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      program_milestones: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          event_date: string | null
          id: string
          program_id: string
          stage_key: string
          state: Database["public"]["Enums"]["milestone_state"]
          status: Database["public"]["Enums"]["content_status"]
          title: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_date?: string | null
          id?: string
          program_id: string
          stage_key: string
          state?: Database["public"]["Enums"]["milestone_state"]
          status?: Database["public"]["Enums"]["content_status"]
          title?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_date?: string | null
          id?: string
          program_id?: string
          stage_key?: string
          state?: Database["public"]["Enums"]["milestone_state"]
          status?: Database["public"]["Enums"]["content_status"]
          title?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "program_milestones_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_milestones_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_milestones_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "v_public_programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_milestones_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      programs: {
        Row: {
          archived_at: string | null
          created_at: string
          created_by: string | null
          current_stage_key: string | null
          description: string | null
          detail_sections: Json
          domain_metadata: Json
          featured: boolean
          id: string
          is_demo: boolean
          is_visible: boolean
          licensing_status: string | null
          name: string
          partnership_confirmed_at: string | null
          partnership_confirmed_by: string | null
          partnership_status:
            | Database["public"]["Enums"]["partnership_status"]
            | null
          pipeline_id: string
          platform_id: string
          priority: number
          product_type: string | null
          program_type: string | null
          scientific_domain: string[]
          show_in_public_lists: boolean
          slug: string
          status: Database["public"]["Enums"]["program_status"]
          status_content: Database["public"]["Enums"]["content_status"]
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          current_stage_key?: string | null
          description?: string | null
          detail_sections?: Json
          domain_metadata?: Json
          featured?: boolean
          id?: string
          is_demo?: boolean
          is_visible?: boolean
          licensing_status?: string | null
          name: string
          partnership_confirmed_at?: string | null
          partnership_confirmed_by?: string | null
          partnership_status?:
            | Database["public"]["Enums"]["partnership_status"]
            | null
          pipeline_id: string
          platform_id: string
          priority?: number
          product_type?: string | null
          program_type?: string | null
          scientific_domain?: string[]
          show_in_public_lists?: boolean
          slug: string
          status?: Database["public"]["Enums"]["program_status"]
          status_content?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          current_stage_key?: string | null
          description?: string | null
          detail_sections?: Json
          domain_metadata?: Json
          featured?: boolean
          id?: string
          is_demo?: boolean
          is_visible?: boolean
          licensing_status?: string | null
          name?: string
          partnership_confirmed_at?: string | null
          partnership_confirmed_by?: string | null
          partnership_status?:
            | Database["public"]["Enums"]["partnership_status"]
            | null
          pipeline_id?: string
          platform_id?: string
          priority?: number
          product_type?: string | null
          program_type?: string | null
          scientific_domain?: string[]
          show_in_public_lists?: boolean
          slug?: string
          status?: Database["public"]["Enums"]["program_status"]
          status_content?: Database["public"]["Enums"]["content_status"]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "programs_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "programs_partnership_confirmed_by_fkey"
            columns: ["partnership_confirmed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "programs_pipeline_id_fkey"
            columns: ["pipeline_id"]
            isOneToOne: false
            referencedRelation: "pipelines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "programs_pipeline_id_fkey"
            columns: ["pipeline_id"]
            isOneToOne: false
            referencedRelation: "v_public_pipelines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "programs_platform_id_fkey"
            columns: ["platform_id"]
            isOneToOne: false
            referencedRelation: "platforms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "programs_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      publish_approvals: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          content_id: string
          content_type: string
          created_at: string
          id: string
          notes: string | null
          requested_by: string | null
          required_signoff_role: Database["public"]["Enums"]["app_role"]
          status: Database["public"]["Enums"]["approval_status"]
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          content_id: string
          content_type: string
          created_at?: string
          id?: string
          notes?: string | null
          requested_by?: string | null
          required_signoff_role: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["approval_status"]
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          content_id?: string
          content_type?: string
          created_at?: string
          id?: string
          notes?: string | null
          requested_by?: string | null
          required_signoff_role?: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["approval_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "publish_approvals_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "publish_approvals_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limits: {
        Row: {
          bucket: string
          count: number
          window_start: string
        }
        Insert: {
          bucket: string
          count?: number
          window_start: string
        }
        Update: {
          bucket?: string
          count?: number
          window_start?: string
        }
        Relationships: []
      }
      seo_meta: {
        Row: {
          canonical_path: string | null
          content_id: string
          content_type: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          json_ld: Json | null
          noindex: boolean
          og_image_id: string | null
          structured_data_reviewed: boolean
          title: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          canonical_path?: string | null
          content_id: string
          content_type: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          json_ld?: Json | null
          noindex?: boolean
          og_image_id?: string | null
          structured_data_reviewed?: boolean
          title?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          canonical_path?: string | null
          content_id?: string
          content_type?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          json_ld?: Json | null
          noindex?: boolean
          og_image_id?: string | null
          structured_data_reviewed?: boolean
          title?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "seo_meta_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seo_meta_og_image_id_fkey"
            columns: ["og_image_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "seo_meta_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      v_public_pipelines: {
        Row: {
          description: string | null
          display_order: number | null
          domain: string | null
          domain_slug: string | null
          end_product_type: string | null
          featured: boolean | null
          hero_image_id: string | null
          id: string | null
          name: string | null
          pipeline_type: string | null
          platform_display_order: number | null
          platform_id: string | null
          platform_name: string | null
          platform_slug: string | null
          slug: string | null
          stage_template_id: string | null
          updated_at: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pipelines_hero_image_id_fkey"
            columns: ["hero_image_id"]
            isOneToOne: false
            referencedRelation: "media_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipelines_platform_id_fkey"
            columns: ["platform_id"]
            isOneToOne: false
            referencedRelation: "platforms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pipelines_stage_template_id_fkey"
            columns: ["stage_template_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stage_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      v_public_programs: {
        Row: {
          current_stage_key: string | null
          current_stage_label: string | null
          current_stage_position: number | null
          description: string | null
          detail_sections: Json | null
          domain: string | null
          domain_metadata: Json | null
          domain_slug: string | null
          featured: boolean | null
          id: string | null
          licensing_status: string | null
          name: string | null
          partnership_status:
            | Database["public"]["Enums"]["partnership_status"]
            | null
          pipeline_id: string | null
          pipeline_name: string | null
          pipeline_slug: string | null
          platform_id: string | null
          platform_name: string | null
          platform_slug: string | null
          priority: number | null
          product_type: string | null
          program_type: string | null
          scientific_domain: string[] | null
          slug: string | null
          stage_filter_group: string | null
          stage_is_advanced: boolean | null
          status: Database["public"]["Enums"]["program_status"] | null
          updated_at: string | null
        }
        Relationships: [
          {
            foreignKeyName: "programs_pipeline_id_fkey"
            columns: ["pipeline_id"]
            isOneToOne: false
            referencedRelation: "pipelines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "programs_pipeline_id_fkey"
            columns: ["pipeline_id"]
            isOneToOne: false
            referencedRelation: "v_public_pipelines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "programs_platform_id_fkey"
            columns: ["platform_id"]
            isOneToOne: false
            referencedRelation: "platforms"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      consume_rate_limit: {
        Args: { p_bucket: string; p_limit: number; p_window_seconds: number }
        Returns: boolean
      }
      current_app_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"]
      }
      custom_access_token_hook: {
        Args: { event: Json }
        Returns: Json
      }
      has_approved_signoff: {
        Args: {
          p_content_id: string
          p_content_type: string
          p_role: Database["public"]["Enums"]["app_role"]
        }
        Returns: boolean
      }
      has_role: {
        Args: { required: string }
        Returns: boolean
      }
      increment_platform_view: {
        Args: { p_slug: string }
        Returns: undefined
      }
      is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_privileged: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_reviewer: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_service_role: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_super_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      move_pipeline_stage: {
        Args: { p_direction: string; p_stage_id: string }
        Returns: undefined
      }
      public_pipeline_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_count: number
          advanced_count: number
          display_order: number
          domain: string
          domain_slug: string
          end_product_type: string
          pipeline_id: string
          pipeline_name: string
          pipeline_slug: string
          platform_display_order: number
          platform_id: string
          platform_name: string
          platform_slug: string
          program_count: number
          progress_position: number
          updated_at: string
        }[]
      }
      reorder_pipeline_stages: {
        Args: { p_stage_ids: string[]; p_template_id: string }
        Returns: undefined
      }
      search_platforms: {
        Args: {
          p_category?: string
          p_featured?: boolean
          p_q?: string
          p_type?: Database["public"]["Enums"]["platform_type"]
        }
        Returns: {
          acronym: string
          category_slug: string
          display_order: number
          featured: boolean
          id: string
          name: string
          platform_type: Database["public"]["Enums"]["platform_type"]
          short_description: string
          slug: string
          tagline: string
        }[]
      }
      search_programs: {
        Args: {
          p_domain?: string
          p_platform?: string
          p_q?: string
          p_stage?: string
          p_status?: Database["public"]["Enums"]["program_status"]
        }
        Returns: {
          current_stage_key: string
          current_stage_label: string
          current_stage_position: number
          description: string
          domain: string
          domain_slug: string
          featured: boolean
          id: string
          name: string
          partnership_status: Database["public"]["Enums"]["partnership_status"]
          pipeline_id: string
          pipeline_name: string
          pipeline_slug: string
          platform_name: string
          platform_slug: string
          product_type: string
          program_type: string
          scientific_domain: string[]
          slug: string
          stage_filter_group: string
          status: Database["public"]["Enums"]["program_status"]
        }[]
      }
    }
    Enums: {
      app_role: "super_admin" | "system_admin" | "content_admin"
      approval_status: "pending" | "approved" | "rejected" | "revoked"
      branch_destination: "INTERNAL" | "EXTERNAL"
      branch_entity_type: "BRANCH" | "INSTITUTE" | "PLATFORM" | "DIVISION"
      content_status:
        | "draft"
        | "in_review"
        | "approved"
        | "published"
        | "archived"
      launch_behavior: "same_tab" | "new_tab"
      milestone_state: "completed" | "active" | "upcoming"
      partnership_status:
        | "internal"
        | "strategic_partnership"
        | "available_for_partnership"
        | "available_for_licensing"
        | "licensed"
        | "confidential"
      platform_destination: "internal_page" | "internal_route" | "external_url"
      platform_type:
        | "scientific_discovery"
        | "compute_infrastructure"
        | "lab_automation"
        | "model_development"
        | "model_serving"
        | "simulation_virtual_lab"
        | "other"
      program_status:
        | "active"
        | "paused"
        | "completed"
        | "partnered"
        | "licensed"
        | "discontinued"
        | "confidential"
      relationship_kind:
        | "provisions_compute"
        | "consumes_models"
        | "serves_models"
        | "feeds_data"
        | "executes_experiments"
        | "uses"
        | "produces_for"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      app_role: ["super_admin", "system_admin", "content_admin"],
      approval_status: ["pending", "approved", "rejected", "revoked"],
      branch_destination: ["INTERNAL", "EXTERNAL"],
      branch_entity_type: ["BRANCH", "INSTITUTE", "PLATFORM", "DIVISION"],
      content_status: [
        "draft",
        "in_review",
        "approved",
        "published",
        "archived",
      ],
      launch_behavior: ["same_tab", "new_tab"],
      milestone_state: ["completed", "active", "upcoming"],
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
      relationship_kind: [
        "provisions_compute",
        "consumes_models",
        "serves_models",
        "feeds_data",
        "executes_experiments",
        "uses",
        "produces_for",
      ],
    },
  },
} as const
