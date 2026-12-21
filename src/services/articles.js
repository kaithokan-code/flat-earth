import { requireSupabase } from '../supabase'
import { extractTextFromDoc, EMPTY_DOC } from '../utils/content'
import { estimateReadingTime, slugify } from '../utils/format'

const ARTICLE_CARD_SELECT = `
  id,
  author_id,
  title,
  slug,
  subtitle,
  excerpt,
  cover_image_url,
  status,
  category_id,
  is_featured,
  is_editors_pick,
  reading_time,
  view_count,
  published_at,
  created_at,
  updated_at,
  author:profiles(id, username, display_name, avatar_url, role),
  category:categories(id, name, slug),
  article_tags(tag:tags(id, name, slug))
`

const ARTICLE_FULL_SELECT = `
  ${ARTICLE_CARD_SELECT},
  content,
  content_text
`

function normalizeArticle(row) {
  if (!row) return null
  return {
    ...row,
    tags: (row.article_tags || []).map((t) => t.tag).filter(Boolean),
  }
}

export async function listCategories() {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('categories')
    .select('*')
    .order('name', { ascending: true })
  if (error) throw error
  return data || []
}

export async function listTags() {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('tags')
    .select('*')
    .order('name', { ascending: true })
  if (error) throw error
  return data || []
}

export async function listPublishedArticles({
  sort = 'latest',
  categorySlug = null,
  tagSlug = null,
  featuredOnly = false,
  editorsPickOnly = false,
  limit = 12,
  offset = 0,
} = {}) {
  const sb = requireSupabase()
  let query = sb
    .from('articles')
    .select(ARTICLE_CARD_SELECT, { count: 'exact' })
    .eq('status', 'published')

  if (featuredOnly) query = query.eq('is_featured', true)
  if (editorsPickOnly) query = query.eq('is_editors_pick', true)

  if (categorySlug) {
    const { data: cat, error: catErr } = await sb
      .from('categories')
      .select('id')
      .eq('slug', categorySlug)
      .maybeSingle()
    if (catErr) throw catErr
    if (!cat) return { items: [], count: 0 }
    query = query.eq('category_id', cat.id)
  }

  if (tagSlug) {
    const { data: tag, error: tagErr } = await sb
      .from('tags')
      .select('id')
      .eq('slug', tagSlug)
      .maybeSingle()
    if (tagErr) throw tagErr
    if (!tag) return { items: [], count: 0 }
    const { data: links, error: linkErr } = await sb
      .from('article_tags')
      .select('article_id')
      .eq('tag_id', tag.id)
    if (linkErr) throw linkErr
    const ids = (links || []).map((l) => l.article_id)
    if (!ids.length) return { items: [], count: 0 }
    query = query.in('id', ids)
  }

  if (sort === 'popular' || sort === 'trending') {
    query = query
      .order('view_count', { ascending: false })
      .order('published_at', { ascending: false })
  } else {
    query = query.order('published_at', { ascending: false })
  }

  const { data, error, count } = await query.range(offset, offset + limit - 1)
  if (error) throw error
  return {
    items: (data || []).map(normalizeArticle),
    count: count ?? 0,
  }
}

export async function getArticleBySlug(slug) {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('articles')
    .select(ARTICLE_FULL_SELECT)
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw error
  return normalizeArticle(data)
}

export async function getArticleById(id) {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('articles')
    .select(ARTICLE_FULL_SELECT)
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return normalizeArticle(data)
}

export async function getRelatedArticles(article, limit = 3) {
  if (!article) return []
  const sb = requireSupabase()
  let query = sb
    .from('articles')
    .select(ARTICLE_CARD_SELECT)
    .eq('status', 'published')
    .neq('id', article.id)
    .order('published_at', { ascending: false })
    .limit(limit)

  if (article.category_id) {
    query = query.eq('category_id', article.category_id)
  }

  const { data, error } = await query
  if (error) throw error
  return (data || []).map(normalizeArticle)
}

export async function incrementArticleViews(articleId) {
  const sb = requireSupabase()
  const { error } = await sb.rpc('increment_article_views', { p_article_id: articleId })
  if (error) {
    // Non-fatal analytics failure
    console.warn('View increment skipped:', error.message)
  }
}

export async function searchPublishedArticles(rawQuery, { limit = 20, offset = 0 } = {}) {
  const q = rawQuery?.trim()
  if (!q) return []
  const sb = requireSupabase()

  const { data: matches, error } = await sb.rpc('search_published_articles', {
    p_query: q,
    p_limit: limit,
    p_offset: offset,
  })
  if (error) throw error
  if (!matches || !matches.length) return []

  const ids = matches.map((m) => m.id)
  const { data: fullRows, error: fetchErr } = await sb
    .from('articles')
    .select(ARTICLE_CARD_SELECT)
    .in('id', ids)
  if (fetchErr) throw fetchErr

  const byId = new Map((fullRows || []).map((r) => [r.id, normalizeArticle(r)]))
  return ids.map((id) => byId.get(id)).filter(Boolean)
}

export async function ensureUniqueSlug(baseTitle, excludeId = null) {
  const sb = requireSupabase()
  const base = slugify(baseTitle) || `dispatch-${Date.now()}`
  let candidate = base

  for (let i = 0; i < 12; i += 1) {
    let query = sb.from('articles').select('id').eq('slug', candidate)
    if (excludeId) query = query.neq('id', excludeId)
    const { data, error } = await query.maybeSingle()
    if (error) throw error
    if (!data) return candidate
    candidate = `${base}-${i + 2}`
  }

  return `${base}-${Date.now().toString(36)}`
}

async function syncArticleTags(articleId, tagNames = []) {
  const sb = requireSupabase()
  const cleaned = [...new Set(tagNames.map((t) => t.trim()).filter(Boolean))].slice(0, 8)

  const { error: clearErr } = await sb.from('article_tags').delete().eq('article_id', articleId)
  if (clearErr) throw clearErr
  if (!cleaned.length) return

  const tagIds = []
  for (const name of cleaned) {
    const slug = slugify(name)
    if (!slug) continue
    const { data: existing } = await sb
      .from('tags')
      .select('id')
      .eq('slug', slug)
      .maybeSingle()

    if (existing?.id) {
      tagIds.push(existing.id)
      continue
    }

    const { data: created, error: createErr } = await sb
      .from('tags')
      .insert({ name: name.slice(0, 40), slug })
      .select('id')
      .single()

    if (createErr) {
      // Handle race condition if another request inserted the tag
      const { data: retry } = await sb.from('tags').select('id').eq('slug', slug).maybeSingle()
      if (retry?.id) tagIds.push(retry.id)
      else throw createErr
    } else if (created?.id) {
      tagIds.push(created.id)
    }
  }

  if (tagIds.length) {
    const rows = [...new Set(tagIds)].map((tag_id) => ({ article_id: articleId, tag_id }))
    const { error: linkErr } = await sb.from('article_tags').insert(rows)
    if (linkErr) throw linkErr
  }
}

export async function saveArticle({
  id = null,
  authorId,
  title,
  subtitle = '',
  excerpt = '',
  content = EMPTY_DOC,
  coverImageUrl = null,
  categoryId = null,
  status = 'draft',
  tags = [],
  existingPublishedAt = null,
}) {
  const sb = requireSupabase()
  const cleanTitle = title.trim()
  if (cleanTitle.length < 3) throw new Error('Title must be at least 3 characters.')

  const plainText = extractTextFromDoc(content)
  const finalExcerpt =
    excerpt.trim() || plainText.replace(/\s+/g, ' ').slice(0, 220) || ''
  const readingTime = estimateReadingTime(plainText)
  const slug = await ensureUniqueSlug(cleanTitle, id)

  const payload = {
    title: cleanTitle,
    slug,
    subtitle: subtitle.trim() || null,
    excerpt: finalExcerpt || null,
    content,
    content_text: plainText,
    cover_image_url: coverImageUrl || null,
    category_id: categoryId || null,
    status,
    reading_time: readingTime,
    published_at:
      status === 'published'
        ? existingPublishedAt || new Date().toISOString()
        : existingPublishedAt || null,
  }

  let saved
  if (id) {
    const { data, error } = await sb
      .from('articles')
      .update(payload)
      .eq('id', id)
      .select(ARTICLE_FULL_SELECT)
      .single()
    if (error) throw error
    saved = data
  } else {
    const { data, error } = await sb
      .from('articles')
      .insert({ ...payload, author_id: authorId })
      .select(ARTICLE_FULL_SELECT)
      .single()
    if (error) throw error
    saved = data
  }

  await syncArticleTags(saved.id, tags)
  return getArticleById(saved.id)
}

export async function deleteArticle(id) {
  const sb = requireSupabase()
  const { error } = await sb.from('articles').delete().eq('id', id)
  if (error) throw error
}

export async function listMyArticles(authorId, { status = null } = {}) {
  const sb = requireSupabase()
  let query = sb
    .from('articles')
    .select(ARTICLE_CARD_SELECT)
    .eq('author_id', authorId)
    .order('updated_at', { ascending: false })
  if (status) query = query.eq('status', status)
  const { data, error } = await query
  if (error) throw error
  return (data || []).map(normalizeArticle)
}

export async function listAuthorPublishedArticles(authorId) {
  const sb = requireSupabase()
  const { data, error } = await sb
    .from('articles')
    .select(ARTICLE_CARD_SELECT)
    .eq('author_id', authorId)
    .eq('status', 'published')
    .order('published_at', { ascending: false })
  if (error) throw error
  return (data || []).map(normalizeArticle)
}

export async function subscribeNewsletter(email) {
  const sb = requireSupabase()
  const clean = email.trim().toLowerCase()
  const { error } = await sb
    .from('newsletter_subscribers')
    .insert({ email: clean, status: 'active' })
  if (error) {
    if (error.code === '23505') {
      return { alreadySubscribed: true }
    }
    throw error
  }
  return { alreadySubscribed: false }
}
