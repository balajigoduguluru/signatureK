Purpose: Setup & Development · Status: Active · Last updated: 2026-07-18

# Setup Guide

## Prerequisites
- Node.js (v20+ recommended)
- Git
- Supabase account (for local database linkage or remote database)

## Step-by-Step Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd signature-k
   ```

2. **Install Dependencies**
   The project uses `npm` as its package manager.
   ```bash
   npm install
   ```

3. **Environment Variables**
   Copy the example environment file and fill in your Supabase credentials:
   ```bash
   cp .env.example .env.local
   ```
   *Note: Ensure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are accurately populated from your Supabase dashboard.*

4. **Run the Development Server**
   Start the Next.js development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Database Migrations
To push the initial schema and seed data to your local/remote Supabase instance:
```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```
