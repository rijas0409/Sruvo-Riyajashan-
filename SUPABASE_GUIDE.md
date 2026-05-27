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

-- Allow anonymous inserts
CREATE POLICY "Allow anonymous inserts" ON veterinary_partners FOR INSERT WITH CHECK (true);
```

### Create Support Tickets Table
```sql
CREATE TABLE IF NOT EXISTS support_tickets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  admin_response TEXT,
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;

-- Allow anonymous inserts (from contact form)
CREATE POLICY "Allow inserts" ON support_tickets FOR INSERT WITH CHECK (true);

-- Allow authenticated reads/updates (for admin dashboard)
CREATE POLICY "Allow admin access" ON support_tickets FOR ALL USING (auth.role() = 'authenticated');
```

## 3. Vercel & Authentication Setup

To make Auth and Password Reset work seamlessly on Vercel:

1. **Supabase Dashboard Settings**:
   - Go to **Authentication** -> **URL Configuration**.
   - **Site URL**: Set to `https://sruvo.vercel.app`.
   - **Redirect URLs**: Add `https://sruvo.vercel.app/admin?view=resetPassword`.

2. **Vercel Environment Variables**:
   Add these in your Vercel Project Settings:
   - `VITE_SUPABASE_URL`: `https://ljqqaqncudhjbxffmnxu.supabase.co/rest/v1/`
   - `VITE_SUPABASE_ANON_KEY`: (Your Anon Key)
   - `SUPABASE_SERVICE_ROLE_KEY`: (Your Service Role Key)
   - `GMAIL_USER`: (Your email)
   - `GMAIL_APP_PASSWORD`: (Your app password)

## 4. Password Reset Flow
The reset link sent to your email will now redirect to `https://sruvo.vercel.app/admin?view=resetPassword`. The app will automatically detect this and show the "Set New Password" screen.

## 5. troubleshooting
1. **RLS Blocks**: Ensure policies allow `INSERT` for the public.
2. **Redirects**: If reset doesn't work, ensure the Vercel URL is in Supabase "Redirect URLs".
