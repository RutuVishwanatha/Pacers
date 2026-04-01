# Frontend-Backend Integration Guide

This guide explains how to connect your frontend (`index.html`) to the PACERS backend API running on `localhost:5000`.

---

## 📋 Current Frontend Status

**Frontend Location:** `c:\Users\Rutu\Desktop\pacers-site\index.html`
**Frontend URL:** `http://localhost:5500`
**Current Setup:** Mock data hardcoded in JavaScript

---

## 🔄 Integration Steps

### Step 1: Replace Hardcoded Club Data

**Current Code (lines ~800-900):**
```javascript
const clubs = [
  {
    name: "Cubbon Pacers",
    location: "Cubbon Park",
    emoji: "🏞️",
    runners_count: 45,
    // ... more data
  },
  // ... more clubs
];
```

**Replace With:**
```javascript
let clubs = [];

// Function to load clubs from API
async function loadClubs() {
  try {
    const response = await fetch('http://localhost:5000/api/clubs');
    const data = await response.json();
    clubs = data;
    renderClubs(clubs);
  } catch (error) {
    console.error('Error loading clubs:', error);
    alert('Could not load clubs. Is the backend running?');
  }
}

// Call on page load
document.addEventListener('DOMContentLoaded', () => {
  loadClubs();
  // ... rest of initialization
});
```

---

### Step 2: Update Runner Registration

**Current Code (search for `registerRunner`):**
```javascript
function registerRunner() {
  const name = document.getElementById('runnerName').value;
  const email = document.getElementById('runnerEmail').value;
  // ... local storage
}
```

**Replace With:**
```javascript
async function registerRunner() {
  const name = document.getElementById('runnerName').value;
  const email = document.getElementById('runnerEmail').value;
  const city = document.getElementById('runnerCity')?.value || 'Bangalore';
  const pace_level = document.getElementById('runnerPace')?.value || 'Intermediate';

  try {
    const response = await fetch('http://localhost:5000/api/runners/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: name,
        email: email,
        city: city,
        pace_level: pace_level
      })
    });

    const data = await response.json();
    if (response.ok) {
      alert('✅ Runner registered successfully!');
      localStorage.setItem('runner_email', email);
      closeModal();
    } else {
      alert('❌ Error: ' + data.message);
    }
  } catch (error) {
    console.error('Registration error:', error);
    alert('Could not register. Is the backend running?');
  }
}
```

---

### Step 3: Update Admin Registration & Login

**Replace Admin Register Function:**
```javascript
async function registerAdmin() {
  const clubName = document.getElementById('adminClubName').value;
  const adminName = document.getElementById('adminName').value;
  const email = document.getElementById('adminEmail').value;
  const password = document.getElementById('adminPassword').value;
  const location = document.getElementById('adminLocation').value || 'Bangalore';
  const frequency = document.getElementById('adminFrequency').value || 'Weekly';
  const description = document.getElementById('adminDescription').value || '';

  try {
    const response = await fetch('http://localhost:5000/api/admins/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        club_name: clubName,
        admin_name: adminName,
        email: email,
        password: password,
        primary_location: location,
        frequency: frequency,
        club_description: description
      })
    });

    const data = await response.json();
    if (response.ok) {
      alert('✅ Admin account created! Token saved.');
      localStorage.setItem('jwt_token', data.token);
      localStorage.setItem('admin_email', email);
      closeModal();
    } else {
      alert('❌ Error: ' + data.message);
    }
  } catch (error) {
    console.error('Registration error:', error);
    alert('Could not register. Is the backend running?');
  }
}
```

**Add Admin Login Function:**
```javascript
async function loginAdmin() {
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  try {
    const response = await fetch('http://localhost:5000/api/admins/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: email,
        password: password
      })
    });

    const data = await response.json();
    if (response.ok) {
      alert('✅ Login successful!');
      localStorage.setItem('jwt_token', data.token);
      localStorage.setItem('admin_email', email);
      loadAdminDashboard();
      closeModal();
    } else {
      alert('❌ Invalid credentials');
    }
  } catch (error) {
    console.error('Login error:', error);
    alert('Could not login. Is the backend running?');
  }
}
```

---

### Step 4: Update Join Club Function

**Replace `joinClub` Function:**
```javascript
async function joinClub(clubId) {
  const runnerEmail = localStorage.getItem('runner_email');
  
  if (!runnerEmail) {
    alert('Please register as a runner first!');
    return;
  }

  try {
    // Get runner ID from email
    const runnerResponse = await fetch(
      `http://localhost:5000/api/runners/${runnerEmail}`
    );
    const runner = await runnerResponse.json();

    // Get runs for the club
    const runsResponse = await fetch(
      `http://localhost:5000/api/clubs/${clubId}/runs`
    );
    const runs = await runsResponse.json();

    if (runs.length === 0) {
      alert('No upcoming runs for this club');
      return;
    }

    // Sign up for the first available run
    const signupResponse = await fetch(
      'http://localhost:5000/api/signups',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          run_id: runs[0].id,
          runner_id: runner.id,
          status: 'confirmed'
        })
      }
    );

    const result = await signupResponse.json();
    if (signupResponse.ok) {
      alert('✅ Joined the run! See you there!');
    } else {
      alert('❌ Could not join: ' + result.message);
    }
  } catch (error) {
    console.error('Error joining club:', error);
    alert('Could not join. Is the backend running?');
  }
}
```

---

### Step 5: Load Statistics

**Replace Stats Section:**
```javascript
async function loadStats() {
  try {
    // Load overall stats
    const statsResponse = await fetch('http://localhost:5000/api/stats');
    const stats = await statsResponse.json();

    // Load top clubs
    const clubsResponse = await fetch(
      'http://localhost:5000/api/stats/top-clubs'
    );
    const topClubs = await clubsResponse.json();

    // Load top runners
    const runnersResponse = await fetch(
      'http://localhost:5000/api/stats/top-runners'
    );
    const topRunners = await runnersResponse.json();

    // Update UI with fetched data
    displayTopClubs(topClubs);
    displayTopRunners(topRunners);
  } catch (error) {
    console.error('Error loading stats:', error);
  }
}

function displayTopClubs(clubs) {
  const container = document.getElementById('popularClubs');
  if (!container) return;
  
  container.innerHTML = clubs.map(club => `
    <div class="club-card">
      <h4>${club.emoji} ${club.name}</h4>
      <p>Rating: ⭐ ${club.rating}/5</p>
      <p>Runners: ${club.runners_count}</p>
    </div>
  `).join('');
}

function displayTopRunners(runners) {
  const container = document.getElementById('frequentRunners');
  if (!container) return;
  
  container.innerHTML = runners.map((runner, idx) => `
    <div class="runner-card">
      <span class="medal">${idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}</span>
      <p><strong>${runner.name}</strong></p>
      <p>${runner.runs_completed} runs completed</p>
    </div>
  `).join('');
}

// Call on page load
document.addEventListener('DOMContentLoaded', () => {
  loadClubs();
  loadStats();
});
```

---

### Step 6: Add JWT Token to Requests

**Create Helper Function:**
```javascript
function getAuthHeaders() {
  const token = localStorage.getItem('jwt_token');
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` })
  };
}
```

**Use in API calls:**
```javascript
fetch('http://localhost:5000/api/clubs', {
  headers: getAuthHeaders()
})
```

---

## 🧪 Testing Checklist

After making these changes:

- [ ] Backend running on `localhost:5000`
- [ ] Frontend running on `localhost:5500`
- [ ] Open browser console (F12)
- [ ] Check Networks tab for API calls
- [ ] Page loads clubs from API (not hardcoded)
- [ ] Runner registration calls API
- [ ] Admin login stores JWT token
- [ ] Join club works with database
- [ ] Stats section shows real data

---

## 🔗 API Response Examples

### GET /api/clubs
```json
[
  {
    "id": 1,
    "name": "Cubbon Pacers",
    "location": "Cubbon Park",
    "emoji": "🏞️",
    "runners_count": 45,
    "avg_attendance": 32,
    "rating": 4.8,
    "level": "intermediate",
    "latitude": 12.9352,
    "longitude": 77.5245
  }
]
```

### POST /api/runners/register
```json
{
  "id": 7,
  "name": "John Runner",
  "email": "john@pacers.com",
  "city": "Bangalore",
  "pace_level": "Intermediate"
}
```

### POST /api/admins/login
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "email": "admin@myclub.com",
    "club_name": "Cubbon Pacers"
  }
}
```

---

## ⚠️ CORS Configuration

The backend already has CORS enabled for `localhost:5500`. If you get CORS errors:

1. Check that frontend and backend are running
2. Verify URLs in fetch calls match exactly
3. Check console for detailed error messages

---

## 💾 Local Storage Keys

The frontend now uses these localStorage keys:

```javascript
localStorage.setItem('runner_email', email);      // Runner's email
localStorage.setItem('jwt_token', token);         // Admin/auth token
localStorage.getItem('runner_email');             // Retrieve runner email
localStorage.getItem('jwt_token');                // Retrieve token
```

To clear all data:
```javascript
localStorage.clear();
```

---

## ✅ Next: Optional Enhancements

- [ ] Add error handling for network failures
- [ ] Implement token refresh (7-day default expiry)
- [ ] Add loading spinners during API calls
- [ ] Cache club data locally
- [ ] Add pagination for large datasets
- [ ] Implement search/filtering on frontend
- [ ] Add real-time notifications (WebSockets)

---

**Status:** Ready to integrate! Follow these steps systematically and test each function as you go.
