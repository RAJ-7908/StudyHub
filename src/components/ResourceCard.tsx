import { Sparkles, Eye, Download, Star, Pin, ThumbsUp, CheckCircle2 } from 'lucide-react'
import type { FileType, Resource } from '../types.ts'
import { formatBytes } from '../utils/storage.ts'

interface ResourceCardProps {
  resource: Resource
  isBookmarked: boolean
  isRevised: boolean
  onTeach: (resource: Resource) => void
  onPreview: (resource: Resource) => void
  onDownload: (resource: Resource) => void
  onToggleBookmark: (id: number) => void
  onToggleRevised: (id: number) => void
  onUpvote: (id: number) => void
  compact?: boolean
}

const BADGE_COLOR: Record<FileType, string> = {
  PDF: 'var(--badge-pdf)',
  IMG: 'var(--badge-img)',
  DOC: 'var(--badge-doc)',
  PPT: 'var(--badge-ppt)',
  MD: 'var(--badge-md)',
  LINK: 'var(--badge-link)',
}

export function ResourceCard({
  resource,
  isBookmarked,
  isRevised,
  onTeach,
  onPreview,
  onDownload,
  onToggleBookmark,
  onToggleRevised,
  onUpvote,
  compact = false,
}: ResourceCardProps) {
  const badgeColor = BADGE_COLOR[resource.file_type] ?? 'var(--accent)'

  return (
    <article
      className={`group rounded-xl border transition-all ${compact ? 'p-3' : 'p-3.5'}`}
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: resource.is_pinned ? 'var(--accent-border)' : 'var(--border)',
      }}
    >
      <div className="flex items-start gap-3">
        {/* File Type Tile */}
        <div
          className="font-mono-ui flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold tracking-wider text-white shadow-sm"
          style={{ backgroundColor: badgeColor }}
        >
          {resource.file_type}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h4 className="line-clamp-2 text-[13px] font-semibold leading-snug" style={{ color: 'var(--text)' }}>
              {resource.is_pinned === 1 && (
                <Pin
                  className="mr-1 inline-block h-3 w-3 -translate-y-0.5"
                  style={{ color: 'var(--accent)' }}
                />
              )}
              {resource.title}
            </h4>

            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={() => onToggleRevised(resource.id)}
                title={isRevised ? 'Mark as not revised' : 'Mark as revised'}
                className="rounded-md p-1 transition-colors hover:bg-[var(--card-hover)] cursor-pointer"
                style={{ color: isRevised ? '#34d399' : 'var(--text-muted)' }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onToggleBookmark(resource.id)}
                title={isBookmarked ? 'Remove bookmark' : 'Bookmark for exam revision'}
                className="rounded-md p-1 transition-colors hover:bg-[var(--card-hover)] cursor-pointer"
                style={{ color: isBookmarked ? 'var(--accent)' : 'var(--text-muted)' }}
              >
                <Star className="h-3.5 w-3.5" fill={isBookmarked ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>

          <div
            className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px]"
            style={{ color: 'var(--text-muted)' }}
          >
            {resource.subject_code && (
              <span className="font-mono-ui font-medium" style={{ color: 'var(--accent)' }}>
                {resource.subject_code}
              </span>
            )}
            {resource.category_label && (
              <>
                <span>·</span>
                <span>{resource.category_label}</span>
              </>
            )}
            {resource.exam_type && (
              <>
                <span>·</span>
                <span>{resource.exam_type}</span>
              </>
            )}
            {resource.exam_year && (
              <>
                <span>·</span>
                <span>{resource.exam_year}</span>
              </>
            )}
            <span>·</span>
            <span>{formatBytes(resource.file_size_bytes)}</span>
            {resource.storage_provider === 'gdrive' && (
              <span className="rounded px-1 py-0.2 text-[9px] font-medium bg-sky-500/15 text-sky-400">
                GDrive
              </span>
            )}
            {resource.storage_provider === 'inline' && (
              <span className="rounded px-1 py-0.2 text-[9px] font-medium bg-emerald-500/15 text-emerald-400">
                Direct
              </span>
            )}
          </div>

          {/* Action Row matching reference: Teach | Preview | Download */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onTeach(resource)}
              className="btn-gold inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] cursor-pointer"
            >
              <Sparkles className="h-3 w-3" />
              Teach
            </button>
            <button
              type="button"
              onClick={() => onPreview(resource)}
              className="btn-gold-outline inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] cursor-pointer"
            >
              <Eye className="h-3 w-3" />
              Preview
            </button>
            <button
              type="button"
              onClick={() => onDownload(resource)}
              className="btn-subtle inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium cursor-pointer"
            >
              <Download className="h-3 w-3" />
              Download
            </button>

            <button
              type="button"
              onClick={() => onUpvote(resource.id)}
              title="Upvote helpful resource"
              className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] transition-colors hover:bg-[var(--card-hover)] cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              <ThumbsUp className="h-3 w-3" />
              <span>{resource.upvotes}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}
