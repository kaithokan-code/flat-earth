export const SYSTEM_NOTICES = [
  'THE TRUTH IS LOADING...',
  'ANOTHER DOCUMENT LEAKED.',
  'YOUR BROWSER KNOWS TOO MUCH.',
  'CLASSIFIED — AVAILABLE TO EVERYONE.',
  'THE ALGORITHM IS WATCHING.',
  'WELCOME TO THE EDGE OF THE INTERNET.',
  'SIGNAL ACQUIRED. PROCEED NORMALLY.',
  'ZERO SATELLITES WERE HARMED.',
]

export function pickNotice(seed = 0) {
  return SYSTEM_NOTICES[Math.abs(seed) % SYSTEM_NOTICES.length]
}

export const EMPTY_COPY = {
  articles: {
    badge: 'ARCHIVE STATUS: QUIET',
    title: 'No declassified files yet.',
    body: 'Either nobody has published anything here, or someone redacted the entire database. Be the first to file a report.',
  },
  search: {
    badge: 'SIGNAL NOT FOUND',
    title: 'Nothing matches that query.',
    body: 'Try a broader keyword, check another category, or pretend the information was scrubbed before you arrived.',
  },
  bookmarks: {
    badge: 'VAULT EMPTY',
    title: 'No saved dispatches yet.',
    body: 'Bookmark any article while reading to stash it in your private archive.',
  },
  drafts: {
    badge: 'REDACTION IN PROGRESS',
    title: 'No drafts on your desk.',
    body: 'Start writing something brilliant, weird, or mildly informative.',
  },
}
