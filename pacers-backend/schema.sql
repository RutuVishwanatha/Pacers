-- PACERS Database Schema
-- Drop existing tables (if restarting)
DROP TABLE IF EXISTS signups CASCADE;
DROP TABLE IF EXISTS runs CASCADE;
DROP TABLE IF EXISTS clubs CASCADE;
DROP TABLE IF EXISTS runners CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Admins/Club Owners Table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  club_name VARCHAR(100) NOT NULL,
  admin_name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  primary_location VARCHAR(150),
  frequency VARCHAR(50),
  club_description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Run Clubs Table
CREATE TABLE clubs (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  location VARCHAR(150) NOT NULL,
  admin_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  emoji VARCHAR(10),
  runners_count INTEGER DEFAULT 0,
  avg_attendance INTEGER DEFAULT 0,
  rating DECIMAL(3,1) DEFAULT 4.5,
  trend INTEGER DEFAULT 50,
  badge VARCHAR(20),
  level VARCHAR(20),
  latitude DECIMAL(10,8),
  longitude DECIMAL(11,8),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Runners/Members Table
CREATE TABLE runners (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  city VARCHAR(100),
  pace_level VARCHAR(50),
  runs_completed INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Runs Table
CREATE TABLE runs (
  id SERIAL PRIMARY KEY,
  club_id INTEGER NOT NULL REFERENCES clubs(id) ON DELETE CASCADE,
  title VARCHAR(100) NOT NULL,
  run_date DATE NOT NULL,
  run_time TIME NOT NULL,
  meeting_point VARCHAR(150),
  distance VARCHAR(20),
  route_notes TEXT,
  max_signups INTEGER DEFAULT 50,
  signups_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Runner Sign-Ups Table
CREATE TABLE signups (
  id SERIAL PRIMARY KEY,
  run_id INTEGER NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  runner_id INTEGER NOT NULL REFERENCES runners(id) ON DELETE CASCADE,
  status VARCHAR(20) DEFAULT 'confirmed',
  signed_up_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(run_id, runner_id)
);

-- Create Indexes for faster queries
CREATE INDEX idx_clubs_admin ON clubs(admin_id);
CREATE INDEX idx_runs_club ON runs(club_id);
CREATE INDEX idx_signups_run ON signups(run_id);
CREATE INDEX idx_signups_runner ON signups(runner_id);
CREATE INDEX idx_runners_email ON runners(email);
CREATE INDEX idx_users_email ON users(email);

-- Insert sample data for testing
INSERT INTO users (club_name, admin_name, email, password_hash, primary_location, frequency, club_description)
VALUES (
  'Cubbon Pacers',
  'Admin User',
  'admin@pacers.com',
  '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcg7b3XeKeUxWdeS86E36p4MnyG',
  'Cubbon Park, Bangalore',
  'Weekly',
  'The iconic Cubbon Pacers - where runners unite in the heart of Bangalore'
);

INSERT INTO clubs (name, location, admin_id, emoji, runners_count, avg_attendance, rating, trend, badge, level, latitude, longitude)
VALUES 
  ('Cubbon Pacers', 'Cubbon Park, Bangalore', 1, '🌿', 87, 34, 4.9, 92, 'hot', 'beginner', 12.9763, 77.5929),
  ('Church Street Striders', 'Church Street, Bangalore', 1, '🏙️', 112, 45, 4.8, 85, 'active', 'intermediate', 12.9716, 77.6060),
  ('Indiranagar Runners', 'Indiranagar, Bangalore', 1, '⚡', 65, 28, 4.7, 78, 'new', 'elite', 12.9784, 77.6408),
  ('Koramangala Krew', 'Koramangala, Bangalore', 1, '🔥', 94, 41, 4.6, 88, 'hot', 'intermediate', 12.9352, 77.6245),
  ('Jayanagar Joggers', 'Jayanagar, Bangalore', 1, '🌅', 43, 18, 4.5, 65, 'new', 'beginner', 12.9250, 77.5938),
  ('Whitefield Warriors', 'Whitefield, Bangalore', 1, '💪', 76, 32, 4.8, 90, 'active', 'elite', 12.9698, 77.7500);
