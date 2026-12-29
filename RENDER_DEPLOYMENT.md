# Deploying "My College" on Render (Step-by-Step Guide)

This guide walks you through deploying **My College** on **Render** in simple English using three free/managed services:

1. **PostgreSQL Database** (`my-college-db`)
2. **Backend Web Service** (`server/` folder)
3. **Frontend Static Site** (`client/` folder)

> **Important:** Make sure your project is pushed to a GitHub repository first (without `.env`, `node_modules/`, or `dist/`).

---

## Step 1: Create the PostgreSQL Database on Render

1. Log in to [render.com](https://dashboard.render.com).
2. Click **New +** -> **PostgreSQL**.
3. Fill in:
   - **Name:** `my-college-db`
   - **Database:** `my_college_db`
   - **User:** `my_college_user` (or leave default)
   - **Region:** Pick the region closest to you (use the **same region** for your backend!).
   - **Plan:** Free (or your preferred plan).
4. Click **Create Database** and wait until status is **Available**.
5. Open the database page and copy the **Internal Database URL** (starts with `postgresql://...`).

---

## Step 2: Deploy the Backend (`server` folder) as a Web Service

1. Click **New +** -> **Web Service**.
2. Connect your GitHub repository.
3. Fill in these exact settings:
   - **Name:** `my-college-backend`
   - **Region:** Same region as your PostgreSQL database
   - **Root Directory:** `server`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** Free (or your preferred plan)
4. Scroll to **Advanced** -> **Health Check Path:** `/api/health`
5. Under **Environment Variables**, add:

| Key | Value |
| :--- | :--- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Paste the **Internal Database URL** from Step 1 |
| `DB_SSL` | `true` |
| `JWT_SECRET` | A long random secret (32+ characters, e.g. generated with a password manager) |
| `JWT_EXPIRES_IN` | `1d` |
| `CLIENT_URL` | Leave blank for a moment — paste your frontend URL after Step 3! |
| `AUTO_INIT_DB` | `true` *(creates all 25 tables automatically on startup — essential on Render Free tier)* |
| `AUTO_SEED_DB` | `true` *(adds sample departments, courses, faculty, students & admin — safe to re-run)* |
| `ADMIN_NAME` | `Dr. Eleanor Vance` |
| `ADMIN_EMAIL` | Your chosen admin login email |
| `ADMIN_PASSWORD` | Your chosen strong admin password |
| `DEMO_DEFAULT_PASSWORD` | Password for sample student/faculty accounts |
| `MAX_UPLOAD_MB` | `5` |

6. Click **Create Web Service** and wait for it to finish deploying.
7. Copy your live backend URL (for example: `https://my-college-backend.onrender.com`).
8. **Test your backend and database** by opening these in Chrome:
   - `https://my-college-backend.onrender.com/api/health` -> should show `"status": "ok"`
   - `https://my-college-backend.onrender.com/api/health/db` -> should show `"database": "connected"` and `"tables": 25`

*(Tip: Once the first deploy succeeds and creates the tables, you can optionally change `AUTO_INIT_DB` and `AUTO_SEED_DB` to `false` so future restarts are faster. Leaving them `true` is also safe because both scripts are idempotent.)*

---

## Step 3: Deploy the Frontend (`client` folder) as a Static Site

1. Click **New +** -> **Static Site**.
2. Connect the same GitHub repository.
3. Fill in these exact settings:
   - **Name:** `my-college-frontend`
   - **Root Directory:** `client`
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `dist`
4. Under **Environment Variables**, add:

| Key | Value |
| :--- | :--- |
| `VITE_API_URL` | `https://YOUR-BACKEND-NAME.onrender.com/api` *(replace with your real Step 2 URL)* |

5. Click **Create Static Site**.
6. After it deploys, open **Redirects/Rewrites** in the left menu of your Static Site and confirm this rule exists (needed so refreshing `/login`, `/student`, `/faculty`, `/admin` never gives a 404):
   - **Source:** `/*`
   - **Destination:** `/index.html`
   - **Action:** `Rewrite`
7. Copy your live frontend URL (for example: `https://my-college-frontend.onrender.com`).

---

## Step 4: Connect CORS Between Backend and Frontend

1. Go back to your **Backend Web Service** (`my-college-backend`) -> **Environment**.
2. Set `CLIENT_URL` to your exact frontend URL from Step 3 (no trailing slash needed, though the code trims it automatically):
   ```text
   CLIENT_URL=https://my-college-frontend.onrender.com
   ```
3. Save changes — Render will automatically redeploy the backend.

---

## Step 5: Verify Everything Works

Open your frontend URL in Chrome and check:
- Homepage loads departments, faculty, notices, events, gallery, and stats from PostgreSQL.
- **Login** works for Admin (`ADMIN_EMAIL` / `ADMIN_PASSWORD`), Faculty (`sarah.jenkins@mycollege.edu`), and Student (`aarav.patel@mycollege.edu`).
- **Register** creates a new student account in PostgreSQL and redirects to `/student`.
- Refreshing any dashboard route (e.g. `/admin/students`, `/student/attendance`, `/faculty/results`) loads properly without a 404.
- **Campus Connect** sends and loads private messages.

---

## Important Note About Render Free Tier

- **Cold Starts:** Free Web Services sleep after ~15 minutes of inactivity. The first request after sleep may take 30–60 seconds.
- **Uploaded Files:** Render's Free Web Service uses an ephemeral filesystem — files uploaded to `/uploads` (avatars/assignment attachments) are cleared on restart or redeploy. For permanent file storage later, connect Cloudinary or Amazon S3.
- **Optional Blueprint:** This repo includes [render.yaml](render.yaml) if you prefer creating all three services in one click via **New + -> Blueprint**.
