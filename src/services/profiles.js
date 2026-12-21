import { requireSupabase } from '../supabase'
import { slugify } from '../utils/format'

export async function getProfileByUsername(username) {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('profiles')
    .select('id, username, display_name, avatar_url, bio, website_url, role, created_at')
    .eq('username', username)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function getProfileById(id) {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('profiles')
    .select('id, username, display_name, avatar_url, bio, website_url, role, created_at')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function updateProfile(userId, patch) {
  const sb = requireSupabase()
  const safePatch = {
    username: patch.username?.trim(),
    display_name: patch.display_name?.trim() || null,
    bio: patch.bio?.trim() || null,
    website_url: patch.website_url?.trim() || null,
  }
  if (patch.avatar_url !== undefined) {
    safePatch.avatar_url = patch.avatar_url
  }

  const { data, error } = await sb
    .from('profiles')
    .update(safePatch)
    .eq('id', userId)
    .select('*')
    .single()
  if (error) throw error
  return data
}

export async function getDashboardStats(userId) {
  const sb = requireSupabase()
  const { data: myArticles, error: artErr } = await sb
    .from('articles')
    .select('id, status')
    .eq('author_id', userId)
  if (artErr) throw artErr

  const published = (myArticles || []).filter((a) => a.status === 'published').length
  const drafts = (myArticles || []).filter((a) => a.status === 'draft').length
  const ids = (myArticles || []).map((a) => a.id)

  let commentsReceived = 0
  let reactionsReceived = 0

  if (ids.length) {
    const [{ count: cCount, error: cErr }, { count: rCount, error: rErr }] =
      await Promise.all([
        sb
          .from('comments')
          .select('id', { count: 'exact', head: true })
          .in('article_id', ids),
        sb
          .from('article_reactions')
          .select('id', { count: 'exact', head: true })
          .in('article_id', ids),
      ])
    if (cErr) throw cErr
    if (rErr) throw rErr
    commentsReceived = cCount ?? 0
    reactionsReceived = rCount ?? 0
  }

  return { published, drafts, commentsReceived, reactionsReceived }
}

// -----------------------------------------------------------------------------
// Admin services (server-enforced by RLS & SECURITY DEFINER RPCs)
// -----------------------------------------------------------------------------
export async function adminGetStats() {
  const sb = requireSupabase()
  const { data, error } = await sb.rpc('admin_get_stats')
  if (error) throw error
  return data
}

export async function adminListReports() {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('reports')
    .select(`
      *,
      reporter:profiles!reports_reporter_id_fkey(id, username, display_name),
      article:articles(id, title, slug),
      comment:comments(id, body, article_id)
    `)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function adminUpdateReportStatus(reportId, status) {
  const sb = requireSupabase()
  const { error } = await sb
    .from('reports')
    .update({ status, reviewed_at: new Date().toISOString() })
    .eq('id', reportId)
  if (error) throw error
}

export async function adminListUsers() {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('profiles')
    .select('id, username, display_name, avatar_url, role, created_at')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function adminRemoveUser(uid) {
  const sb = requireSupabase()
  const { error } = await sb.rpc('admin_remove_user', { uid })
  if (error) throw error
}

export async function adminListAllArticles() {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('articles')
    .select(`
      id, title, slug, status, is_featured, is_editors_pick, view_count, published_at, created_at,
      author:profiles(username, display_name),
      category:categories(name)
    `)
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw error
  return data || []
}

export async function adminToggleArticleFlag(articleId, field, value) {
  if (!['is_featured', 'is_editors_pick'].includes(field)) {
    throw new Error('Invalid flag field')
  }
  const sb = requireSupabase()
  const { error } = await sb
    .from('articles')
    .update({ [field]: value })
    .eq('id', articleId)
  if (error) throw error
}

export async function adminCreateCategory({ name, description = '' }) {
  const sb = requireSupabase()
  const slug = slugify(name)
  const { data, error } = await sb
    .from('categories')
    .insert({ name: name.trim(), slug, description: description.trim() || null })
    .select('*')
    .single()
  if (error) throw error
  return data
}

export async function adminDeleteCategory(id) {
  const sb = requireSupabase()
  const { error } = await sb.from('categories').delete().eq('id', id)
  if (error) throw error
}
