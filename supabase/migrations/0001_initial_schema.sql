-- =============================================================================
-- FLAT EARTH — 0001_initial_schema.sql
-- Core PostgreSQL schema for the general-purpose publishing platform.
-- Safe & non-destructive: uses IF NOT EXISTS and preserves any legacy tables
-- (such as `posts` or `reactions` from the previous MVP) untouched.
-- =============================================================================

-- Required extension for UUID generation and fuzzy text search
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- -----------------------------------------------------------------------------
-- 1. profiles
-- Extends auth.users with public author details and DB-controlled role.
-- Users MUST NOT be able to escalate their own role (enforced in 0002 & 0003).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL UNIQUE CHECK (char_length(username) >= 3 AND char_length(username) <= 32),
  display_name TEXT CHECK (display_name IS NULL OR char_length(display_name) <= 60),
  avatar_url TEXT,
  bio TEXT CHECK (bio IS NULL OR char_length(bio) <= 400),
  website_url TEXT CHECK (website_url IS NULL OR website_url ~* '^https?://'),
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 2. categories
-- General-purpose editorial categories for article organization.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE CHECK (char_length(name) >= 2 AND char_length(name) <= 50),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description TEXT CHECK (description IS NULL OR char_length(description) <= 280),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 3. tags
-- Flexible topic tags attached to articles via article_tags.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE CHECK (char_length(name) >= 1 AND char_length(name) <= 40),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 4. articles
-- Core publishing table. Content is stored as Tiptap JSONB (safe structured
-- representation; never raw unsanitized HTML).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) >= 3 AND char_length(title) <= 180),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  subtitle TEXT CHECK (subtitle IS NULL OR char_length(subtitle) <= 280),
  excerpt TEXT CHECK (excerpt IS NULL OR char_length(excerpt) <= 500),
  content JSONB NOT NULL DEFAULT '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb,
  content_text TEXT NOT NULL DEFAULT '',
  cover_image_url TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_editors_pick BOOLEAN NOT NULL DEFAULT false,
  reading_time INTEGER NOT NULL DEFAULT 1 CHECK (reading_time >= 1),
  view_count INTEGER NOT NULL DEFAULT 0 CHECK (view_count >= 0),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  search_vector tsvector
);

-- -----------------------------------------------------------------------------
-- 5. article_tags (many-to-many join)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.article_tags (
  article_id UUID NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  PRIMARY KEY (article_id, tag_id)
);

-- -----------------------------------------------------------------------------
-- 6. comments (supports optional nested replies via parent_id)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id UUID NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.comments(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(trim(body)) >= 1 AND char_length(body) <= 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 7. article_reactions (one active reaction per user per article)
-- Preserves the 5 existing reaction types: like, love, wow, haha, sad.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.article_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id UUID NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reaction_type TEXT NOT NULL CHECK (reaction_type IN ('like', 'love', 'wow', 'haha', 'sad')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (article_id, user_id)
);

-- -----------------------------------------------------------------------------
-- 8. bookmarks (private saved articles per user)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id UUID NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (article_id, user_id)
);

-- -----------------------------------------------------------------------------
-- 9. reports (articles or comments moderation queue)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  article_id UUID REFERENCES public.articles(id) ON DELETE CASCADE,
  comment_id UUID REFERENCES public.comments(id) ON DELETE CASCADE,
  reason TEXT NOT NULL CHECK (reason IN (
    'spam',
    'harassment',
    'misinformation',
    'copyright',
    'nsfw',
    'other'
  )),
  description TEXT CHECK (description IS NULL OR char_length(description) <= 1000),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ,
  CONSTRAINT reports_target_check CHECK (
    (article_id IS NOT NULL AND comment_id IS NULL)
    OR (article_id IS NULL AND comment_id IS NOT NULL)
  )
);

-- -----------------------------------------------------------------------------
-- 10. newsletter_subscribers (real subscription backend)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.newsletter_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'unsubscribed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- Seed default general-purpose categories (idempotent)
-- -----------------------------------------------------------------------------
INSERT INTO public.categories (name, slug, description) VALUES
  ('Technology', 'technology', 'Software, hardware, AI, and suspiciously smart devices.'),
  ('Internet Culture', 'internet-culture', 'Memes, rabbit holes, digital folklore, and online phenomena.'),
  ('Science & Space', 'science-space', 'Discoveries, physics, astronomy, and things orbiting above us.'),
  ('Essays', 'essays', 'Long-form thinking, hot takes, and carefully researched dispatches.'),
  ('Design & Art', 'design-art', 'Visual craft, typography, interfaces, and creative experiments.'),
  ('History & Lore', 'history-lore', 'Forgotten events, weird archives, and strange chapters of the past.'),
  ('Humor', 'humor', 'Satire, absurdity, and strictly unverified observations.'),
  ('Guides', 'guides', 'Practical walkthroughs, tutorials, and field manuals.'),
  ('Music & Film', 'music-film', 'Soundtracks, cinema, television, and cultural signals.'),
  ('Field Reports', 'field-reports', 'First-hand stories, travel notes, and real-world observations.')
ON CONFLICT (slug) DO NOTHING;
