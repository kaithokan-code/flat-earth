import { useEffect } from 'react'

export function useDocumentMeta({ title, description, image, type = 'website' }) {
  useEffect(() => {
    const fullTitle = title
      ? `${title} — FLAT EARTH`
      : 'FLAT EARTH — Dispatches from the Edge of the Internet'
    document.title = fullTitle

    const setMeta = (selector, attr, value) => {
      if (!value) return
      let el = document.querySelector(selector)
      if (!el) {
        el = document.createElement('meta')
        if (selector.includes('property=')) {
          const match = selector.match(/property="([^"]+)"/)
          if (match) el.setAttribute('property', match[1])
        } else {
          const match = selector.match(/name="([^"]+)"/)
          if (match) el.setAttribute('name', match[1])
        }
        document.head.appendChild(el)
      }
      el.setAttribute(attr, value)
    }

    setMeta('meta[name="description"]', 'content', description)
    setMeta('meta[property="og:title"]', 'content', fullTitle)
    setMeta('meta[property="og:description"]', 'content', description)
    setMeta('meta[property="og:type"]', 'content', type)
    if (image) setMeta('meta[property="og:image"]', 'content', image)

    let canonical = document.querySelector('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.setAttribute('rel', 'canonical')
      document.head.appendChild(canonical)
    }
    canonical.setAttribute('href', window.location.href)
  }, [title, description, image, type])
}
