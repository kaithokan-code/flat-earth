-- =============================================================================
-- FLAT EARTH — 0005_indexes_and_search.sql
-- Performance indexes and PostgreSQL full-text search RPC for published articles.
-- =============================================================================

-- Profiles
CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);

-- Articles
CREATE INDEX IF NOT EXISTS idx_articles_author_id ON public.articles(author_id);
CREATE INDEX IF NOT EXISTS idx_articles_category_id ON public.articles(category_id);
CREATE INDEX IF NOT EXISTS idx_articles_status_published_at ON public.articles(status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_featured ON public.articles(is_featured) WHERE status = 'published' AND is_featured = true;
CREATE INDEX IF NOT EXISTS idx_articles_editors_pick ON public.articles(is_editors_pick) WHERE status = 'published' AND is_editors_pick = true;
CREATE INDEX IF NOT EXISTS idx_articles_view_count ON public.articles(view_count DESC) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS idx_articles_search_vector ON public.articles USING GIN (search_vector);
CREATE INDEX IF NOT EXISTS idx_articles_title_trgm ON public.articles USING GIN (title gin_trgm_ops);

-- Article tags
CREATE INDEX IF NOT EXISTS idx_article_tags_tag_id ON public.article_tags(tag_id);

-- Comments
CREATE INDEX IF NOT EXISTS idx_comments_article_id_created ON public.comments(article_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_comments_user_id ON public.comments(user_id);

-- Reactions
CREATE INDEX IF NOT EXISTS idx_reactions_article_id ON public.article_reactions(article_id);
CREATE INDEX IF NOT EXISTS idx_reactions_user_id ON public.article_reactions(user_id);

-- Bookmarks
CREATE INDEX IF NOT EXISTS idx_bookmarks_user_id_created ON public.bookmarks(user_id, created_at DESC);

-- Reports
CREATE INDEX IF NOT EXISTS idx_reports_status_created ON public.reports(status, created_at DESC);

-- -----------------------------------------------------------------------------
-- Safe full-text + category + tag search RPC (published articles only)
-- Uses plainto_tsquery / websearch_to_tsquery (parameterized; zero SQL injection).
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.search_published_articles(
  p_query TEXT,
  p_limit INT DEFAULT 20,
  p_offset INT DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  author_id UUID,
  title TEXT,
  slug TEXT,
  subtitle TEXT,
  excerpt TEXT,
  cover_image_url TEXT,
  category_id UUID,
  reading_time INT,
  view_count INT,
  published_at TIMESTAMPTZ,
  rank REAL
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH q AS (
    SELECT websearch_to_tsquery('english', trim(COALESCE(p_query, ''))) AS tsq,
           lower(trim(COALESCE(p_query, ''))) AS raw_q
  )
  SELECT
    a.id,
    a.author_id,
    a.title,
    a.slug,
    a.subtitle,
    a.excerpt,
    a.cover_image_url,
    a.category_id,
    a.reading_time,
    a.view_count,
    a.published_at,
    ts_rank_cd(a.search_vector, q.tsq) AS rank
  FROM public.articles a
  CROSS JOIN q
  LEFT JOIN public.categories c ON c.id = a.category_id
  WHERE a.status = 'published'
    AND q.raw_q <> ''
    AND (
      a.search_vector @@ q.tsq
      OR lower(a.title) LIKE '%' || q.raw_q || '%'
      OR lower(COALESCE(c.name, '')) LIKE '%' || q.raw_q || '%'
      OR EXISTS (
        SELECT 1
        FROM public.article_tags atg
        JOIN public.tags t ON t.id = atg.tag_id
        WHERE atg.article_id = a.id
          AND lower(t.name) LIKE '%' || q.raw_q || '%'
      )
    )
  ORDER BY rank DESC, a.published_at DESC
  LIMIT LEAST(GREATEST(p_limit, 1), 50)
  OFFSET GREATEST(p_offset, 0);
$$;
