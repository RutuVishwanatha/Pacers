# PACERS Backend Setup Guide

## 📋 Prerequisites

Before starting, ensure you have:
- **Node.js** (v16 or higher) - [Download](https://nodejs.org)
- **PostgreSQL** (v12 or higher) - [Download](https://www.postgresql.org/download)
- **Git** (optional, for version control)
- **Postman** or **Thunder Client** (for API testing)

---

## 🚀 Installation Steps

### Step 1: Install Node.js Dependencies

```bash
cd C:\Users\Rutu\Desktop\pacers-backend
npm install
```

This installs all packages from `package.json`:
- Express (server framework)
- PostgreSQL client
- bcrypt (password hashing)
- JWT (authentication)
- CORS (cross-origin requests)
- dotenv (environment variables)

---

### Step 2: Set Up PostgreSQL Database

#### **On Windows:**

1. **Start PostgreSQL Service**
   - Open Services (Win + R → services.msc)
   - Find "PostgreSQL" → Right-click → Start

2. **Open PostgreSQL Command Line**
   - Search "SQL Shell (psql)"
   - Connect with default settings

3. **Create Database**
   ```sql
   CREATE DATABASE pacers_db;
   \c pacers_db
   ```

4. **Run Schema (Copy & Paste)**
   - Open `schema.sql` in the backend folder
   - Copy ALL content
   - Paste in psql terminal
   - Press Enter

#### **Verify Tables Created:**
```sql
\dt
```
You should see 5 tables:
- users
- clubs
- runners
- runs
- signups

---

### Step 3: Configure Environment Variables

Edit `.env` file with your database credentials:

```env
DB_USER=postgres
DB_PASSWORD=your_postgresql_password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=pacers_db
PORT=5000
NODE_ENV=development
JWT_SECRET=pacers_ultra_secret_key_2026
FRONTEND_URL=http://localhost:5500
```

**⚠️ Important:** Replace `your_postgresql_password` with the password you set during PostgreSQL installation.

---

### Step 4: Start the Backend Server

```bash
npm start
```

**Expected Output:**
```
🏃 PACERS Backend running on port 5000
📍 http://localhost:5000
✅ API Health: http://localhost:5000/api/health
```

---

## ✅ Test the API

### Test 1: Check Server Health
```
GET http://localhost:5000/api/health
```

Response:
```json
{
  "status": "Backend is running ✅",
  "timestamp": "2026-03-26T12:00:00.000Z"
}
```

### Test 2: Get All Clubs
```
GET http://localhost:5000/api/clubs
```

### Test 3: Register a Runner
```
POST http://localhost:5000/api/runners/register

Body (JSON):
{
  "name": "John Runner",
  "email": "john@pacers.com",
  "city": "Bangalore",
  "pace_level": "Intermediate"
}
```

### Test 4: Admin Registration
```
POST http://localhost:5000/api/admins/register

Body (JSON):
{
  "club_name": "My Run Club",
  "admin_name": "Your Name",
  "email": "admin@myclub.com",
  "password": "secure_password_123",
  "primary_location": "Bangalore",
  "frequency": "Weekly",
  "club_description": "Amazing running community"
}
```

---

## 🔗 API Endpoints Reference

### **Public Endpoints (No Auth Required)**

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/clubs` | Get all clubs |
| GET | `/api/clubs/:id` | Get club details |
| GET | `/api/clubs/level/:level` | Filter by level (beginner/intermediate/elite) |
| GET | `/api/clubs/:club_id/runs` | Get runs for a club |
| GET | `/api/runs/:id` | Get run details with signups |
| GET | `/api/stats` | Overall stats |
| GET | `/api/stats/top-runners` | Top 5 runners |
| GET | `/api/stats/top-clubs` | Top 5 clubs |
| POST | `/api/runners/register` | Register as runner |
| POST | `/api/admins/register` | Register as admin |
| POST | `/api/admins/login` | Admin login |
| POST | `/api/signups` | Sign up for a run |

### **Protected Endpoints (Requires JWT Token)**

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/admins/dashboard` | Admin dashboard |
| POST | `/api/clubs` | Create new club |
| POST | `/api/runs` | Post a new run |
| DELETE | `/api/signups/:id` | Cancel signup |

---

## 🔐 Authentication Flow

### Step 1: Admin Logs In
```bash
POST /api/admins/login
{
  "email": "admin@myclub.com",
  "password": "secure_password_123"
}
```

Response:
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": { "id": 1, "email": "admin@myclub.com", "club_name": "My Run Club" }
}
```

### Step 2: Use Token in Headers
For protected endpoints, add token to request headers:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## 📝 Testing with Postman/Thunder Client

1. **Create a Collection** named "PACERS API"
2. **Add Requests:**
   - Get Clubs (GET)
   - Get Stats (GET)
   - Register Runner (POST)
   - Admin Login (POST)
   - Create Run (POST - with auth)

3. **Set Base URL:**
   ```
   https://localhost:5000/api
   ```

---

## 🐛 Troubleshooting

### Issue: "Cannot connect to database"
**Solution:**
1. Ensure PostgreSQL is running
2. Check `.env` credentials
3. Verify database name is `pacers_db`

### Issue: "Port 5000 already in use"
**Solution:**
```bash
netstat -ano | findstr :5000
taskkill /PID <PID> /F
```

### Issue: "Module not found"
**Solution:**
```bash
rm -r node_modules package-lock.json
npm install
```

---

## 🚀 Next Steps

1. **Connect Frontend** to Backend (update API URLs)
2. **Add more features** (image uploads, reviews, ratings)
3. **Deploy to Heroku/Railway** (production)
4. **Add Payment Integration** (Stripe)

---

## 📚 Helpful Commands

```bash
# Start development server with auto-reload
npm run dev

# Check running processes
netstat -ano

# Kill process on port 5000
taskkill /PID <process_id> /F

# Connect to PostgreSQL
psql -U postgres -d pacers_db

# View all tables
\dt

# View table structure
\d clubs
```

---

## 📞 Support

- Check logs for errors
- Verify all .env variables are set
- Ensure PostgreSQL service is running
- Test endpoints with Postman before integrating

**Happy Running! 🏃💨**
