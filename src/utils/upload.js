import { requireSupabase } from '../supabase'

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const PDF_TYPES = ['application/pdf']

function sanitizeFilename(name = 'file') {
  return name.replace(/[^\w.-]/g, '_').replace(/_{2,}/g, '_').slice(0, 80)
}

export async function uploadFile({ bucket, userId, file, kind = 'image' }) {
  if (!userId) throw new Error('You must be signed in to upload files.')
  if (!file) throw new Error('No file selected.')

  let allowed = IMAGE_TYPES
  let maxBytes = 10 * 1024 * 1024 // 10 MB
  let label = 'JPG, PNG, WebP, or GIF'

  if (kind === 'avatar') {
    allowed = AVATAR_TYPES
    maxBytes = 5 * 1024 * 1024
    label = 'JPG, PNG, or WebP'
  } else if (kind === 'pdf') {
    allowed = PDF_TYPES
    maxBytes = 20 * 1024 * 1024
    label = 'PDF'
  }

  if (!allowed.includes(file.type)) {
    throw new Error(`Invalid file type. Allowed: ${label}.`)
  }
  if (file.size > maxBytes) {
    throw new Error(`File too large. Maximum size is ${Math.round(maxBytes / 1048576)} MB.`)
  }

  const path = `${userId}/${Date.now()}-${sanitizeFilename(file.name)}`
  const sb = requireSupabase()
  const { error } = await sb.storage.from(bucket).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  })
  if (error) throw error

  const { data } = sb.storage.from(bucket).getPublicUrl(path)
  return { url: data.publicUrl, path }
}
