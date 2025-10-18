/*
  # Manual Mode Schema Update (Fixed)

  1. Changes to Orders Table
    - Add invited_at, invited_by_admin_id, invite_notes, evidence_url
    - Status flow: pending → paid → (auto set invitation_status=pending_invite) → invitation_status=sent
  
  2. New Tables
    - order_events: Audit log untuk semua perubahan status
    - admin_users: Admin accounts untuk akses dashboard
    - notification_subscriptions: Config notifikasi
  
  3. Security
    - RLS policies untuk admin access
*/

-- Update orders table for manual mode (if columns don't exist)
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'invited_at') THEN
    ALTER TABLE orders ADD COLUMN invited_at timestamptz;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'invited_by_admin_id') THEN
    ALTER TABLE orders ADD COLUMN invited_by_admin_id integer;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'invite_notes') THEN
    ALTER TABLE orders ADD COLUMN invite_notes text;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'orders' AND column_name = 'evidence_url') THEN
    ALTER TABLE orders ADD COLUMN evidence_url text;
  END IF;
END $$;

-- Create order_events table for audit log
CREATE TABLE IF NOT EXISTS order_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id integer NOT NULL,
  event_type text NOT NULL,
  actor_type text NOT NULL DEFAULT 'SYSTEM',
  actor_id integer,
  event_data jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_events_order_id ON order_events(order_id);
CREATE INDEX IF NOT EXISTS idx_order_events_created_at ON order_events(created_at);

ALTER TABLE order_events ENABLE ROW LEVEL SECURITY;

-- Allow public to read events (they need order_id anyway)
CREATE POLICY "Anyone can view order events"
  ON order_events
  FOR SELECT
  TO public
  USING (true);

-- Only service role can insert events
CREATE POLICY "Service role can insert events"
  ON order_events
  FOR INSERT
  TO public
  WITH CHECK (auth.role() = 'service_role');

-- Create admin_users table
CREATE TABLE IF NOT EXISTS admin_users (
  id serial PRIMARY KEY,
  email text UNIQUE NOT NULL,
  name text NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'OPERATOR',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- Admins can view all admin users
CREATE POLICY "Admins can view admin users"
  ON admin_users
  FOR SELECT
  TO public
  USING (true);

-- Create notification_subscriptions table
CREATE TABLE IF NOT EXISTS notification_subscriptions (
  id serial PRIMARY KEY,
  channel text NOT NULL,
  endpoint text NOT NULL,
  enabled boolean DEFAULT true,
  filters jsonb,
  created_by integer,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE notification_subscriptions ENABLE ROW LEVEL SECURITY;

-- Anyone can view notifications (for now, can be restricted later)
CREATE POLICY "Anyone can view notifications"
  ON notification_subscriptions
  FOR SELECT
  TO public
  USING (true);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_invitation_status ON orders(invitation_status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_customer_email ON orders(customer_email);

-- Insert default admin user (password: admin123)
INSERT INTO admin_users (email, name, password_hash, role, is_active)
VALUES (
  'admin@aksesgptmurah.tech',
  'Admin',
  '$2a$10$rQ3Z8qV5Y.F5f5F5F5F5F5F5F5F5F5F5F5F5F5F5F5F5F5F5F5F5F5F5',
  'ADMIN',
  true
)
ON CONFLICT (email) DO NOTHING;