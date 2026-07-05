import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          user_id: string;
          full_name: string;
          role: 'admin' | 'store_manager' | 'procurement_manager' | 'warehouse_staff';
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          full_name: string;
          role?: 'admin' | 'store_manager' | 'procurement_manager' | 'warehouse_staff';
          avatar_url?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          full_name?: string;
          role?: 'admin' | 'store_manager' | 'procurement_manager' | 'warehouse_staff';
          avatar_url?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      categories: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          color: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string;
          color?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string;
          color?: string;
          created_at?: string;
        };
      };
      suppliers: {
        Row: {
          id: string;
          name: string;
          contact_person: string | null;
          email: string | null;
          phone: string | null;
          address: string | null;
          city: string | null;
          country: string;
          tax_id: string | null;
          payment_terms: number;
          is_active: boolean;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          contact_person?: string;
          email?: string;
          phone?: string;
          address?: string;
          city?: string;
          country?: string;
          tax_id?: string;
          payment_terms?: number;
          is_active?: boolean;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          contact_person?: string;
          email?: string;
          phone?: string;
          address?: string;
          city?: string;
          country?: string;
          tax_id?: string;
          payment_terms?: number;
          is_active?: boolean;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      warehouses: {
        Row: {
          id: string;
          name: string;
          code: string | null;
          address: string | null;
          city: string | null;
          capacity: number;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          code?: string;
          address?: string;
          city?: string;
          capacity?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          code?: string;
          address?: string;
          city?: string;
          capacity?: number;
          is_active?: boolean;
          created_at?: string;
        };
      };
      products: {
        Row: {
          id: string;
          sku: string;
          barcode: string | null;
          name: string;
          description: string | null;
          category_id: string | null;
          supplier_id: string | null;
          unit: string;
          cost_price: number;
          selling_price: number;
          reorder_level: number;
          max_stock: number;
          warehouse_location: string | null;
          image_url: string | null;
          is_active: boolean;
          has_expiry: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          sku: string;
          barcode?: string;
          name: string;
          description?: string;
          category_id?: string;
          supplier_id?: string;
          unit?: string;
          cost_price?: number;
          selling_price?: number;
          reorder_level?: number;
          max_stock?: number;
          warehouse_location?: string;
          image_url?: string;
          is_active?: boolean;
          has_expiry?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          sku?: string;
          barcode?: string;
          name?: string;
          description?: string;
          category_id?: string;
          supplier_id?: string;
          unit?: string;
          cost_price?: number;
          selling_price?: number;
          reorder_level?: number;
          max_stock?: number;
          warehouse_location?: string;
          image_url?: string;
          is_active?: boolean;
          has_expiry?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      inventory: {
        Row: {
          id: string;
          product_id: string;
          warehouse_id: string;
          quantity: number;
          batch_number: string | null;
          expiry_date: string | null;
          last_stocked_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          warehouse_id: string;
          quantity?: number;
          batch_number?: string;
          expiry_date?: string;
          last_stocked_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          warehouse_id?: string;
          quantity?: number;
          batch_number?: string;
          expiry_date?: string;
          last_stocked_at?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      purchase_orders: {
        Row: {
          id: string;
          po_number: string;
          supplier_id: string;
          warehouse_id: string;
          status: 'pending' | 'approved' | 'ordered' | 'received' | 'cancelled';
          total_amount: number;
          expected_delivery: string | null;
          actual_delivery: string | null;
          created_by: string | null;
          approved_by: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          po_number: string;
          supplier_id: string;
          warehouse_id: string;
          status?: 'pending' | 'approved' | 'ordered' | 'received' | 'cancelled';
          total_amount?: number;
          expected_delivery?: string;
          actual_delivery?: string;
          created_by?: string;
          approved_by?: string;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          po_number?: string;
          supplier_id?: string;
          warehouse_id?: string;
          status?: 'pending' | 'approved' | 'ordered' | 'received' | 'cancelled';
          total_amount?: number;
          expected_delivery?: string;
          actual_delivery?: string;
          created_by?: string;
          approved_by?: string;
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      purchase_order_items: {
        Row: {
          id: string;
          po_id: string;
          product_id: string;
          quantity: number;
          unit_cost: number;
          total_cost: number;
          received_quantity: number;
          batch_number: string | null;
          expiry_date: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          po_id: string;
          product_id: string;
          quantity: number;
          unit_cost: number;
          total_cost: number;
          received_quantity?: number;
          batch_number?: string;
          expiry_date?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          po_id?: string;
          product_id?: string;
          quantity?: number;
          unit_cost?: number;
          total_cost?: number;
          received_quantity?: number;
          batch_number?: string;
          expiry_date?: string;
          created_at?: string;
        };
      };
      sales: {
        Row: {
          id: string;
          transaction_id: string;
          product_id: string;
          warehouse_id: string;
          quantity: number;
          unit_price: number;
          total_amount: number;
          profit: number | null;
          sold_by: string | null;
          sale_date: string;
        };
        Insert: {
          id?: string;
          transaction_id: string;
          product_id: string;
          warehouse_id: string;
          quantity: number;
          unit_price: number;
          total_amount: number;
          profit?: number;
          sold_by?: string;
          sale_date?: string;
        };
        Update: {
          id?: string;
          transaction_id?: string;
          product_id?: string;
          warehouse_id?: string;
          quantity?: number;
          unit_price?: number;
          total_amount?: number;
          profit?: number;
          sold_by?: string;
          sale_date?: string;
        };
      };
      stock_movements: {
        Row: {
          id: string;
          product_id: string;
          warehouse_id: string;
          movement_type: 'purchase' | 'sale' | 'adjustment' | 'transfer' | 'return';
          quantity: number;
          reference_id: string | null;
          reference_type: string | null;
          notes: string | null;
          performed_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          warehouse_id: string;
          movement_type: 'purchase' | 'sale' | 'adjustment' | 'transfer' | 'return';
          quantity: number;
          reference_id?: string;
          reference_type?: string;
          notes?: string;
          performed_by?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          warehouse_id?: string;
          movement_type?: 'purchase' | 'sale' | 'adjustment' | 'transfer' | 'return';
          quantity?: number;
          reference_id?: string;
          reference_type?: string;
          notes?: string;
          performed_by?: string;
          created_at?: string;
        };
      };
      notifications: {
        Row: {
          id: string;
          type: 'low_stock' | 'expiry_alert' | 'order_delayed' | 'new_supplier' | 'po_approved' | 'budget_alert';
          title: string;
          message: string;
          reference_id: string | null;
          reference_type: string | null;
          is_read: boolean;
          priority: number;
          created_for: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          type: 'low_stock' | 'expiry_alert' | 'order_delayed' | 'new_supplier' | 'po_approved' | 'budget_alert';
          title: string;
          message: string;
          reference_id?: string;
          reference_type?: string;
          is_read?: boolean;
          priority?: number;
          created_for?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          type?: 'low_stock' | 'expiry_alert' | 'order_delayed' | 'new_supplier' | 'po_approved' | 'budget_alert';
          title?: string;
          message?: string;
          reference_id?: string;
          reference_type?: string;
          is_read?: boolean;
          priority?: number;
          created_for?: string;
          created_at?: string;
        };
      };
      audit_logs: {
        Row: {
          id: string;
          table_name: string;
          record_id: string;
          action: string;
          old_values: Record<string, unknown> | null;
          new_values: Record<string, unknown> | null;
          performed_by: string | null;
          ip_address: string | null;
          user_agent: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          table_name: string;
          record_id: string;
          action: string;
          old_values?: Record<string, unknown>;
          new_values?: Record<string, unknown>;
          performed_by?: string;
          ip_address?: string;
          user_agent?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          table_name?: string;
          record_id?: string;
          action?: string;
          old_values?: Record<string, unknown>;
          new_values?: Record<string, unknown>;
          performed_by?: string;
          ip_address?: string;
          user_agent?: string;
          created_at?: string;
        };
      };
      budget_settings: {
        Row: {
          id: string;
          month: number;
          year: number;
          total_budget: number;
          spent: number;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          month: number;
          year: number;
          total_budget?: number;
          spent?: number;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          month?: number;
          year?: number;
          total_budget?: number;
          spent?: number;
          created_by?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      supplier_ratings: {
        Row: {
          id: string;
          supplier_id: string;
          delivery_rating: number;
          quality_rating: number;
          communication_rating: number;
          on_time_deliveries: number;
          total_deliveries: number;
          average_delivery_days: number;
          last_rated_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          supplier_id: string;
          delivery_rating?: number;
          quality_rating?: number;
          communication_rating?: number;
          on_time_deliveries?: number;
          total_deliveries?: number;
          average_delivery_days?: number;
          last_rated_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          supplier_id?: string;
          delivery_rating?: number;
          quality_rating?: number;
          communication_rating?: number;
          on_time_deliveries?: number;
          total_deliveries?: number;
          average_delivery_days?: number;
          last_rated_at?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      user_role: 'admin' | 'store_manager' | 'procurement_manager' | 'warehouse_staff';
      movement_type: 'purchase' | 'sale' | 'adjustment' | 'transfer' | 'return';
      po_status: 'pending' | 'approved' | 'ordered' | 'received' | 'cancelled';
      notification_type: 'low_stock' | 'expiry_alert' | 'order_delayed' | 'new_supplier' | 'po_approved' | 'budget_alert';
    };
  };
};

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];

export type InsertTables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert'];

export type UpdateTables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update'];
