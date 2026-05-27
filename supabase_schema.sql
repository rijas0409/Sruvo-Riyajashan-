-- SUPABASE DATABASE SCHEMA FOR SRUVO
-- Copy and paste this into your Supabase SQL Editor (found in the sidebar of your Supabase project)

-- 1. Enable UUID Extension (required for primary keys)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. CREATE EARLY ACCESS TABLE
CREATE TABLE IF NOT EXISTS early_access (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  city TEXT,
  role TEXT, -- 'owner', 'vet', 'breeder'
  referral_code TEXT UNIQUE,
  referred_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. CREATE VETERINARY PARTNERS TABLE
CREATE TABLE IF NOT EXISTS veterinary_partners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name TEXT NOT NULL,
  clinic_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  qualification TEXT NOT NULL,
  experience TEXT NOT NULL,
  location TEXT NOT NULL,
  license_no TEXT NOT NULL,
  clinic_address TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. CREATE SUPPORT TICKETS TABLE
CREATE TABLE IF NOT EXISTS support_tickets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  admin_response TEXT,
  responded_at TIMESTAMPTZ,
  conversation JSONB DEFAULT '[]', -- Added for real-time chat history
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. SET UP ROW LEVEL SECURITY (RLS)
-- This allows anyone to submit forms but only authenticated admins to see data

-- Enable RLS for all tables
ALTER TABLE early_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE veterinary_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;

-- POLICIES FOR EARLY ACCESS
CREATE POLICY "Enable insert for everyone" ON early_access FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable read for admin" ON early_access FOR SELECT USING (auth.role() = 'authenticated');

-- POLICIES FOR VETERINARY PARTNERS
CREATE POLICY "Enable insert for everyone" ON veterinary_partners FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable read for admin" ON veterinary_partners FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Enable update for admin" ON veterinary_partners FOR UPDATE USING (auth.role() = 'authenticated');

-- POLICIES FOR SUPPORT TICKETS
CREATE POLICY "Enable insert for everyone" ON support_tickets FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable read for admin" ON support_tickets FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Enable update for admin" ON support_tickets FOR UPDATE USING (auth.role() = 'authenticated');
CREATE POLICY "Enable delete for admin" ON support_tickets FOR DELETE USING (auth.role() = 'authenticated');
