# Supabase Setup Guide for Sruvo

To fix the "Failed to fetch" errors during form submission, you need to ensure your Supabase project is correctly configured with the required tables and Row Level Security (RLS) policies.

## 1. Environment Variables

Ensure your `.env` (or environment settings in AI Studio) has these keys:
- `VITE_SUPABASE_URL`: Your Supabase Project URL
- `VITE_SUPABASE_ANON_KEY`: Your Supabase Anon/Public Key

## 2. Create Tables

Go to your Supabase Dashboard -> **SQL Editor** and run the following commands:

### Create Early Access Table
```sql
CREATE TABLE IF NOT EXISTS early_access (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL,
  role TEXT NOT NULL,
  referral_code TEXT UNIQUE NOT NULL,
  referred_by TEXT REFERENCES early_access(referral_code),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE early_access ENABLE ROW LEVEL SECURITY;

-- Allow anonymous inserts (for the signup form)
CREATE POLICY "Allow anonymous inserts" ON early_access FOR INSERT WITH CHECK (true);

-- Allow anonymous selects (to check for existing emails and count referrals)
CREATE POLICY "Allow anonymous selects" ON early_access FOR SELECT USING (true);
```

### Create Veterinary Partners Table
```sql
CREATE TABLE IF NOT EXISTS veterinary_partners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  full_name TEXT NOT NULL,
  clinic_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT NOT NULL,
  qualification TEXT NOT NULL,
  experience TEXT NOT NULL,
  location TEXT NOT NULL,
  license_no TEXT NOT NULL,
  clinic_address TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE veterinary_partners ENABLE ROW LEVEL SECURITY;

-- Allow anonymous inserts (for the partner application form)
CREATE POLICY "Allow anonymous inserts" ON veterinary_partners FOR INSERT WITH CHECK (true);
```

## 3. Verify RLS Policies

If you are still getting errors, it is likely because **Row Level Security (RLS)** is enabled but no policy allows the "anon" key to insert data. Ensure you have the `INSERT` policies created as shown above.

## common "Failed to fetch" causes:
1. **Invalid URL/Key**: Double check your Supabase credentials.
2. **Missing Tables**: If the table doesn't exist, Supabase returns an error that often triggers "Failed to fetch" in the browser.
3. **RLS Blocks**: If RLS is ON but no policy exists, the request is rejected.
