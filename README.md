# SubTrack — Student Subscription & Recurring Bill Tracker

A production-ready MERN stack web application built for Indian students to track recurring bills in INR (`₹`), split shared hostel/roommate subscriptions, forecast 6-month cashflow, monitor 7-day renewal alerts, catch unused plans with Cost-Per-Use waste flags, and enforce a per-user monthly budget cap.

---

## Key Features

- **Private User Accounts + 1-Click Instant Demo:** Register/login with bcrypt + JWT authentication (each user gets isolated MongoDB storage and a persisted Monthly Budget Cap), or launch the pre-seeded Demo Account in one click.
- **Roommate & Shared Plan Splitting:** Split shared Wi-Fi, OTT, or AI plans 2–6 ways so KPIs, charts, and budgets track your actual personal INR share.
- **6-Month Cashflow Forecast & Category Breakdown:** Interactive Recharts Donut (by category) and 6-month stacked BarChart showing monthly recurring bills plus annual renewal spikes.
- **7-Day Renewal Queue + 1-Click Mark Paid:** Color-coded renewal countdowns (`Due Today`, `In 2 days`) with a 1-click **Mark Paid** action that advances the next renewal date by 1 cycle.
- **Cost-Per-Use & Waste Radar:** Automatically flags `Active` plans marked `Rarely` or `Unused` with `"Consider Cancelling — Save ₹X/yr"` and 1-click **Pause** / **Cancel**.
- **Quick Student Presets & CSV Export:** Add popular student plans in 1 click inside the modal, and export a formatted CSV expense report anytime.

---

## Tech Stack

- **Frontend (`client/`):** React.js (Vite), React Router, Tailwind CSS, Recharts, Lucide React, Axios
- **Backend (`server/`):** Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, Express Validator, CORS, Dotenv
- **Database:** MongoDB (with automatic demo user & subscription seeding + embedded `mongodb-memory-server` fallback when no local `mongod` is running)

---

## Local Setup & Run Commands

### 1. Start the Backend (`server/`)
```bash
cd server
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
npm run dev
```
- API runs on `http://localhost:5000`
- Health check: `GET http://localhost:5000/api/health`

### 2. Start the Frontend (`client/`)
```bash
cd client
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
npm run dev
```
- App runs on `http://localhost:5173`

---

## 3-Step Cloud Deployment Guide

### Step 1: Database — MongoDB Atlas
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user, allow network access (`0.0.0.0/0` for Render), and copy your connection string:
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/subtrack?retryWrites=true&w=majority`

### Step 2: Backend — Render
1. Create a new **Web Service** on [Render](https://render.com) pointing to this repository with Root Directory set to `server`.
2. Set Build Command to `npm install` and Start Command to `npm start`.
3. Add Environment Variables:
   - `NODE_ENV=production`
   - `MONGO_URI=<your-atlas-connection-string>`
   - `JWT_SECRET=<long-random-secret>`
   - `CLIENT_URL=<your-vercel-app-url>` (update once Step 3 finishes)

### Step 3: Frontend — Vercel
1. Import this repository into [Vercel](https://vercel.com) with Root Directory set to `client`.
2. Add Environment Variable:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
3. Deploy — `client/vercel.json` handles SPA rewrites automatically so refreshing routes like `/dashboard` or `/login` never returns a 404.
