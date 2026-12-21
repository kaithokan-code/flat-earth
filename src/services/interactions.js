import { requireSupabase } from '../supabase'

export async function listComments(articleId) {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('comments')
    .select('*, author:profiles(id, username, display_name, avatar_url, role)')
    .eq('article_id', articleId)
    .order('created_at', { ascending: true })
  if (error) throw error
  return data || []
}

export async function addComment({ articleId, userId, body, parentId = null }) {
  const sb = requireSupabase()
  const trimmed = body.trim()
  if (!trimmed) throw new Error('Comment cannot be empty.')
  const { data, error } = await sb
    .from('comments')
    .insert({
      article_id: articleId,
      user_id: userId,
      body: trimmed,
      parent_id: parentId,
    })
    .select('*, author:profiles(id, username, display_name, avatar_url, role)')
    .single()
  if (error) throw error
  return data
}

export async function deleteComment(commentId) {
  const sb = requireSupabase()
  const { error } = await sb.from('comments').delete().eq('id', commentId)
  if (error) throw error
}

export async function listReactions(articleId) {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('article_reactions')
    .select('id, article_id, user_id, reaction_type')
    .eq('article_id', articleId)
  if (error) throw error
  return data || []
}

export async function toggleReaction({ articleId, userId, reactionType, existingType }) {
  const sb = requireSupabase()
  if (existingType === reactionType) {
    const { error } = await sb
      .from('article_reactions')
      .delete()
      .match({ article_id: articleId, user_id: userId })
    if (error) throw error
    return null
  }

  const { error } = await sb.from('article_reactions').upsert(
    {
      article_id: articleId,
      user_id: userId,
      reaction_type: reactionType,
    },
    { onConflict: 'article_id,user_id' }
  )
  if (error) throw error
  return reactionType
}

export async function isBookmarked(articleId, userId) {
  if (!userId) return false
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('bookmarks')
    .select('id')
    .match({ article_id: articleId, user_id: userId })
    .maybeSingle()
  if (error) throw error
  return Boolean(data)
}

export async function toggleBookmark({ articleId, userId, currentlyBookmarked }) {
  const sb = requireSupabase()
  if (currentlyBookmarked) {
    const { error } = await sb
      .from('bookmarks')
      .delete()
      .match({ article_id: articleId, user_id: userId })
    if (error) throw error
    return false
  }
  const { error } = await sb
    .from('bookmarks')
    .insert({ article_id: articleId, user_id: userId })
  if (error) throw error
  return true
}

export async function listMyBookmarks(userId) {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('bookmarks')
    .select(`
      id,
      created_at,
      article:articles(
        id, title, slug, subtitle, excerpt, cover_image_url, reading_time,
        view_count, published_at, status,
        author:profiles(id, username, display_name, avatar_url),
        category:categories(id, name, slug)
      )
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return (data || [])
    .map((row) => row.article)
    .filter((a) => a && a.status === 'published')
}

export async function submitReport({
  reporterId,
  articleId = null,
  commentId = null,
  reason,
  description = '',
}) {
  const sb = requireSupabase()
  const { error } = await sb.from('reports').insert({
    reporter_id: reporterId,
    article_id: articleId,
    comment_id: commentId,
    reason,
    description: description.trim() || null,
  })
  if (error) throw error
}
