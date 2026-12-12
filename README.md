# Million At Stake (MAS) — Entrepreneurship Cell, IIT Kharagpur

Official **Million At Stake (10th Edition · Global Entrepreneurship Summit 2027)** web platform built with **React 19, TypeScript, Vite 6, Three.js WebGL, Tailwind CSS v4, Framer Motion, Supabase Realtime & Storage, and SheetJS (`xlsx`)**.

## Local Development

```bash
npm install
npm run dev
```

- **Main Website**: `http://localhost:5173/`
- **Secured Admin Portal**: `http://localhost:5173/admin` (or click **Admin** in the Navbar / **Admin Portal** in the Contact section)
  - **Testing Email**: Any valid email address (e.g. `admin@ecell-iitkgp.org`)
  - **Testing Password**: `GES_Machaenge`

---

## Connecting Supabase (Database, Pitch Deck Storage & Realtime Updates)

1. **Create a Supabase Project**
   - Sign in at [https://supabase.com/dashboard](https://supabase.com/dashboard) and click **New Project**.
2. **Run the Database & Storage Schema**
   - Open **SQL Editor → New Query** in your Supabase dashboard.
   - Paste the entire contents of [`supabase/schema.sql`](./supabase/schema.sql) and click **Run**.
   - This creates:
     - `public.mas_registrations` table with Row Level Security policies
     - `supabase_realtime` WebSocket publication so the Admin Portal updates live as startups register
     - `pitch-decks` Storage bucket (up to 25 MB per file) for direct pitch deck uploads
3. **Configure Environment Variables**
   - In Supabase, open **Project Settings → API** and copy your **Project URL** and **`anon` `public` API Key**.
   - Copy `.env.example` to `.env` in the project root:
     ```env
     VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
     VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_PUBLIC_KEY
     ```
   - Restart `npm run dev` locally. For **Vercel** deployments, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Vercel Project → Settings → Environment Variables** and redeploy.

---

## Strict Bulk Import Column Format (Admin Portal)

Bulk imports via **Google Sheet Link**, **CSV**, or **XLSX** are strictly validated and will only be inserted into the database when the spreadsheet's 10 column headers match the showcasing table in exact name and order:

1. `Email`
2. `Name of the Startup`
3. `Category`
4. `Founding Year`
5. `Startup Summary`
6. `Competitor Startups`
7. `Previous Funding`
8. `Startup Website Link`
9. `Pitch Deck`
10. `Based Out Of`

You can download pre-formatted `.CSV` and `.XLSX` templates directly inside `/admin` → **Add Sheet / CSV / XLSX**.
