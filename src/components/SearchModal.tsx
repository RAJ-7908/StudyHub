import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, X, Sparkles, Eye, ArrowRight } from 'lucide-react'
import type { Resource, Subject } from '../types.ts'
import { formatBytes, parseTags } from '../utils/storage.ts'

interface SearchModalProps {
  open: boolean
  resources: Resource[]
  subjects: Subject[]
  onClose: () => void
  onPreview: (resource: Resource) => void
  onTeach: (resource: Resource) => void
  onJumpSubject: (code: string) => void
}

export function SearchModal({
  open,
  resources,
  subjects,
  onClose,
  onPreview,
  onTeach,
  onJumpSubject,
}: SearchModalProps) {
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setTimeout(() => inputRef.current?.focus(), 40)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const q = query.trim().toLowerCase()

  const matchedSubjects = useMemo(() => {
    if (!q) return subjects.slice(0, 4)
    return subjects.filter(
      (s) =>
        s.code.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
    )
  }, [q, subjects])

  const matchedResources = useMemo(() => {
    if (!q) return resources.slice(0, 8)
    return resources
      .filter((r) => {
        const hay = [
          r.title,
          r.description,
          r.subject_code,
          r.subject_name,
          r.category_label,
          r.teacher_name,
          r.exam_year,
          r.exam_type,
          ...parseTags(r.tags_json),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return hay.includes(q)
      })
      .slice(0, 20)
  }, [q, resources])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-16 backdrop-blur-sm sm:pt-24"
      onClick={onClose}
    >
      <div
        className="surface-elevated animate-in-soft w-full max-w-2xl overflow-hidden rounded-2xl shadow-2xl"
        style={{ boxShadow: 'var(--shadow-lg)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b px-4 py-3.5" style={{ borderColor: 'var(--border)' }}>
          <Search className="h-4.5 w-4.5 shrink-0" style={{ color: 'var(--accent)' }} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, PYQs, subject codes (e.g. BSC-M102), teacher names, years..."
            className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-muted)]"
            style={{ color: 'var(--text)' }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded px-2 py-0.5 text-[11px] hover:bg-[var(--card-hover)] cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 hover:bg-[var(--card-hover)] cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-3 space-y-4">
          {matchedSubjects.length > 0 && (
            <div>
              <div className="font-mono-ui px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                Subjects
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {matchedSubjects.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      onJumpSubject(s.code)
                      onClose()
                    }}
                    className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors hover:bg-[var(--card-hover)] cursor-pointer"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <div className="min-w-0">
                      <div className="font-mono-ui text-[11px] font-semibold" style={{ color: 'var(--accent)' }}>
                        {s.code}
                      </div>
                      <div className="truncate text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {s.name}
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="font-mono-ui px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
              Resources ({matchedResources.length})
            </div>
            {matchedResources.length === 0 ? (
              <div className="py-10 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                No matching notes or PYQs found for “{query}”.
              </div>
            ) : (
              <div className="space-y-1.5">
                {matchedResources.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition-colors hover:bg-[var(--card-hover)]"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold sm:text-[13px]">{r.title}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {r.subject_code && <span style={{ color: 'var(--accent)' }}>{r.subject_code}</span>}
                        {r.category_label && <span>· {r.category_label}</span>}
                        {r.exam_year && <span>· {r.exam_year}</span>}
                        <span>· {r.file_type}</span>
                        <span>· {formatBytes(r.file_size_bytes)}</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onTeach(r)
                          onClose()
                        }}
                        className="btn-gold inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3" />
                        Teach
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onPreview(r)
                          onClose()
                        }}
                        className="btn-gold-outline inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] cursor-pointer"
                      >
                        <Eye className="h-3 w-3" />
                        View
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
