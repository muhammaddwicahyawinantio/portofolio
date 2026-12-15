-- DwiScript Portfolio — Supabase PostgreSQL Initial Schema
-- Equivalent to the 16 existing Mongoose collections, preserving all constraints, indexes, and relationships.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Trigger helper for automatic updated_at maintenance
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. users
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL CHECK (char_length(name) <= 100),
  role TEXT NOT NULL DEFAULT 'owner' CHECK (role IN ('owner')),
  last_login_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. media
CREATE TABLE IF NOT EXISTS public.media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL DEFAULT 'image/webp',
  size_bytes INTEGER NOT NULL DEFAULT 0 CHECK (size_bytes >= 0),
  width INTEGER NOT NULL DEFAULT 0,
  height INTEGER NOT NULL DEFAULT 0,
  url TEXT NOT NULL,
  storage_key TEXT NOT NULL UNIQUE,
  provider TEXT NOT NULL DEFAULT 'local' CHECK (provider IN ('local', 'cloudinary')),
  alt TEXT NOT NULL DEFAULT '',
  uploaded_by UUID NULL REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_created_at ON public.media (created_at DESC);

-- 3. profiles (singleton)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton_key TEXT NOT NULL UNIQUE DEFAULT 'default' CHECK (singleton_key = 'default'),
  full_name TEXT NOT NULL,
  headline JSONB NOT NULL,
  subheadline JSONB NOT NULL DEFAULT '""'::jsonb,
  bio_short JSONB NOT NULL DEFAULT '""'::jsonb,
  bio_paragraphs JSONB NOT NULL DEFAULT '[]'::jsonb,
  location TEXT NOT NULL DEFAULT 'Banjarmasin, ID',
  timezone TEXT NOT NULL DEFAULT 'Asia/Makassar',
  open_for_work BOOLEAN NOT NULL DEFAULT TRUE,
  id_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  availability_label JSONB NOT NULL DEFAULT '"Available for freelance"'::jsonb,
  email TEXT NOT NULL,
  avatar_media_id UUID NULL REFERENCES public.media(id) ON DELETE SET NULL,
  hero_image_media_id UUID NULL REFERENCES public.media(id) ON DELETE SET NULL,
  about_back_image_media_id UUID NULL REFERENCES public.media(id) ON DELETE SET NULL,
  setup_image_media_id UUID NULL REFERENCES public.media(id) ON DELETE SET NULL,
  setup_devices TEXT[] NOT NULL DEFAULT '{}',
  cv_url TEXT NOT NULL DEFAULT '',
  cv_file_name TEXT NOT NULL DEFAULT '',
  socials JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. projects
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title JSONB NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  summary JSONB NOT NULL,
  content JSONB NOT NULL DEFAULT '""'::jsonb,
  category TEXT NOT NULL DEFAULT 'web-app' CHECK (category IN ('web-app', 'landing', '3d', 'dashboard', 'other')),
  cover_media_id UUID NULL REFERENCES public.media(id) ON DELETE SET NULL,
  gallery_media_ids UUID[] NOT NULL DEFAULT '{}',
  tags TEXT[] NOT NULL DEFAULT '{}',
  stack TEXT[] NOT NULL DEFAULT '{}',
  year INTEGER NOT NULL CHECK (year >= 2015 AND year <= 2100),
  role JSONB NOT NULL DEFAULT '""'::jsonb,
  links JSONB NOT NULL DEFAULT '{"live":"","repo":""}'::jsonb,
  "order" INTEGER NOT NULL DEFAULT 0,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projects_status_featured_order_year
  ON public.projects (status, featured, "order", year DESC);
CREATE INDEX IF NOT EXISTS idx_projects_status_category_order
  ON public.projects (status, category, "order");
CREATE INDEX IF NOT EXISTS idx_projects_tags_gin ON public.projects USING GIN (tags);
CREATE INDEX IF NOT EXISTS idx_projects_stack_gin ON public.projects USING GIN (stack);

CREATE TRIGGER trg_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. works
CREATE TABLE IF NOT EXISTS public.works (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title JSONB NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category JSONB NOT NULL,
  year TEXT NOT NULL CHECK (char_length(year) <= 16),
  short_description JSONB NOT NULL DEFAULT '""'::jsonb,
  description JSONB NOT NULL DEFAULT '""'::jsonb,
  image JSONB NOT NULL,
  tone TEXT NOT NULL DEFAULT '#cfcfcf',
  stack TEXT[] NOT NULL DEFAULT '{}',
  live_url TEXT NOT NULL DEFAULT '',
  repo_url TEXT NOT NULL DEFAULT '',
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  "order" INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_works_published_order ON public.works (published, "order");
CREATE INDEX IF NOT EXISTS idx_works_published_featured_order ON public.works (published, featured, "order");

CREATE TRIGGER trg_works_updated_at
  BEFORE UPDATE ON public.works
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. experiences
CREATE TABLE IF NOT EXISTS public.experiences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role JSONB NOT NULL,
  company TEXT NOT NULL CHECK (char_length(company) <= 120),
  location TEXT NOT NULL DEFAULT '',
  period_label TEXT NOT NULL,
  start_date TIMESTAMPTZ NULL,
  end_date TIMESTAMPTZ NULL,
  is_current BOOLEAN NOT NULL DEFAULT FALSE,
  summary JSONB NOT NULL,
  description JSONB NOT NULL DEFAULT '""'::jsonb,
  stack TEXT[] NOT NULL DEFAULT '{}',
  "order" INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_experiences_status_order ON public.experiences (status, "order");

CREATE TRIGGER trg_experiences_updated_at
  BEFORE UPDATE ON public.experiences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. education
CREATE TABLE IF NOT EXISTS public.education (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution TEXT NOT NULL,
  title JSONB NOT NULL,
  kind TEXT NOT NULL DEFAULT 'degree' CHECK (kind IN ('degree', 'organization', 'certification')),
  period_label TEXT NOT NULL,
  description JSONB NOT NULL DEFAULT '""'::jsonb,
  "order" INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_education_status_order ON public.education (status, "order");

CREATE TRIGGER trg_education_updated_at
  BEFORE UPDATE ON public.education
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. skills
CREATE TABLE IF NOT EXISTS public.skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(name) <= 60),
  "group" TEXT NOT NULL DEFAULT 'frontend' CHECK ("group" IN ('frontend', 'backend', 'database', 'tools')),
  level TEXT NOT NULL DEFAULT 'proficient' CHECK (level IN ('core', 'proficient', 'familiar')),
  icon TEXT NOT NULL DEFAULT '',
  "order" INTEGER NOT NULL DEFAULT 0,
  show_in_marquee BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (name, "group")
);

CREATE INDEX IF NOT EXISTS idx_skills_group_order ON public.skills ("group", "order");

CREATE TRIGGER trg_skills_updated_at
  BEFORE UPDATE ON public.skills
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. creative_items
CREATE TABLE IF NOT EXISTS public.creative_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title JSONB NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('game', '3d', 'experiment')),
  summary JSONB NOT NULL DEFAULT '""'::jsonb,
  route_path TEXT NOT NULL,
  thumbnail_url TEXT NOT NULL DEFAULT '',
  cover_media_id UUID NULL REFERENCES public.media(id) ON DELETE SET NULL,
  "order" INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_creative_items_status_order ON public.creative_items (status, "order");

CREATE TRIGGER trg_creative_items_updated_at
  BEFORE UPDATE ON public.creative_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 10. availability (singleton)
CREATE TABLE IF NOT EXISTS public.availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton_key TEXT NOT NULL UNIQUE DEFAULT 'default' CHECK (singleton_key = 'default'),
  timezone TEXT NOT NULL DEFAULT 'Asia/Makassar',
  slot_duration_min INTEGER NOT NULL DEFAULT 30 CHECK (slot_duration_min >= 15 AND slot_duration_min <= 120),
  buffer_min INTEGER NOT NULL DEFAULT 0 CHECK (buffer_min >= 0 AND buffer_min <= 60),
  max_days_ahead INTEGER NOT NULL DEFAULT 30 CHECK (max_days_ahead >= 1 AND max_days_ahead <= 180),
  weekly_rules JSONB NOT NULL DEFAULT '[]'::jsonb,
  blocked_dates TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_availability_updated_at
  BEFORE UPDATE ON public.availability
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 11. bookings
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  start TIMESTAMPTZ NULL,
  "end" TIMESTAMPTZ NULL,
  visitor_timezone TEXT NOT NULL DEFAULT 'Asia/Makassar',
  name TEXT NOT NULL CHECK (char_length(name) >= 2 AND char_length(name) <= 100),
  email TEXT NOT NULL,
  topic TEXT NOT NULL CHECK (char_length(topic) >= 3 AND char_length(topic) <= 240),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined', 'cancelled')),
  meeting_url TEXT NOT NULL DEFAULT '',
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Atomic anti double-booking guarantee for active slots (pending/approved) with a scheduled date
CREATE UNIQUE INDEX IF NOT EXISTS bookings_active_slot_uidx
  ON public.bookings (start)
  WHERE start IS NOT NULL AND status IN ('pending', 'approved');
CREATE INDEX IF NOT EXISTS idx_bookings_status_start ON public.bookings (status, start);

CREATE TRIGGER trg_bookings_updated_at
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 12. knowledge_docs
CREATE TABLE IF NOT EXISTS public.knowledge_docs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE,
  title TEXT NOT NULL DEFAULT '' CHECK (char_length(title) <= 140),
  title_en TEXT NOT NULL DEFAULT '' CHECK (char_length(title_en) <= 140),
  title_id TEXT NOT NULL DEFAULT '' CHECK (char_length(title_id) <= 140),
  category TEXT NOT NULL DEFAULT 'general' CHECK (
    category IN (
      'general', 'services', 'availability', 'faq', 'technical', 'profile',
      'expertise', 'skills', 'pricing', 'projects', 'experience', 'education', 'process'
    )
  ),
  content TEXT NOT NULL DEFAULT '' CHECK (char_length(content) <= 4000),
  content_en TEXT NOT NULL DEFAULT '' CHECK (char_length(content_en) <= 4000),
  content_id TEXT NOT NULL DEFAULT '' CHECK (char_length(content_id) <= 4000),
  keywords TEXT NOT NULL DEFAULT '' CHECK (char_length(keywords) <= 500),
  tags TEXT[] NOT NULL DEFAULT '{}',
  source TEXT NOT NULL DEFAULT 'admin' CHECK (source IN ('seed', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_knowledge_docs_active_category ON public.knowledge_docs (is_active, category);
CREATE INDEX IF NOT EXISTS idx_knowledge_docs_source ON public.knowledge_docs (source);

CREATE TRIGGER trg_knowledge_docs_updated_at
  BEFORE UPDATE ON public.knowledge_docs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 13. chat_sessions
CREATE TABLE IF NOT EXISTS public.chat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL UNIQUE,
  ip TEXT NOT NULL DEFAULT 'unknown',
  country TEXT NOT NULL DEFAULT 'Local',
  region TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT 'Unknown',
  user_agent TEXT NOT NULL DEFAULT '' CHECK (char_length(user_agent) <= 400),
  lang TEXT NOT NULL DEFAULT 'en' CHECK (lang IN ('en', 'id')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_sessions_last_message_at ON public.chat_sessions (last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_ip ON public.chat_sessions (ip);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_country ON public.chat_sessions (country);

-- 14. chat_messages
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL REFERENCES public.chat_sessions(session_id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL CHECK (char_length(content) <= 4000),
  used_knowledge BOOLEAN NOT NULL DEFAULT FALSE,
  sources JSONB NOT NULL DEFAULT '[]'::jsonb,
  model TEXT NOT NULL DEFAULT '',
  lang TEXT NOT NULL DEFAULT 'en' CHECK (lang IN ('en', 'id')),
  latency_ms INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_session_created ON public.chat_messages (session_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_used_knowledge_created ON public.chat_messages (used_knowledge, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON public.chat_messages (created_at DESC);

-- 15. assets_3d
CREATE TABLE IF NOT EXISTS public.assets_3d (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title JSONB NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description JSONB NOT NULL DEFAULT '""'::jsonb,
  category JSONB NOT NULL DEFAULT '"Props"'::jsonb,
  tags TEXT[] NOT NULL DEFAULT '{}',
  glb_url TEXT NULL,
  glb_storage_key TEXT NULL,
  glb_size BIGINT NULL,
  poster_url TEXT NULL,
  poster_storage_key TEXT NULL,
  "order" INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assets_3d_published_order ON public.assets_3d (published, "order");

CREATE TRIGGER trg_assets_3d_updated_at
  BEFORE UPDATE ON public.assets_3d
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 16. tracks
CREATE TABLE IF NOT EXISTS public.tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(title) <= 140),
  artist TEXT NOT NULL CHECK (char_length(artist) <= 140),
  thumbnail_url TEXT NULL,
  thumbnail_storage_key TEXT NULL,
  audio_url TEXT NULL,
  audio_storage_key TEXT NULL,
  audio_size BIGINT NULL,
  "order" INTEGER NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  seed_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tracks_published_order ON public.tracks (published, "order");

CREATE TRIGGER trg_tracks_updated_at
  BEFORE UPDATE ON public.tracks
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
