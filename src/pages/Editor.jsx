import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import LinkExt from '@tiptap/extension-link'
import ImageExt from '@tiptap/extension-image'
import Placeholder from '@tiptap/extension-placeholder'
import {
  Bold,
  Code,
  Eye,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Save,
  Send,
  Underline as UnderlineIcon,
  X,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { getArticleById, listCategories, saveArticle } from '../services/articles'
import { uploadFile } from '../utils/upload'
import { EMPTY_DOC } from '../utils/content'
import { ArticleRenderer } from '../components/articles/ArticleRenderer'
import { LoadingState } from '../components/ui/States'
import { safeUrl } from '../utils/format'

function ToolbarButton({ active, onClick, label, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={`p-2 rounded-lg border text-xs transition-colors ${
        active
          ? 'border-ac/50 bg-ac/15 text-ac'
          : 'border-transparent text-muted hover:text-white hover:bg-elevated'
      }`}
    >
      {children}
    </button>
  )
}

export function Editor() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const { user, isAdmin } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()

  useDocumentMeta({ title: isEditing ? 'Edit Article' : 'Write Article' })

  const [loading, setLoading] = useState(isEditing)
  const [categories, setCategories] = useState([])
  const [title, setTitle] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [coverUrl, setCoverUrl] = useState('')
  const [status, setStatus] = useState('draft')
  const [publishedAt, setPublishedAt] = useState(null)
  const [preview, setPreview] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploadingCover, setUploadingCover] = useState(false)
  const [uploadingInline, setUploadingInline] = useState(false)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Underline,
      LinkExt.configure({
        openOnClick: false,
        validate: (href) => /^https?:\/\//i.test(href),
      }),
      ImageExt.configure({
        HTMLAttributes: { class: 'rounded-xl border border-line mx-auto' },
      }),
      Placeholder.configure({
        placeholder: 'Start writing your dispatch... Headings, quotes, code blocks, links, and images are supported.',
      }),
    ],
    content: EMPTY_DOC,
  })

  useEffect(() => {
    listCategories()
      .then(setCategories)
      .catch((err) => notify(err.message || 'Could not load categories.', 'error'))
  }, [notify])

  useEffect(() => {
    if (!isEditing || !editor) return
    let active = true
    setLoading(true)

    getArticleById(id)
      .then((article) => {
        if (!active) return
        if (!article) {
          notify('Article not found.', 'error')
          navigate('/dashboard')
          return
        }
        if (article.author_id !== user?.id && !isAdmin) {
          notify('You do not have permission to edit this article.', 'error')
          navigate('/dashboard')
          return
        }
        setTitle(article.title || '')
        setSubtitle(article.subtitle || '')
        setExcerpt(article.excerpt || '')
        setCategoryId(article.category_id || '')
        setTagsInput((article.tags || []).map((t) => t.name).join(', '))
        setCoverUrl(article.cover_image_url || '')
        setStatus(article.status || 'draft')
        setPublishedAt(article.published_at || null)
        editor.commands.setContent(article.content || EMPTY_DOC)
      })
      .catch((err) => {
        notify(err.message || 'Could not load article.', 'error')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, isEditing, editor, user?.id, isAdmin, navigate, notify])

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingCover(true)
    try {
      const { url } = await uploadFile({
        bucket: 'article-media',
        userId: user.id,
        file,
        kind: 'image',
      })
      setCoverUrl(url)
      notify('Cover image uploaded.', 'success')
    } catch (err) {
      notify(err.message || 'Cover upload failed.', 'error')
    } finally {
      setUploadingCover(false)
      e.target.value = ''
    }
  }

  const handleInlineImageUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !editor) return
    setUploadingInline(true)
    try {
      const { url } = await uploadFile({
        bucket: 'article-media',
        userId: user.id,
        file,
        kind: 'image',
      })
      const caption = window.prompt('Optional image caption:', '') || ''
      editor.chain().focus().setImage({ src: url, alt: caption, title: caption }).run()
      notify('Image inserted.', 'success')
    } catch (err) {
      notify(err.message || 'Image upload failed.', 'error')
    } finally {
      setUploadingInline(false)
      e.target.value = ''
    }
  }

  const handleAddLink = () => {
    if (!editor) return
    const prev = editor.getAttributes('link').href || ''
    const url = window.prompt('Enter full URL (https://...):', prev)
    if (url === null) return
    if (url === '') {
      editor.chain().focus().unsetLink().run()
      return
    }
    const valid = safeUrl(url)
    if (!valid || !/^https?:\/\//i.test(valid)) {
      notify('Please enter a valid http:// or https:// URL.', 'warn')
      return
    }
    editor.chain().focus().setLink({ href: valid }).run()
  }

  const persist = async (targetStatus) => {
    if (!editor) return
    if (title.trim().length < 3) {
      notify('Please enter a title (at least 3 characters).', 'warn')
      return
    }

    setSaving(true)
    try {
      const tags = tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)

      const saved = await saveArticle({
        id: isEditing ? id : null,
        authorId: user.id,
        title,
        subtitle,
        excerpt,
        content: editor.getJSON(),
        coverImageUrl: coverUrl || null,
        categoryId: categoryId || null,
        status: targetStatus,
        tags,
        existingPublishedAt: publishedAt,
      })

      setStatus(saved.status)
      setPublishedAt(saved.published_at)

      if (targetStatus === 'published') {
        notify('Dispatch published to the archive!', 'success')
        navigate(`/article/${saved.slug}`)
      } else {
        notify('Draft saved.', 'success')
        if (!isEditing) navigate(`/editor/${saved.id}`, { replace: true })
      }
    } catch (err) {
      notify(err.message || 'Could not save article.', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <LoadingState message="OPENING WRITER DESK..." />

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      {/* Top action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
        <div className="flex items-center gap-3">
          <Link to="/dashboard" className="text-xs font-mono text-muted hover:text-ac">
            ← Dashboard
          </Link>
          <span
            className={`fe-badge ${
              status === 'published' ? 'fe-badge-cyan' : 'fe-badge-yellow'
            }`}
          >
            {status}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreview((p) => !p)}
            className="fe-btn-ghost py-1.5 px-3 text-xs"
          >
            <Eye className="w-3.5 h-3.5" />
            {preview ? 'Back to Edit' : 'Preview'}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => persist('draft')}
            className="fe-btn-ghost py-1.5 px-3 text-xs"
          >
            <Save className="w-3.5 h-3.5" />
            {status === 'published' ? 'Unpublish / Draft' : 'Save Draft'}
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => persist('published')}
            className="fe-btn py-1.5 px-4 text-xs"
          >
            <Send className="w-3.5 h-3.5" />
            {saving
              ? 'Saving...'
              : status === 'published'
                ? 'Update Published'
                : 'Publish'}
          </button>
        </div>
      </div>

      {preview ? (
        <div className="fe-card p-6 sm:p-10 max-w-3xl mx-auto space-y-6">
          <span className="fe-badge fe-badge-yellow">LIVE PREVIEW</span>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-tight">
            {title || 'Untitled Dispatch'}
          </h1>
          {subtitle && <p className="text-lg text-muted">{subtitle}</p>}
          {coverUrl && (
            <img
              src={coverUrl}
              alt={title || 'Cover preview'}
              className="w-full max-h-[420px] object-cover rounded-xl border border-line"
            />
          )}
          <ArticleRenderer content={editor?.getJSON() || EMPTY_DOC} />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Writing Surface */}
          <div className="lg:col-span-8 space-y-4">
            <div className="fe-card p-5 space-y-4">
              <input
                type="text"
                placeholder="Article headline..."
                maxLength={180}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-transparent text-2xl sm:text-4xl font-display font-bold text-white placeholder:text-muted/50 outline-none"
              />
              <input
                type="text"
                placeholder="Optional subtitle..."
                maxLength={280}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full bg-transparent text-base sm:text-lg text-muted placeholder:text-muted/50 outline-none border-t border-line/70 pt-3"
              />
            </div>

            {/* Formatting Toolbar */}
            <div className="fe-card p-2 flex flex-wrap items-center gap-1 sticky top-[68px] z-20 bg-surface/95 backdrop-blur">
              <ToolbarButton
                label="Bold"
                active={editor?.isActive('bold')}
                onClick={() => editor?.chain().focus().toggleBold().run()}
              >
                <Bold className="w-4 h-4" />
              </ToolbarButton>
              <ToolbarButton
                label="Italic"
                active={editor?.isActive('italic')}
                onClick={() => editor?.chain().focus().toggleItalic().run()}
              >
                <Italic className="w-4 h-4" />
              </ToolbarButton>
              <ToolbarButton
                label="Underline"
                active={editor?.isActive('underline')}
                onClick={() => editor?.chain().focus().toggleUnderline().run()}
              >
                <UnderlineIcon className="w-4 h-4" />
              </ToolbarButton>
              <span className="w-px h-5 bg-line mx-1" />
              <ToolbarButton
                label="Heading 2"
                active={editor?.isActive('heading', { level: 2 })}
                onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
              >
                <Heading2 className="w-4 h-4" />
              </ToolbarButton>
              <ToolbarButton
                label="Heading 3"
                active={editor?.isActive('heading', { level: 3 })}
                onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
              >
                <Heading3 className="w-4 h-4" />
              </ToolbarButton>
              <span className="w-px h-5 bg-line mx-1" />
              <ToolbarButton
                label="Bullet list"
                active={editor?.isActive('bulletList')}
                onClick={() => editor?.chain().focus().toggleBulletList().run()}
              >
                <List className="w-4 h-4" />
              </ToolbarButton>
              <ToolbarButton
                label="Ordered list"
                active={editor?.isActive('orderedList')}
                onClick={() => editor?.chain().focus().toggleOrderedList().run()}
              >
                <ListOrdered className="w-4 h-4" />
              </ToolbarButton>
              <ToolbarButton
                label="Blockquote"
                active={editor?.isActive('blockquote')}
                onClick={() => editor?.chain().focus().toggleBlockquote().run()}
              >
                <Quote className="w-4 h-4" />
              </ToolbarButton>
              <ToolbarButton
                label="Code block"
                active={editor?.isActive('codeBlock')}
                onClick={() => editor?.chain().focus().toggleCodeBlock().run()}
              >
                <Code className="w-4 h-4" />
              </ToolbarButton>
              <ToolbarButton
                label="Divider"
                active={false}
                onClick={() => editor?.chain().focus().setHorizontalRule().run()}
              >
                <Minus className="w-4 h-4" />
              </ToolbarButton>
              <ToolbarButton
                label="Add link"
                active={editor?.isActive('link')}
                onClick={handleAddLink}
              >
                <Link2 className="w-4 h-4" />
              </ToolbarButton>
              <label
                title="Insert image"
                className={`p-2 rounded-lg text-muted hover:text-white hover:bg-elevated cursor-pointer ${
                  uploadingInline ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <ImagePlus className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleInlineImageUpload}
                  className="sr-only"
                />
              </label>
            </div>

            {/* Editor Canvas */}
            <div className="fe-card p-6 prose-fe max-w-none">
              <EditorContent editor={editor} />
            </div>
          </div>

          {/* Metadata Sidebar */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="fe-card p-5 space-y-4">
              <h2 className="font-mono text-xs uppercase tracking-[0.14em] text-ac">
                // Metadata
              </h2>

              <div>
                <span className="fe-label">Cover Image</span>
                {coverUrl ? (
                  <div className="relative rounded-xl overflow-hidden border border-line">
                    <img
                      src={coverUrl}
                      alt="Cover"
                      className="w-full h-36 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setCoverUrl('')}
                      aria-label="Remove cover image"
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-black/80 text-white hover:text-danger"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <label className="fe-btn-ghost w-full cursor-pointer">
                    <ImagePlus className="w-4 h-4" />
                    {uploadingCover ? 'Uploading...' : 'Upload cover'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleCoverUpload}
                      disabled={uploadingCover}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              <div>
                <label htmlFor="ed-category" className="fe-label">
                  Category
                </label>
                <select
                  id="ed-category"
                  className="fe-input"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="">Uncategorized</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="ed-tags" className="fe-label">
                  Tags (comma separated)
                </label>
                <input
                  id="ed-tags"
                  type="text"
                  className="fe-input"
                  placeholder="technology, essays, ai"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="ed-excerpt" className="fe-label">
                  Excerpt (optional)
                </label>
                <textarea
                  id="ed-excerpt"
                  rows={3}
                  maxLength={500}
                  className="fe-input"
                  placeholder="Auto-generated from body if left blank..."
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                />
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
