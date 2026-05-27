# 🚀 Sruvo Supabase Setup Guide

Since we have migrated from Firebase to Supabase, you need to perform the following steps to ensure all features (Early Access, Partners, Contact Form, and Admin Panel) work seamlessly on **Vercel** and locally.

## 1. Database Schema Setup (CRITICAL)
Your Supabase project needs specific tables to store data. 

1. Go to your [Supabase Dashboard](https://supabase.com/dashboard).
2. Open your project.
3. Click on the **SQL Editor** in the left sidebar.
4. Click "New Query".
5. **Copy the content of `supabase_schema.sql`** (from this project) and paste it into the editor.
6. Click **Run**.

This will create:
- `early_access` table for waitlist signups.
- `veterinary_partners` table for partner applications.
- `support_tickets` table for contact form messages.

## 2. Row Level Security (RLS)
The script above already includes RLS policies. They ensure:
- **Anonymous users** can insert data (submit forms).
- **Authenticated users (Admins)** can read and manage the data.

## 3. Vercel Environment Variables
Go to **Vercel Project Settings** -> **Environment Variables** and add:

| Variable | Value |
| :--- | :--- |
| `VITE_SUPABASE_URL` | `https://ljqqaqncudhjbxffmnxu.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | (Your Anon Key) |
| `SUPABASE_SERVICE_ROLE_KEY` | (Your Service Role Key - found in Settings -> API) |
| `GMAIL_USER` | `noreply.sruvo@gmail.com` |
| `GMAIL_APP_PASSWORD` | `bdybsdtrafwhqvue` |

> **Note**: For `GMAIL_APP_PASSWORD`, enter it without any spaces.

## 4. Supabase Authentication Configuration
To make the Admin Dashboard and Password Reset work:

1. In Supabase Dashboard, go to **Authentication** -> **URL Configuration**.
2. **Site URL**: `https://sruvo.vercel.app`
3. **Redirect URLs**: Add `https://sruvo.vercel.app/admin?view=resetPassword`
4. Add `https://sruvo.vercel.app/admin`

## 5. Enable Email Auth
Ensure "Email Auth" is enabled in **Authentication** -> **Providers**.

## Troubleshooting Blank Pages
If the page is blank:
- Open Browser Console (Right-click -> Inspect -> Console).
- Check for errors like "Supabase credentials missing".
- Ensure you have redeployed the project AFTER adding environment variables in Vercel.
