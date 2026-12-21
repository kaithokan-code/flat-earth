-- =============================================================================
-- FLAT EARTH — 0002_functions_and_triggers.sql
-- Helper functions, SECURITY DEFINER admin checks, role-escalation protection,
-- automatic profile creation on signup, updated_at triggers, and search vector.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Generic updated_at timestamp trigger function
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_articles_updated_at ON public.articles;
CREATE TRIGGER trg_articles_updated_at
  BEFORE UPDATE ON public.articles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_comments_updated_at ON public.comments;
CREATE TRIGGER trg_comments_updated_at
  BEFORE UPDATE ON public.comments
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- -----------------------------------------------------------------------------
-- 2. Trusted admin check helper (SECURITY DEFINER with locked search_path)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- -----------------------------------------------------------------------------
-- 3. Prevent privilege escalation on profiles.role
-- Even if a user attempts to send role='admin' in an UPDATE payload, it is
-- blocked unless called by service_role/SQL editor (auth.uid() IS NULL) or an
-- existing admin.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_role_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
      RAISE EXCEPTION 'Permission denied: cannot modify role.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_prevent_role_change ON public.profiles;
CREATE TRIGGER trg_profiles_prevent_role_change
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_change();

-- -----------------------------------------------------------------------------
-- 4. Auto-create profile row when a new auth.users record is created
-- Generates a safe unique username from metadata or email prefix.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  raw_name TEXT;
  clean_name TEXT;
  final_name TEXT;
  suffix INT := 0;
BEGIN
  raw_name := COALESCE(
    NEW.raw_user_meta_data->>'username',
    split_part(NEW.email, '@', 1),
    'agent'
  );

  -- Sanitize to lowercase alphanumeric + underscore, min length 3
  clean_name := lower(regexp_replace(raw_name, '[^a-zA-Z0-9_]', '', 'g'));
  IF char_length(clean_name) < 3 THEN
    clean_name := 'agent_' || substr(replace(NEW.id::text, '-', ''), 1, 6);
  END IF;
  clean_name := left(clean_name, 26);

  final_name := clean_name;
  WHILE EXISTS (SELECT 1 FROM public.profiles WHERE username = final_name) LOOP
    suffix := suffix + 1;
    final_name := clean_name || '_' || suffix::text;
  END LOOP;

  INSERT INTO public.profiles (id, username, display_name, role)
  VALUES (
    NEW.id,
    final_name,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'display_name', ''), raw_name),
    'member'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 5. Keep articles.search_vector synchronized for PostgreSQL full-text search
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_article_search_vector()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('english', COALESCE(NEW.title, '')), 'A') ||
    setweight(to_tsvector('english', COALESCE(NEW.subtitle, '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(NEW.excerpt, '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(NEW.content_text, '')), 'C');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_articles_search_vector ON public.articles;
CREATE TRIGGER trg_articles_search_vector
  BEFORE INSERT OR UPDATE OF title, subtitle, excerpt, content_text
  ON public.articles
  FOR EACH ROW EXECUTE FUNCTION public.update_article_search_vector();

-- -----------------------------------------------------------------------------
-- 6. Prevent non-admins from flipping editorial flags (featured / editors_pick)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.protect_editorial_flags()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (auth.uid() IS NOT NULL AND NOT public.is_admin()) THEN
    IF TG_OP = 'INSERT' THEN
      NEW.is_featured := false;
      NEW.is_editors_pick := false;
      NEW.view_count := 0;
    ELSIF TG_OP = 'UPDATE' THEN
      NEW.is_featured := OLD.is_featured;
      NEW.is_editors_pick := OLD.is_editors_pick;
      NEW.view_count := OLD.view_count;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_articles_protect_flags ON public.articles;
CREATE TRIGGER trg_articles_protect_flags
  BEFORE INSERT OR UPDATE ON public.articles
  FOR EACH ROW EXECUTE FUNCTION public.protect_editorial_flags();

-- -----------------------------------------------------------------------------
-- 7. Safe view counter RPC (only increments published articles)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.increment_article_views(p_article_id UUID)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.articles
  SET view_count = view_count + 1
  WHERE id = p_article_id AND status = 'published';
$$;

-- -----------------------------------------------------------------------------
-- 8. Admin RPC to remove a non-admin user and cascade their records
-- Strictly guarded by public.is_admin().
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_remove_user(uid UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: admin privileges required.';
  END IF;

  IF uid = auth.uid() THEN
    RAISE EXCEPTION 'Cannot remove your own admin account.';
  END IF;

  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = uid AND role = 'admin') THEN
    RAISE EXCEPTION 'Cannot remove another administrator account.';
  END IF;

  DELETE FROM auth.users WHERE id = uid;
END;
$$;

-- -----------------------------------------------------------------------------
-- 9. Admin RPC to safely grant platform stats without exposing private tables
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_get_stats()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: admin privileges required.';
  END IF;

  RETURN jsonb_build_object(
    'total_users', (SELECT count(*) FROM public.profiles),
    'total_published', (SELECT count(*) FROM public.articles WHERE status = 'published'),
    'total_drafts', (SELECT count(*) FROM public.articles WHERE status = 'draft'),
    'total_comments', (SELECT count(*) FROM public.comments),
    'total_reactions', (SELECT count(*) FROM public.article_reactions),
    'open_reports', (SELECT count(*) FROM public.reports WHERE status = 'open'),
    'newsletter_subscribers', (SELECT count(*) FROM public.newsletter_subscribers WHERE status = 'active')
  );
END;
$$;
