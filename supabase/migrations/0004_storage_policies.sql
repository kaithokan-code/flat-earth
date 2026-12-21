-- =============================================================================
-- FLAT EARTH — 0004_storage_policies.sql
-- Configures storage buckets with strict MIME-type and file-size restrictions.
-- - article-media (public read, owner-scoped write/delete) — 10 MB limit
-- - avatars       (public read, owner-scoped write/delete) — 5 MB limit
-- - documents     (PRIVATE by default, owner/admin access)   — 20 MB limit
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'article-media',
    'article-media',
    true,
    10485760,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
  ),
  (
    'avatars',
    'avatars',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'documents',
    'documents',
    false,
    20971520,
    ARRAY['application/pdf']
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Helper note: object path format is always `<auth.uid()>/<timestamp>-<safe-filename>`
-- so foldername(name)[1] uniquely identifies the owner.

-- -----------------------------------------------------------------------------
-- article-media policies
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "article_media_public_read" ON storage.objects;
CREATE POLICY "article_media_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'article-media');

DROP POLICY IF EXISTS "article_media_owner_insert" ON storage.objects;
CREATE POLICY "article_media_owner_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'article-media'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "article_media_owner_delete" ON storage.objects;
CREATE POLICY "article_media_owner_delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'article-media'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

-- -----------------------------------------------------------------------------
-- avatars policies
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects;
CREATE POLICY "avatars_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatars_owner_insert" ON storage.objects;
CREATE POLICY "avatars_owner_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'avatars'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "avatars_owner_update" ON storage.objects;
CREATE POLICY "avatars_owner_update"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "avatars_owner_delete" ON storage.objects;
CREATE POLICY "avatars_owner_delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'avatars'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

-- -----------------------------------------------------------------------------
-- documents policies (private by default)
-- -----------------------------------------------------------------------------
DROP POLICY IF EXISTS "documents_owner_or_admin_read" ON storage.objects;
CREATE POLICY "documents_owner_or_admin_read"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'documents'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

DROP POLICY IF EXISTS "documents_owner_insert" ON storage.objects;
CREATE POLICY "documents_owner_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'documents'
    AND auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "documents_owner_delete" ON storage.objects;
CREATE POLICY "documents_owner_delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'documents'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );
