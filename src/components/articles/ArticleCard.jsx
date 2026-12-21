import { Link } from 'react-router-dom'
import { ArrowUpRight, Clock, Eye, Sparkles } from 'lucide-react'
import { Avatar } from '../ui/Avatar'
import { formatDate, makeFileRef, safeUrl } from '../../utils/format'

export function ArticleCard({ article, featured = false }) {
  if (!article) return null
  const cover = safeUrl(article.cover_image_url)
  const fileRef = makeFileRef(article.id)

  if (featured) {
    return (
      <Link
        to={`/article/${article.slug}`}
        className="group fe-card fe-card-hover overflow-hidden grid grid-cols-1 lg:grid-cols-12"
      >
        <div className="lg:col-span-7 relative min-h-[260px] lg:min-h-[380px] bg-elevated overflow-hidden">
          {cover ? (
            <img
              src={cover}
              alt={article.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full grid place-items-center bg-gradient-to-br from-[#071a20] via-surface to-[#050505] p-8">
              <div className="text-center">
                <span className="font-mono text-xs tracking-[0.2em] text-ac/70 uppercase">
                  {fileRef}
                </span>
                <p className="font-display text-3xl font-bold text-white/90 mt-2 max-w-sm">
                  {article.category?.name || 'FEATURED DISPATCH'}
                </p>
              </div>
            </div>
          )}
          <div className="absolute top-4 left-4 flex flex-wrap gap-2">
            <span className="fe-badge fe-badge-yellow backdrop-blur-md">
              <Sparkles className="w-3 h-3" /> FEATURED FILE
            </span>
            {article.category && (
              <span className="fe-badge backdrop-blur-md">{article.category.name}</span>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 p-6 md:p-8 flex flex-col justify-between bg-surface">
          <div>
            <div className="flex items-center justify-between text-[11px] font-mono text-muted mb-3">
              <span>REF: {fileRef}</span>
              <span>{formatDate(article.published_at)}</span>
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-white group-hover:text-ac transition-colors leading-tight">
              {article.title}
            </h2>
            {(article.subtitle || article.excerpt) && (
              <p className="text-muted mt-3 leading-relaxed line-clamp-4 text-sm md:text-base">
                {article.subtitle || article.excerpt}
              </p>
            )}
          </div>

          <div className="pt-6 mt-6 border-t border-line flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar user={article.author} size={32} />
              <div className="min-w-0">
                <p className="text-sm font-medium text-white truncate">
                  {article.author?.display_name || article.author?.username || 'Anonymous'}
                </p>
                <p className="text-xs font-mono text-muted flex items-center gap-2">
                  <span>{article.reading_time || 1} min read</span>
                </p>
              </div>
            </div>
            <span className="text-ac inline-flex items-center gap-1 text-xs font-mono uppercase tracking-[0.08em] shrink-0">
              Open <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
        </div>
      </Link>
    )
  }

  return (
    <Link
      to={`/article/${article.slug}`}
      className="group fe-card fe-card-hover overflow-hidden flex flex-col h-full"
    >
      <div className="relative h-48 bg-elevated overflow-hidden shrink-0">
        {cover ? (
          <img
            src={cover}
            alt={article.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full grid place-items-center bg-gradient-to-br from-[#06181e] via-[#101010] to-[#050505] p-5">
            <div className="text-center">
              <span className="font-mono text-[10px] tracking-[0.2em] text-ac/70 uppercase">
                {fileRef}
              </span>
              <p className="font-display text-lg font-bold text-white/75 mt-1">
                {article.category?.name || 'DISPATCH'}
              </p>
            </div>
          </div>
        )}
        <div className="absolute top-3 left-3 flex gap-1.5">
          {article.category && (
            <span className="fe-badge fe-badge-cyan backdrop-blur-md">
              {article.category.name}
            </span>
          )}
          {article.is_editors_pick && (
            <span className="fe-badge fe-badge-yellow backdrop-blur-md">PICK</span>
          )}
        </div>
      </div>

      <div className="p-5 flex flex-col flex-1">
        <div className="flex items-center justify-between text-[11px] font-mono text-muted mb-2">
          <span>{fileRef}</span>
          <span>{formatDate(article.published_at)}</span>
        </div>

        <h3 className="font-display text-lg font-bold text-white group-hover:text-ac transition-colors leading-snug line-clamp-2">
          {article.title}
        </h3>

        {(article.excerpt || article.subtitle) && (
          <p className="text-sm text-muted mt-2 leading-relaxed line-clamp-2 flex-1">
            {article.excerpt || article.subtitle}
          </p>
        )}

        <div className="pt-4 mt-4 border-t border-line/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Avatar user={article.author} size={24} />
            <span className="text-xs text-ink/90 truncate">
              {article.author?.display_name || article.author?.username || 'Anonymous'}
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-mono text-muted shrink-0">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" /> {article.reading_time || 1}m
            </span>
            {typeof article.view_count === 'number' && article.view_count > 0 && (
              <span className="inline-flex items-center gap-1">
                <Eye className="w-3 h-3" /> {article.view_count}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}
