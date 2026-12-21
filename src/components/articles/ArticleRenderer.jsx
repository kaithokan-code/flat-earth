import { Fragment } from 'react'
import { safeUrl } from '../../utils/format'

function renderMarks(text, marks = [], keyPrefix) {
  return marks.reduce((acc, mark, idx) => {
    const k = `${keyPrefix}-m-${idx}`
    switch (mark.type) {
      case 'bold':
        return <strong key={k}>{acc}</strong>
      case 'italic':
        return <em key={k}>{acc}</em>
      case 'underline':
        return <u key={k}>{acc}</u>
      case 'strike':
        return <s key={k}>{acc}</s>
      case 'code':
        return <code key={k}>{acc}</code>
      case 'link': {
        const href = safeUrl(mark.attrs?.href)
        if (!href) return acc
        return (
          <a key={k} href={href} target="_blank" rel="noopener noreferrer">
            {acc}
          </a>
        )
      }
      default:
        return acc
    }
  }, text)
}

function renderNode(node, key) {
  if (!node || typeof node !== 'object') return null

  const children = Array.isArray(node.content)
    ? node.content.map((child, idx) => renderNode(child, `${key}-${idx}`))
    : null

  switch (node.type) {
    case 'doc':
      return <Fragment key={key}>{children}</Fragment>
    case 'text':
      return (
        <Fragment key={key}>
          {renderMarks(node.text || '', node.marks, key)}
        </Fragment>
      )
    case 'hardBreak':
      return <br key={key} />
    case 'paragraph':
      return <p key={key}>{children}</p>
    case 'heading': {
      const level = Math.min(Math.max(Number(node.attrs?.level) || 2, 1), 3)
      if (level === 1) return <h1 key={key}>{children}</h1>
      if (level === 2) return <h2 key={key}>{children}</h2>
      return <h3 key={key}>{children}</h3>
    }
    case 'bulletList':
      return <ul key={key}>{children}</ul>
    case 'orderedList':
      return <ol key={key}>{children}</ol>
    case 'listItem':
      return <li key={key}>{children}</li>
    case 'blockquote':
      return <blockquote key={key}>{children}</blockquote>
    case 'horizontalRule':
      return <hr key={key} />
    case 'codeBlock': {
      const text = (node.content || [])
        .map((c) => (typeof c.text === 'string' ? c.text : ''))
        .join('')
      return (
        <pre key={key}>
          <code>{text}</code>
        </pre>
      )
    }
    case 'image': {
      const src = safeUrl(node.attrs?.src)
      if (!src) return null
      const alt = node.attrs?.alt || ''
      const title = node.attrs?.title || ''
      return (
        <figure key={key} className="my-6 text-center">
          <img src={src} alt={alt || title || 'Article image'} loading="lazy" />
          {(title || alt) && (
            <figcaption className="text-xs font-mono text-muted mt-2">
              {title || alt}
            </figcaption>
          )}
        </figure>
      )
    }
    default:
      return children ? <div key={key}>{children}</div> : null
  }
}

/**
 * Safely renders Tiptap JSONB documents purely as React elements.
 * Avoids dangerouslySetInnerHTML entirely to prevent XSS vulnerabilities.
 */
export function ArticleRenderer({ content }) {
  if (!content || typeof content !== 'object') {
    return <p className="text-muted italic">No content available.</p>
  }
  return <div className="prose-fe">{renderNode(content, 'doc')}</div>
}
