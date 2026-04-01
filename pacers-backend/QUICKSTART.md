# ⚡ Quick Start Checklist

Complete these steps in order to get PACERS backend running:

## ✅ Phase 1: Install Dependencies (5 minutes)

- [ ] **Install Node.js 16+**
  - Download from https://nodejs.org
  - Run installer, verify with `node --version`

- [ ] **Install PostgreSQL 12+**
  - Download from https://www.postgresql.org/download
  - Follow installer (remember your password!)
  - Verify installation

- [ ] **Install npm packages**
  ```bash
  cd C:\Users\Rutu\Desktop\pacers-backend
  npm install
  ```
  - Wait for "added XX packages" message

---

## ✅ Phase 2: Database Setup (5 minutes)

- [ ] **Start PostgreSQL Service**
  - Press Win + R
  - Type `services.msc`
  - Find PostgreSQL → Right-click → Start

- [ ] **Create Database**
  - Press Win + R
  - Search "SQL Shell (psql)" or open Command Prompt
  - Type: `psql -U postgres`
  - Enter password when prompted
  - Run:
    ```sql
    CREATE DATABASE pacers_db;
    \c pacers_db
    ```

- [ ] **Load Schema**
  - Copy all content from `schema.sql`
  - Paste into psql terminal
  - Verify no errors

- [ ] **Verify Tables**
  ```sql
  \dt
  ```
  Should show: clubs, runners, runs, signups, users

---

## ✅ Phase 3: Configuration (2 minutes)

- [ ] **Edit `.env` file** with your PostgreSQL password:
  ```env
  DB_USER=postgres
  DB_PASSWORD=YOUR_PASSWORD_HERE
  DB_HOST=localhost
  DB_PORT=5432
  DB_NAME=pacers_db
  PORT=5000
  NODE_ENV=development
  JWT_SECRET=pacers_ultra_secret_key_2026
  FRONTEND_URL=http://localhost:5500
  ```

---

## ✅ Phase 4: Start Backend (1 minute)

- [ ] **Start Server**
  ```bash
  npm start
  ```
  
- [ ] **Verify Output**
  Should see:
  ```
  🏃 PACERS Backend running on port 5000
  📍 http://localhost:5000
  ✅ API Health: http://localhost:5000/api/health
  ```

---

## ✅ Phase 5: Test API (2 minutes)

- [ ] **Check Health**
  - Open browser → `http://localhost:5000/api/health`
  - Should see JSON response

- [ ] **Get All Clubs**
  - Open browser → `http://localhost:5000/api/clubs`
  - Should see list of 6 clubs

- [ ] **Additional Testing**
  - Use Postman/Thunder Client
  - Test POST `/api/runners/register`
  - Test POST `/api/admins/login`

---

## ✅ Phase 6: Connect Frontend (10 minutes)

- [ ] **Frontend already running?**
  - If not, open another terminal and run:
    ```bash
    cd C:\Users\Rutu\Desktop\pacers-site
    python -m http.server 5500
    ```

- [ ] **Update Frontend JavaScript**
  - Modify `index.html` to call API endpoints
  - Change hardcoded club data to fetch from `/api/clubs`
  - Implement proper authentication with JWT tokens

---

## 🎯 Expected Results

When all steps complete:
- ✅ Backend runs on `localhost:5000`
- ✅ Frontend runs on `localhost:5500`
- ✅ Database has 6 sample clubs, 1 admin, 6 runners
- ✅ All 18 API endpoints functional
- ✅ JWT authentication working

---

## 🆘 Need Help?

Check README.md for:
- Detailed setup instructions
- API endpoint reference
- Troubleshooting guide
- Testing examples with Postman

**Total time to completion: ~25 minutes**

Good luck! 🏃💨
