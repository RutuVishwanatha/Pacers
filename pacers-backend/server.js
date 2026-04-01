require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5500',
  credentials: true
}));
app.use(express.json());

// Database Connection
const pool = new Pool({
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME
});

pool.on('error', (err) => console.error('Unexpected error on idle client', err));

// Fallback mode: if PostgreSQL is unavailable, run with in-memory storage
let useMemoryStore = false;

const memory = {
  users: [],
  clubs: [
    { id: 1, name: 'Cubbon Pacers', location: 'Cubbon Park, Bangalore', admin_id: 0, emoji: '🌿', runners_count: 87, avg_attendance: 34, rating: 4.9, trend: 92, badge: 'hot', level: 'beginner', latitude: 12.9763, longitude: 77.5929 },
    { id: 2, name: 'Church Street Striders', location: 'Church Street, Bangalore', admin_id: 0, emoji: '🏙️', runners_count: 112, avg_attendance: 45, rating: 4.8, trend: 85, badge: 'active', level: 'intermediate', latitude: 12.9716, longitude: 77.6060 },
    { id: 3, name: 'Indiranagar Runners', location: 'Indiranagar, Bangalore', admin_id: 0, emoji: '⚡', runners_count: 65, avg_attendance: 28, rating: 4.7, trend: 78, badge: 'new', level: 'elite', latitude: 12.9784, longitude: 77.6408 },
    { id: 4, name: 'Koramangala Krew', location: 'Koramangala, Bangalore', admin_id: 0, emoji: '🔥', runners_count: 94, avg_attendance: 41, rating: 4.6, trend: 88, badge: 'hot', level: 'intermediate', latitude: 12.9352, longitude: 77.6245 },
    { id: 5, name: 'Jayanagar Joggers', location: 'Jayanagar, Bangalore', admin_id: 0, emoji: '🌅', runners_count: 43, avg_attendance: 18, rating: 4.5, trend: 65, badge: 'new', level: 'beginner', latitude: 12.925, longitude: 77.5938 },
    { id: 6, name: 'Whitefield Warriors', location: 'Whitefield, Bangalore', admin_id: 0, emoji: '💪', runners_count: 76, avg_attendance: 32, rating: 4.8, trend: 90, badge: 'active', level: 'elite', latitude: 12.9698, longitude: 77.75 }
  ],
  runners: [],
  runs: [],
  signups: [],
  counters: { user: 1, club: 7, runner: 1, run: 1, signup: 1 }
};

(async () => {
  if (process.env.USE_MEMORY_STORE === 'true') {
    useMemoryStore = true;
    console.log('⚠️  USE_MEMORY_STORE enabled. Running backend without PostgreSQL.');
    return;
  }

  try {
    await pool.query('SELECT 1');
    console.log('✅ PostgreSQL connected. Using database mode.');
  } catch (err) {
    useMemoryStore = true;
    console.log('⚠️  PostgreSQL unavailable. Switching to in-memory mode.');
  }
})();

// ─────────────────────────────────────
// MIDDLEWARE - JWT Verification
// ─────────────────────────────────────
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token provided' });
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// ─────────────────────────────────────
// RUNNERS - Public Routes
// ─────────────────────────────────────

// Register a new runner
app.post('/api/runners/register', async (req, res) => {
  const { name, email, city, pace_level } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required' });
  }

  if (useMemoryStore) {
    const existing = memory.runners.find((r) => r.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const runner = {
      id: memory.counters.runner++,
      name,
      email,
      city: city || '',
      pace_level: pace_level || 'Intermediate',
      runs_completed: 0
    };
    memory.runners.push(runner);
    return res.status(201).json({ success: true, runner });
  }

  try {
    const result = await pool.query(
      'INSERT INTO runners (name, email, city, pace_level) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, email, city, pace_level]
    );
    res.status(201).json({ success: true, runner: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      res.status(400).json({ error: 'Email already registered' });
    } else {
      res.status(500).json({ error: err.message });
    }
  }
});

// Get a runner by email
app.get('/api/runners/:email', async (req, res) => {
  const { email } = req.params;

  if (useMemoryStore) {
    const runner = memory.runners.find((r) => r.email.toLowerCase() === email.toLowerCase());
    if (!runner) {
      return res.status(404).json({ error: 'Runner not found' });
    }
    return res.json(runner);
  }

  try {
    const result = await pool.query('SELECT * FROM runners WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Runner not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────
// ADMINS - Authentication
// ─────────────────────────────────────

// Register a new admin/club
app.post('/api/admins/register', async (req, res) => {
  const { club_name, admin_name, email, password, primary_location, frequency, club_description } = req.body;

  if (!club_name || !email || !password) {
    return res.status(400).json({ error: 'Club name, email, and password are required' });
  }

  if (useMemoryStore) {
    const exists = memory.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (exists) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = {
      id: memory.counters.user++,
      club_name,
      admin_name: admin_name || 'Admin',
      email,
      password_hash: hashedPassword,
      primary_location: primary_location || 'Location TBD',
      frequency: frequency || 'Weekly',
      club_description: club_description || ''
    };
    memory.users.push(user);

    const club = {
      id: memory.counters.club++,
      name: club_name,
      location: user.primary_location,
      admin_id: user.id,
      emoji: '🏃',
      runners_count: 0,
      avg_attendance: 0,
      rating: 4.5,
      trend: 50,
      badge: 'new',
      level: 'beginner',
      latitude: null,
      longitude: null
    };
    memory.clubs.push(club);

    const token = jwt.sign(
      { id: user.id, email: user.email, club_name: user.club_name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      success: true,
      token,
      user: { id: user.id, email: user.email, club_name: user.club_name },
      club
    });
  }

  try {
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const userResult = await pool.query(
      'INSERT INTO users (club_name, admin_name, email, password_hash, primary_location, frequency, club_description) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, email, club_name',
      [club_name, admin_name, email, hashedPassword, primary_location, frequency, club_description]
    );

    const user = userResult.rows[0];

    // Create JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email, club_name: user.club_name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    // Create default club for this admin so runs can be posted immediately
    const clubResult = await pool.query(
      `INSERT INTO clubs (name, location, admin_id, emoji, runners_count, avg_attendance, rating, trend, badge, level, latitude, longitude)
       VALUES ($1, $2, $3, $4, 0, 0, 4.5, 50, 'new', 'beginner', NULL, NULL)
       RETURNING *`,
      [club_name, primary_location || 'Location TBD', user.id, '🏃']
    );

    res.status(201).json({ success: true, token, user, club: clubResult.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      res.status(400).json({ error: 'Email already registered' });
    } else {
      res.status(500).json({ error: err.message });
    }
  }
});

// Admin login
app.post('/api/admins/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  if (useMemoryStore) {
    const user = memory.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, club_name: user.club_name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({ success: true, token, user: { id: user.id, email: user.email, club_name: user.club_name } });
  }

  try {
    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);

    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, club_name: user.club_name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ success: true, token, user: { id: user.id, email: user.email, club_name: user.club_name } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get admin dashboard info
app.get('/api/admins/dashboard', verifyToken, async (req, res) => {
  try {
    const adminId = req.user.id;
    
    // Get clubs managed by this admin
    const clubsResult = await pool.query('SELECT * FROM clubs WHERE admin_id = $1', [adminId]);
    
    // Get total stats
    const statsResult = await pool.query('SELECT COUNT(*) as total_runners FROM runners');
    
    res.json({
      clubs: clubsResult.rows,
      stats: statsResult.rows[0]
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────
// CLUBS
// ─────────────────────────────────────

// Get all clubs
app.get('/api/clubs', async (req, res) => {
  if (useMemoryStore) {
    const rows = [...memory.clubs].sort((a, b) => Number(b.rating) - Number(a.rating));
    return res.json(rows);
  }

  try {
    const result = await pool.query('SELECT * FROM clubs ORDER BY rating DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get clubs filtered by level
app.get('/api/clubs/level/:level', async (req, res) => {
  const { level } = req.params;
  try {
    const result = await pool.query('SELECT * FROM clubs WHERE level = $1 ORDER BY rating DESC', [level]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get club details by ID
app.get('/api/clubs/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const clubResult = await pool.query('SELECT * FROM clubs WHERE id = $1', [id]);
    if (clubResult.rows.length === 0) {
      return res.status(404).json({ error: 'Club not found' });
    }
    
    const runsResult = await pool.query('SELECT * FROM runs WHERE club_id = $1 ORDER BY run_date DESC', [id]);
    
    res.json({
      club: clubResult.rows[0],
      runs: runsResult.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a new club (admin only)
app.post('/api/clubs', verifyToken, async (req, res) => {
  const { name, location, emoji, level, latitude, longitude } = req.body;
  
  try {
    const result = await pool.query(
      'INSERT INTO clubs (name, location, admin_id, emoji, level, latitude, longitude) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [name, location, req.user.id, emoji, level, latitude, longitude]
    );
    res.status(201).json({ success: true, club: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────
// RUNS
// ─────────────────────────────────────

// Get runs for a club
app.get('/api/clubs/:club_id/runs', async (req, res) => {
  const { club_id } = req.params;
  try {
    const result = await pool.query(
      'SELECT * FROM runs WHERE club_id = $1 ORDER BY run_date DESC',
      [club_id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all runs with club details (for runner discovery)
app.get('/api/runs', async (req, res) => {
  if (useMemoryStore) {
    const rows = memory.runs
      .map((run) => {
        const club = memory.clubs.find((c) => c.id === run.club_id);
        return {
          ...run,
          club_name: club?.name || 'Run Club',
          club_location: club?.location || ''
        };
      })
      .sort((a, b) => {
        const ad = new Date(`${a.run_date}T${a.run_time}`);
        const bd = new Date(`${b.run_date}T${b.run_time}`);
        return ad - bd;
      });
    return res.json(rows);
  }

  try {
    const result = await pool.query(
      `SELECT
        r.id,
        r.club_id,
        r.title,
        r.run_date,
        r.run_time,
        r.meeting_point,
        r.distance,
        r.route_notes,
        r.max_signups,
        r.signups_count,
        c.name AS club_name,
        c.location AS club_location
      FROM runs r
      JOIN clubs c ON r.club_id = c.id
      ORDER BY r.run_date ASC, r.run_time ASC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Post a new run (admin only)
app.post('/api/runs', verifyToken, async (req, res) => {
  const { club_id, title, run_date, run_time, meeting_point, distance, route_notes } = req.body;

  if (!club_id || !title || !run_date || !run_time) {
    return res.status(400).json({ error: 'Required fields missing' });
  }

  if (useMemoryStore) {
    const club = memory.clubs.find((c) => c.id === Number(club_id));
    if (!club) {
      return res.status(404).json({ error: 'Club not found' });
    }

    const run = {
      id: memory.counters.run++,
      club_id: Number(club_id),
      title,
      run_date,
      run_time,
      meeting_point: meeting_point || 'Location TBA',
      distance: distance || 'Custom',
      route_notes: route_notes || '',
      max_signups: 50,
      signups_count: 0
    };
    memory.runs.push(run);
    return res.status(201).json({ success: true, run });
  }

  try {
    const result = await pool.query(
      'INSERT INTO runs (club_id, title, run_date, run_time, meeting_point, distance, route_notes) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [club_id, title, run_date, run_time, meeting_point, distance, route_notes]
    );
    res.status(201).json({ success: true, run: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get run details
app.get('/api/runs/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const runResult = await pool.query('SELECT * FROM runs WHERE id = $1', [id]);
    if (runResult.rows.length === 0) {
      return res.status(404).json({ error: 'Run not found' });
    }
    
    const signupsResult = await pool.query(
      'SELECT r.* FROM runners r JOIN signups s ON r.id = s.runner_id WHERE s.run_id = $1',
      [id]
    );
    
    res.json({
      run: runResult.rows[0],
      signups: signupsResult.rows
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────
// SIGNUPS
// ─────────────────────────────────────

// Sign up runner for a run
app.post('/api/signups', async (req, res) => {
  const { run_id, runner_id } = req.body;

  if (!run_id || !runner_id) {
    return res.status(400).json({ error: 'Run ID and Runner ID are required' });
  }

  if (useMemoryStore) {
    const run = memory.runs.find((r) => r.id === Number(run_id));
    const runner = memory.runners.find((r) => r.id === Number(runner_id));
    if (!run || !runner) {
      return res.status(404).json({ error: 'Run or runner not found' });
    }

    const existing = memory.signups.find((s) => s.run_id === Number(run_id) && s.runner_id === Number(runner_id));
    if (existing) {
      return res.status(400).json({ error: 'Already signed up for this run' });
    }

    const signup = {
      id: memory.counters.signup++,
      run_id: Number(run_id),
      runner_id: Number(runner_id),
      status: 'confirmed',
      signed_up_at: new Date().toISOString()
    };
    memory.signups.push(signup);
    run.signups_count += 1;
    return res.status(201).json({ success: true, signup });
  }

  try {
    // Check if already signed up
    const existingSignup = await pool.query(
      'SELECT * FROM signups WHERE run_id = $1 AND runner_id = $2',
      [run_id, runner_id]
    );

    if (existingSignup.rows.length > 0) {
      return res.status(400).json({ error: 'Already signed up for this run' });
    }

    // Add signup
    const result = await pool.query(
      'INSERT INTO signups (run_id, runner_id, status) VALUES ($1, $2, $3) RETURNING *',
      [run_id, runner_id, 'confirmed']
    );

    // Update signups count
    await pool.query(
      'UPDATE runs SET signups_count = signups_count + 1 WHERE id = $1',
      [run_id]
    );

    res.status(201).json({ success: true, signup: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Cancel signup
app.delete('/api/signups/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const signupResult = await pool.query('SELECT * FROM signups WHERE id = $1', [id]);
    
    if (signupResult.rows.length === 0) {
      return res.status(404).json({ error: 'Signup not found' });
    }
    
    const runId = signupResult.rows[0].run_id;
    
    await pool.query('DELETE FROM signups WHERE id = $1', [id]);
    
    // Update signups count
    await pool.query(
      'UPDATE runs SET signups_count = signups_count - 1 WHERE id = $1',
      [runId]
    );
    
    res.json({ success: true, message: 'Signup cancelled' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────
// STATS & ANALYTICS
// ─────────────────────────────────────

// Get overall stats
app.get('/api/stats', async (req, res) => {
  if (useMemoryStore) {
    return res.json({
      total_runners: memory.runners.length,
      total_clubs: memory.clubs.length,
      total_runs: memory.runs.length,
      total_signups: memory.signups.length
    });
  }

  try {
    const runnersResult = await pool.query('SELECT COUNT(*) as total FROM runners');
    const clubsResult = await pool.query('SELECT COUNT(*) as total FROM clubs');
    const runsResult = await pool.query('SELECT COUNT(*) as total FROM runs');
    const signupsResult = await pool.query('SELECT COUNT(*) as total FROM signups');

    res.json({
      total_runners: parseInt(runnersResult.rows[0].total),
      total_clubs: parseInt(clubsResult.rows[0].total),
      total_runs: parseInt(runsResult.rows[0].total),
      total_signups: parseInt(signupsResult.rows[0].total)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get top runners
app.get('/api/stats/top-runners', async (req, res) => {
  if (useMemoryStore) {
    const result = memory.runners
      .map((runner) => ({
        id: runner.id,
        name: runner.name,
        email: runner.email,
        runs_attended: memory.signups.filter((s) => s.runner_id === runner.id).length
      }))
      .sort((a, b) => b.runs_attended - a.runs_attended)
      .slice(0, 5);
    return res.json(result);
  }

  try {
    const result = await pool.query(
      'SELECT r.id, r.name, r.email, COUNT(s.id) as runs_attended FROM runners r LEFT JOIN signups s ON r.id = s.runner_id GROUP BY r.id ORDER BY runs_attended DESC LIMIT 5'
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get top clubs
app.get('/api/stats/top-clubs', async (req, res) => {
  if (useMemoryStore) {
    const result = [...memory.clubs]
      .sort((a, b) => Number(b.rating) - Number(a.rating) || (b.runners_count - a.runners_count))
      .slice(0, 5)
      .map((c) => ({
        id: c.id,
        name: c.name,
        location: c.location,
        emoji: c.emoji,
        runners_count: c.runners_count,
        rating: c.rating
      }));
    return res.json(result);
  }

  try {
    const result = await pool.query(
      'SELECT id, name, location, emoji, runners_count, rating FROM clubs ORDER BY rating DESC, runners_count DESC LIMIT 5'
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─────────────────────────────────────
// HEALTH CHECK
// ─────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'Backend is running ✅',
    mode: useMemoryStore ? 'memory' : 'postgres',
    timestamp: new Date()
  });
});

// ─────────────────────────────────────
// ERROR HANDLING
// ─────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🏃 PACERS Backend running on port ${PORT}`);
  console.log(`📍 http://localhost:${PORT}`);
  console.log(`✅ API Health: http://localhost:${PORT}/api/health\n`);
});

module.exports = app;
