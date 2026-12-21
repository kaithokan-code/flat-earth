-- =============================================================================
-- FLAT EARTH — 0003_rls_policies.sql
-- Enables Row Level Security on every user-facing table and enforces strict
-- least-privilege access rules at the PostgreSQL layer.
-- =============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- profiles
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_select_public" ON public.profiles;
CREATE POLICY "profiles_select_public"
  ON public.profiles FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id AND role = 'member');

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- -----------------------------------------------------------------------------
-- categories (public read, admin write)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "categories_select_public" ON public.categories;
CREATE POLICY "categories_select_public"
  ON public.categories FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "categories_admin_insert" ON public.categories;
CREATE POLICY "categories_admin_insert"
  ON public.categories FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "categories_admin_update" ON public.categories;
CREATE POLICY "categories_admin_update"
  ON public.categories FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "categories_admin_delete" ON public.categories;
CREATE POLICY "categories_admin_delete"
  ON public.categories FOR DELETE
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- tags (public read, authenticated create, admin update/delete)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "tags_select_public" ON public.tags;
CREATE POLICY "tags_select_public"
  ON public.tags FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "tags_auth_insert" ON public.tags;
CREATE POLICY "tags_auth_insert"
  ON public.tags FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "tags_admin_update" ON public.tags;
CREATE POLICY "tags_admin_update"
  ON public.tags FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "tags_admin_delete" ON public.tags;
CREATE POLICY "tags_admin_delete"
  ON public.tags FOR DELETE
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- articles
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "articles_select_published_or_owner_or_admin" ON public.articles;
CREATE POLICY "articles_select_published_or_owner_or_admin"
  ON public.articles FOR SELECT
  USING (
    status = 'published'
    OR auth.uid() = author_id
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "articles_insert_own" ON public.articles;
CREATE POLICY "articles_insert_own"
  ON public.articles FOR INSERT
  WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "articles_update_own_or_admin" ON public.articles;
CREATE POLICY "articles_update_own_or_admin"
  ON public.articles FOR UPDATE
  USING (auth.uid() = author_id OR public.is_admin())
  WITH CHECK (auth.uid() = author_id OR public.is_admin());

DROP POLICY IF EXISTS "articles_delete_own_or_admin" ON public.articles;
CREATE POLICY "articles_delete_own_or_admin"
  ON public.articles FOR DELETE
  USING (auth.uid() = author_id OR public.is_admin());

-- -----------------------------------------------------------------------------
-- article_tags
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "article_tags_select_visible" ON public.article_tags;
CREATE POLICY "article_tags_select_visible"
  ON public.article_tags FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.id = article_id
        AND (a.status = 'published' OR a.author_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "article_tags_insert_owner_or_admin" ON public.article_tags;
CREATE POLICY "article_tags_insert_owner_or_admin"
  ON public.article_tags FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.id = article_id
        AND (a.author_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "article_tags_delete_owner_or_admin" ON public.article_tags;
CREATE POLICY "article_tags_delete_owner_or_admin"
  ON public.article_tags FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.id = article_id
        AND (a.author_id = auth.uid() OR public.is_admin())
    )
  );

-- -----------------------------------------------------------------------------
-- comments
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "comments_select_on_published" ON public.comments;
CREATE POLICY "comments_select_on_published"
  ON public.comments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.id = article_id
        AND (a.status = 'published' OR a.author_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "comments_insert_own_on_published" ON public.comments;
CREATE POLICY "comments_insert_own_on_published"
  ON public.comments FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.id = article_id AND a.status = 'published'
    )
  );

DROP POLICY IF EXISTS "comments_update_own" ON public.comments;
CREATE POLICY "comments_update_own"
  ON public.comments FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "comments_delete_own_or_admin" ON public.comments;
CREATE POLICY "comments_delete_own_or_admin"
  ON public.comments FOR DELETE
  USING (auth.uid() = user_id OR public.is_admin());

-- -----------------------------------------------------------------------------
-- article_reactions
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "reactions_select_on_published" ON public.article_reactions;
CREATE POLICY "reactions_select_on_published"
  ON public.article_reactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.id = article_id AND (a.status = 'published' OR a.author_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "reactions_insert_own" ON public.article_reactions;
CREATE POLICY "reactions_insert_own"
  ON public.article_reactions FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.id = article_id AND a.status = 'published'
    )
  );

DROP POLICY IF EXISTS "reactions_update_own" ON public.article_reactions;
CREATE POLICY "reactions_update_own"
  ON public.article_reactions FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "reactions_delete_own" ON public.article_reactions;
CREATE POLICY "reactions_delete_own"
  ON public.article_reactions FOR DELETE
  USING (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- bookmarks (strictly private to owner)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "bookmarks_select_own" ON public.bookmarks;
CREATE POLICY "bookmarks_select_own"
  ON public.bookmarks FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "bookmarks_insert_own" ON public.bookmarks;
CREATE POLICY "bookmarks_insert_own"
  ON public.bookmarks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "bookmarks_delete_own" ON public.bookmarks;
CREATE POLICY "bookmarks_delete_own"
  ON public.bookmarks FOR DELETE
  USING (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- reports (authenticated users submit; admins read/manage)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "reports_insert_auth" ON public.reports;
CREATE POLICY "reports_insert_auth"
  ON public.reports FOR INSERT
  WITH CHECK (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "reports_select_admin" ON public.reports;
CREATE POLICY "reports_select_admin"
  ON public.reports FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "reports_update_admin" ON public.reports;
CREATE POLICY "reports_update_admin"
  ON public.reports FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "reports_delete_admin" ON public.reports;
CREATE POLICY "reports_delete_admin"
  ON public.reports FOR DELETE
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- newsletter_subscribers (anyone can subscribe; only admins can read/manage)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "newsletter_insert_public" ON public.newsletter_subscribers;
CREATE POLICY "newsletter_insert_public"
  ON public.newsletter_subscribers FOR INSERT
  WITH CHECK (status = 'active');

DROP POLICY IF EXISTS "newsletter_select_admin" ON public.newsletter_subscribers;
CREATE POLICY "newsletter_select_admin"
  ON public.newsletter_subscribers FOR SELECT
  USING (public.is_admin());

DROP POLICY IF EXISTS "newsletter_delete_admin" ON public.newsletter_subscribers;
CREATE POLICY "newsletter_delete_admin"
  ON public.newsletter_subscribers FOR DELETE
  USING (public.is_admin());
