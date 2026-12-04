# 🐄 Dairy Manager

**A cloud-based farm management platform, custom built for Collins Dairy Farm.**

![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=for-the-badge&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)

Dairy Manager is a multi-tenant web application that replaces paper records with a real-time, mobile-responsive dashboard. It tracks herd lineage, milk production, health metrics, breeding cycles, feed inventory and finances, all protected by strict role-based access control (RBAC) enforced in the database.

## Table of contents

- [Features](#-features)
- [Roles and permissions](#-roles-and-permissions)
- [Architecture and security](#-architecture-and-security)
- [Tech stack](#-tech-stack)
- [Getting started](#-getting-started-local-development)
- [Project structure](#-project-structure)
- [Deployment](#-deployment)
- [Troubleshooting](#-troubleshooting)
- [Support](#-support)
- [License](#-license)

## ✨ Features

### 📊 Dashboard
- Personalised greeting with quick herd totals.
- **Important Updates hub:** one place for missed milk logs, low feed stock and overdue calvings.

### 🐄 Herd and lineage management
- **Cow profiles:** breed, weight, Body Condition Score (BCS) and status, with full create, edit and delete.
- **Mother-calf linking:** newborns are linked to their mothers.
- **Calves page:** a dedicated view for young stock, weaning and lineage.
- **Photo uploads:** animal photos stored in Supabase Storage.

### 🥛 Milk production
- **Daily logs** by session: AM, midday and PM.
- **Interactive charts** (daily, weekly, monthly) showing yield trends and percentage change, built with Recharts.
- **Sales and approvals:** staff record end-of-day milk sales, which go to the Owner or Manager for approval before counting towards income.

### 🧬 Breeding and maternity
- **AI tracking:** artificial insemination records, with the expected calving date calculated automatically as **AI date + 283 days**.
- **Maternity Pen alerts:** cows are flagged automatically at **60 days** before calving (Dry Off) and **21 days** before calving (Steaming).
- **Mark as Calved:** creates the newborn calf's profile and returns the mother to the milking herd.

### 🩺 Health and vet records
- **Vitals:** log weight, temperature and BCS.
- **Clinical alerts:** visible warnings for fever (39.5 °C or higher) or hypothermia.
- **Withdrawal management:** track drug withdrawal periods so milk is not sold too early.
- **Auto-expensing:** vet costs are logged automatically as pending expenses.

### 🌾 Feed and inventory
- **Stock management:** track feed bags, bales and supplements, with reorder-level alerts.
- **Consumption logging:** deduct stock for specific cows or in bulk for calves.
- **End of Day Audit:** staff enter physical counts, which are reconciled against system records. Variances are saved to a permanent Audit History and a report is sent to the Owner.

### 💰 Finances (Owner and Manager)
- **Profit and loss:** record milk sales and expenses to see net profit.
- **Approval log:** staff actions such as vet bills, feed restocks and sales create pending records that need Owner or Manager approval.

### 📄 Reports
- Printable summaries for milk, health, breeding, feed, calves and finances.

### 💬 Communication and settings
- **Real-time chat:** a farm-wide chat powered by Supabase Realtime.
- **User profiles:** update your name, upload a profile picture and change your password.
- **Worker numbers:** unique IDs generated automatically in sequence (`WRK-001`, `WRK-002`, ...).

## 👥 Roles and permissions

| Role | Sees finances | Approves requests | Notes |
| --- | --- | --- | --- |
| `owner` | Yes | Yes | Full access to every module. |
| `manager` | Yes | Yes | Full access to every module. |
| `staff` | No | No | Can log milk, health and feed, and view cows. Sales, feed restocks and expenses are submitted for approval. |

## 🛡️ Architecture and security

Dairy Manager is multi-tenant, and data isolation is the top priority.

- **Row Level Security (RLS):** enabled on every PostgreSQL table. Users can only read and write rows whose `farm_id` matches their own profile.
- **Role enforcement:** the Postgres helper functions `current_farm_id()` and `current_role()` identify the signed-in user's farm and role inside RLS policies, so permissions hold even if someone bypasses the interface.
- **Client keys:** the browser only receives the Supabase project URL and the publishable (anon) key. This is safe because RLS controls access.
- **Installable:** a web app manifest lets users add the app to their phone's home screen.

> **Never** put a Supabase secret key or `service_role` key in a `VITE_` variable. Anything prefixed with `VITE_` is bundled into the public JavaScript.

## 🚀 Tech stack

| Area | Technology |
| --- | --- |
| Frontend | React 18, TypeScript, Vite |
| Routing | React Router DOM |
| Styling | Tailwind CSS (custom emerald, orange and peach theme) |
| Icons | Lucide React |
| Charts | Recharts |
| Database | Supabase (PostgreSQL) |
| Authentication | Supabase Auth |
| Storage | Supabase Storage (animal photos and avatars) |
| Real-time | Supabase Realtime channels |
| Hosting | Vercel |

## 💻 Getting started (local development)

### Prerequisites

- Node.js 18 or later
- A [Supabase](https://supabase.com) account and project

### 1. Clone the repository

```bash
git clone https://github.com/Doncarlos5/Dairy-Farm.git
cd Dairy-Farm
npm install
```

### 2. Configure environment variables

Create a file named `.env.local` in the project root:

```bash
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your-publishable-key>
```

| Variable | Where to find it |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase dashboard → Project Settings → API → Project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase dashboard → Project Settings → API → publishable (anon) key |

Do not wrap values in quotes or add a trailing slash to the URL. Never commit `.env.local` to Git.

### 3. Set up the database

Run the SQL scripts in the `/supabase` folder (or from your project documentation) in the Supabase SQL Editor to set up:

- Core tables (`farms`, `profiles`, `cows`, `milk_records`, and so on)
- Row Level Security (RLS) policies
- Database functions, for example `current_farm_id()` and `generate_worker_number()`
- Storage buckets for `avatars` and `cow-photos`

### 4. Run the app

```bash
npm run dev       # start the dev server
npm run build     # production build into dist/
npm run preview   # preview the production build locally
```

The app is available at <http://localhost:5173>.

## 📁 Project structure

```text
src/
├── app/            # React Router configuration
├── components/     # Reusable UI components (Card, etc.)
├── features/       # Domain-specific modules
│   ├── auth/       # Login, signup, context, protected routes
│   ├── breeding/   # Maternity Pen and breeding logs
│   ├── calves/     # Young stock management
│   ├── cows/       # Herd profiles and management
│   ├── dashboard/  # Analytics and alerts
│   ├── feed/       # Inventory and consumption audits
│   ├── finances/   # Income, expenses and audit logs
│   ├── health/     # Vet records and vitals
│   ├── milk/       # Production logs and charts
│   └── reports/    # Printable PDF-style reports
├── lib/            # Supabase client, schemas, helpers
└── main.tsx        # Application entry point
```

## 🌐 Deployment

The app is deployed on **Vercel** at <https://dairy-farm-eight-flax.vercel.app>.

### Vercel settings

1. **Framework Preset:** Vite. **Output Directory:** `dist`.
2. Under Settings → Environment Variables, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the Production environment. Choose the **Config** type, since these values are public by design.
3. **Redeploy after changing any variable.** Vite reads `VITE_*` values at build time, so existing deployments keep the old values.

### Single-page app routing

React Router handles routes such as `/login` in the browser. Vercel needs a rewrite so that opening or refreshing those URLs doesn't return a 404. Keep this `vercel.json` in the project root:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

### Supabase Auth settings

In Supabase → Authentication → URL Configuration:

- **Site URL:** `https://dairy-farm-eight-flax.vercel.app`
- **Redirect URLs:** `https://dairy-farm-eight-flax.vercel.app/**`

Supabase's built-in email service is heavily rate limited and only delivers to members of your Supabase organisation. For real users, configure **Custom SMTP** under Authentication → Emails → SMTP Settings.

### Email templates

Customise sign-up and password reset emails under Authentication → Emails → Templates. Keep the `{{ .ConfirmationURL }}` placeholder in each template, or the link will not work.

## 🛠️ Troubleshooting

| Symptom | Likely cause and fix |
| --- | --- |
| "Failed to fetch", console shows `ERR_NAME_NOT_RESOLVED` | `VITE_SUPABASE_URL` is wrong or missing, or the Supabase project is paused. Check the variable, restore the project, then redeploy. |
| "No API key found" | The key variable is missing or named differently from what the code reads. It must be `VITE_SUPABASE_PUBLISHABLE_KEY`. Redeploy after fixing. |
| `404 NOT_FOUND` on `/login` or other routes | The `vercel.json` rewrite is missing. See [Single-page app routing](#single-page-app-routing). |
| Works in a private window but not in the normal browser or phone | Old cached files or a stale service worker. Clear site data for the app's domain and reload. |
| "Error sending recovery email" | Email rate limit hit or SMTP not configured. Check Supabase → Logs → Auth, wait out the limit, or set up Custom SMTP. |
| Reset email never arrives for a user | The account may have been deleted. The user needs to register again. |

## 📬 Support

For help, contact: `[add support email]`

## 📜 License

This project is proprietary and built specifically for Collins Dairy Farm. Unauthorized distribution or commercial use is prohibited.