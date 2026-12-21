/**
 * Extracts plain text from a Tiptap JSON document for search indexing,
 * automatic excerpts, and reading-time calculation.
 */
export function extractTextFromDoc(node) {
  if (!node) return ''
  if (typeof node === 'string') return node
  if (typeof node !== 'object') return ''

  if (node.type === 'text' && typeof node.text === 'string') {
    return node.text
  }

  if (Array.isArray(node.content)) {
    return node.content
      .map(extractTextFromDoc)
      .filter(Boolean)
      .join(node.type === 'doc' ? '\n\n' : ' ')
      .replace(/[ \t]+/g, ' ')
      .trim()
  }

  return ''
}

export const EMPTY_DOC = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
}

export const REACTIONS = [
  { key: 'like', emoji: '👍', label: 'Like' },
  { key: 'love', emoji: '❤️', label: 'Love' },
  { key: 'wow', emoji: '😮', label: 'Whoa' },
  { key: 'haha', emoji: '😂', label: 'Haha' },
  { key: 'sad', emoji: '😢', label: 'Sad' },
]

export const REPORT_REASONS = [
  { value: 'spam', label: 'Spam or self-promotion' },
  { value: 'harassment', label: 'Harassment or abuse' },
  { value: 'misinformation', label: 'Harmful misinformation' },
  { value: 'copyright', label: 'Copyright violation' },
  { value: 'nsfw', label: 'Unsuitable / NSFW content' },
  { value: 'other', label: 'Other issue' },
]
