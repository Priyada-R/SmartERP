# SSKD ERP Production Deployment Guide

Follow this guide to deploy your full-stack SSKD ERP application with production best practices.

---

## 1. Database Setup (Supabase)

1. Open your **Supabase Dashboard** -> go to your project `ddohjhciahtkvepynbkh`.
2. Go to **SQL Editor** -> copy and run the entire [schema.sql](schema.sql) query.
3. Verify that Row-Level Security (RLS) is configured or disabled for ease of development:
   ```sql
   ALTER TABLE companies DISABLE ROW LEVEL SECURITY;
   ALTER TABLE ledgers DISABLE ROW LEVEL SECURITY;
   ALTER TABLE stock_items DISABLE ROW LEVEL SECURITY;
   ALTER TABLE vouchers DISABLE ROW LEVEL SECURITY;
   ALTER TABLE voucher_items DISABLE ROW LEVEL SECURITY;
   ALTER TABLE stock_transactions DISABLE ROW LEVEL SECURITY;
   ```

---

## 2. Deploying Backend (Express API)

You can deploy the backend to **Render**, **Railway**, or any containerized server platform.

### Option A: Render (Easiest)
1. Go to [Render](https://render.com/) and create a free account.
2. Click **New +** -> select **Web Service**.
3. Link your GitHub repository (`https://github.com/Priyada-R/SmartERP`).
4. Set the following configurations:
   - **Name**: `sskd-erp-api`
   - **Root Directory**: `backend`
   - **Environment**: `Docker` (Render will automatically detect the production `Dockerfile` in the root directory)
5. Under **Environment Variables**, add:
   - `PORT` = `5000`
   - `NODE_ENV` = `production`
   - `SUPABASE_URL` = `https://ddohjhciahtkvepynbkh.supabase.co`
   - `SUPABASE_KEY` = `your_supabase_service_role_key` (This is found under Supabase Project Settings -> API)
6. Click **Deploy Web Service**. Render will build your Docker image and expose a public URL (e.g. `https://sskd-erp-api.onrender.com`).

---

## 3. Deploying Frontend (Next.js)

The frontend is optimized for **Vercel**.

### Step 1: Import Project to Vercel
1. Go to [Vercel](https://vercel.com/) and sign in with GitHub.
2. Click **Add New** -> **Project**.
3. Import your GitHub repository (`SmartERP`).
4. Edit the following project settings:
   - **Framework Preset**: `Next.js`
   - **Root Directory**: `frontend`
5. Expand **Environment Variables** and insert:
   - `NEXT_PUBLIC_API_URL` = `https://sskd-erp-api.onrender.com` (Your backend service URL from Render)
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://ddohjhciahtkvepynbkh.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `your_supabase_anon_public_key`
6. Click **Deploy**. Vercel will optimize your build, run compilation checks, and launch the site.

---

## 4. Production Best Practices & Security Checklist

- [ ] **Supabase Email Confirmations**: If you have disabled email confirmations, you can turn them back on in the Supabase Dashboard -> Auth -> Providers -> Email once your email SMTP server is configured.
- [ ] **HTTPS Enforcements**: Both Render and Vercel automatically enforce SSL (HTTPS) for all connections.
- [ ] **Docker Cache Optimization**: The multi-stage build scripts we created automatically keep builds light (~100MB instead of ~1GB) by copying only the standalone binaries.
