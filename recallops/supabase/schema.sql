-- ==========================================
-- RecallOps Database Schema
-- Run this in your Supabase SQL Editor
-- ==========================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  team TEXT,
  role TEXT DEFAULT 'engineer',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Incidents table
CREATE TABLE IF NOT EXISTS incidents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  service_name TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  environment TEXT NOT NULL CHECK (environment IN ('production', 'staging', 'development')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'mitigating', 'resolved', 'closed')),
  symptoms TEXT NOT NULL,
  logs TEXT,
  recent_changes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Incident messages (chat history)
CREATE TABLE IF NOT EXISTS incident_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id UUID REFERENCES incidents(id) ON DELETE CASCADE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Incident analysis results
CREATE TABLE IF NOT EXISTS incident_analysis (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id UUID REFERENCES incidents(id) ON DELETE CASCADE NOT NULL,
  likely_root_cause TEXT,
  confidence_score FLOAT,
  match_explanation TEXT,
  similar_incidents JSONB,
  what_worked JSONB,
  what_failed JSONB,
  recommended_steps JSONB,
  patterns_detected JSONB,
  signals JSONB,
  memory_recall JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Incident resolutions
CREATE TABLE IF NOT EXISTS incident_resolutions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id UUID REFERENCES incidents(id) ON DELETE CASCADE NOT NULL,
  actual_root_cause TEXT NOT NULL,
  actions_taken TEXT NOT NULL,
  successful_fix TEXT NOT NULL,
  failed_attempts TEXT,
  runbook_used TEXT,
  prevention_steps TEXT,
  lessons_learned TEXT,
  resolved_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Runbooks
CREATE TABLE IF NOT EXISTS runbooks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  service_name TEXT NOT NULL,
  category TEXT,
  steps TEXT NOT NULL,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Memory feedback
CREATE TABLE IF NOT EXISTS memory_feedback (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id UUID REFERENCES incidents(id) ON DELETE CASCADE NOT NULL,
  memory_id TEXT NOT NULL,
  was_helpful BOOLEAN NOT NULL,
  feedback_text TEXT,
  user_id UUID REFERENCES profiles(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Postmortems
CREATE TABLE IF NOT EXISTS postmortems (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  incident_id UUID REFERENCES incidents(id) ON DELETE CASCADE NOT NULL,
  summary TEXT NOT NULL,
  impact TEXT NOT NULL,
  root_cause TEXT NOT NULL,
  timeline JSONB NOT NULL,
  resolution TEXT NOT NULL,
  prevention TEXT NOT NULL,
  lessons_learned TEXT NOT NULL,
  generated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_incidents_user_id ON incidents(user_id);
CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);
CREATE INDEX IF NOT EXISTS idx_incidents_service ON incidents(service_name);
CREATE INDEX IF NOT EXISTS idx_incident_messages_incident ON incident_messages(incident_id);
CREATE INDEX IF NOT EXISTS idx_incident_analysis_incident ON incident_analysis(incident_id);
CREATE INDEX IF NOT EXISTS idx_incident_resolutions_incident ON incident_resolutions(incident_id);

-- Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE incident_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE incident_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE incident_resolutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE runbooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE postmortems ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can view own incidents" ON incidents FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create incidents" ON incidents FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own incidents" ON incidents FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can view messages for own incidents" ON incident_messages FOR SELECT
  USING (incident_id IN (SELECT id FROM incidents WHERE user_id = auth.uid()));
CREATE POLICY "Users can create messages for own incidents" ON incident_messages FOR INSERT
  WITH CHECK (incident_id IN (SELECT id FROM incidents WHERE user_id = auth.uid()));

CREATE POLICY "Users can view analysis for own incidents" ON incident_analysis FOR SELECT
  USING (incident_id IN (SELECT id FROM incidents WHERE user_id = auth.uid()));
CREATE POLICY "Users can create analysis for own incidents" ON incident_analysis FOR INSERT
  WITH CHECK (incident_id IN (SELECT id FROM incidents WHERE user_id = auth.uid()));

CREATE POLICY "Users can view resolutions for own incidents" ON incident_resolutions FOR SELECT
  USING (incident_id IN (SELECT id FROM incidents WHERE user_id = auth.uid()));
CREATE POLICY "Users can create resolutions for own incidents" ON incident_resolutions FOR INSERT
  WITH CHECK (incident_id IN (SELECT id FROM incidents WHERE user_id = auth.uid()));

CREATE POLICY "Users can view runbooks" ON runbooks FOR SELECT USING (true);
CREATE POLICY "Users can create runbooks" ON runbooks FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Users can manage memory feedback" ON memory_feedback FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view postmortems for own incidents" ON postmortems FOR SELECT
  USING (incident_id IN (SELECT id FROM incidents WHERE user_id = auth.uid()));
CREATE POLICY "Users can create postmortems" ON postmortems FOR INSERT
  WITH CHECK (incident_id IN (SELECT id FROM incidents WHERE user_id = auth.uid()));

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
