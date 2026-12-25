import { useEffect, useState } from 'react'
import { X, Sparkles, Loader2, BookOpen, ListChecks, Layers, Baby, FileText } from 'lucide-react'
import type { Resource, TeachMode } from '../types.ts'
import { requestTeach } from '../utils/api.ts'

interface TeachDrawerProps {
  resource: Resource | null
  onClose: () => void
}

const MODES: Array<{ id: TeachMode; label: string; icon: typeof Sparkles }> = [
  { id: 'explain', label: 'Explain', icon: BookOpen },
  { id: 'summary', label: 'Cheat Sheet', icon: FileText },
  { id: 'quiz_5', label: '5 Exam Qs', icon: ListChecks },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
  { id: 'eli5', label: 'ELI5', icon: Baby },
]

function renderSimpleMarkdown(md: string) {
  return md.split('\n\n').map((block, i) => {
    const trimmed = block.trim()
    if (!trimmed) return null
    if (trimmed.startsWith('### ')) {
      return (
        <h4 key={i} className="font-display text-sm font-bold" style={{ color: 'var(--accent)' }}>
          {trimmed.slice(4)}
        </h4>
      )
    }
    if (trimmed.startsWith('## ')) {
      return (
        <h3 key={i} className="font-display text-base font-bold" style={{ color: 'var(--accent)' }}>
          {trimmed.slice(3)}
        </h3>
      )
    }
    const formatInline = (text: string) =>
      text
        .split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|_[^_]+_)/g)
        .map((part, idx) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return (
              <strong key={idx} style={{ color: 'var(--text)' }}>
                {part.slice(2, -2)}
              </strong>
            )
          }
          if (part.startsWith('`') && part.endsWith('`')) {
            return (
              <code
                key={idx}
                className="font-mono-ui rounded px-1 py-0.5 text-[11px]"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                {part.slice(1, -1)}
              </code>
            )
          }
          if ((part.startsWith('*') && part.endsWith('*')) || (part.startsWith('_') && part.endsWith('_'))) {
            return (
              <em key={idx} className="opacity-90">
                {part.slice(1, -1)}
              </em>
            )
          }
          return part
        })

    if (trimmed.split('\n').every((l) => /^[-*]\s+/.test(l.trim()) || /^\d+\.\s+/.test(l.trim()))) {
      return (
        <ul key={i} className="space-y-2 pl-4 text-xs leading-relaxed list-disc" style={{ color: 'var(--text-secondary)' }}>
          {trimmed.split('\n').map((line, li) => (
            <li key={li}>{formatInline(line.trim().replace(/^([-*]|\d+\.)\s+/, ''))}</li>
          ))}
        </ul>
      )
    }

    return (
      <p key={i} className="whitespace-pre-line text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        {formatInline(trimmed)}
      </p>
    )
  })
}

export function TeachDrawer({ resource, onClose }: TeachDrawerProps) {
  const [mode, setMode] = useState<TeachMode>('explain')
  const [loading, setLoading] = useState(false)
  const [content, setContent] = useState('')
  const [provider, setProvider] = useState<'gemini' | 'offline-guide'>('offline-guide')

  useEffect(() => {
    if (!resource) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [resource, onClose])

  useEffect(() => {
    if (!resource) return
    let active = true
    setLoading(true)
    requestTeach({
      title: resource.title,
      subject: resource.subject_name || resource.subject_code,
      category: resource.category_label,
      description: resource.description,
      mode,
    })
      .then((res) => {
        if (!active) return
        setContent(res.content)
        setProvider(res.provider)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [resource, mode])

  if (!resource) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs" onClick={onClose}>
      <aside
        className="surface-elevated animate-in-soft flex h-full w-full max-w-md flex-col border-l shadow-2xl"
        style={{ borderColor: 'var(--border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b p-4" style={{ borderColor: 'var(--border)' }}>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
              <Sparkles className="h-3.5 w-3.5" />
              AI Teach Tutor
              <span
                className="font-mono-ui ml-1 rounded-full px-2 py-0.5 text-[9px] font-medium"
                style={{
                  backgroundColor: provider === 'gemini' ? 'rgba(52,211,153,0.16)' : 'var(--card)',
                  color: provider === 'gemini' ? '#34d399' : 'var(--text-muted)',
                }}
              >
                {provider === 'gemini' ? 'Gemini Live' : 'Study Guide'}
              </span>
            </div>
            <h3 className="mt-1 line-clamp-2 text-sm font-semibold">{resource.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-subtle rounded-lg p-1.5 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode pills */}
        <div className="flex flex-wrap gap-1.5 border-b px-4 py-3" style={{ borderColor: 'var(--border)' }}>
          {MODES.map((m) => {
            const Icon = m.icon
            const active = mode === m.id
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                  active ? 'btn-gold' : 'btn-subtle'
                }`}
              >
                <Icon className="h-3 w-3" />
                {m.label}
              </button>
            )
          })}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="flex h-48 flex-col items-center justify-center gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              <Loader2 className="h-6 w-6 animate-spin" style={{ color: 'var(--accent)' }} />
              Preparing study guide...
            </div>
          ) : (
            <div className="space-y-3">{renderSimpleMarkdown(content)}</div>
          )}
        </div>
      </aside>
    </div>
  )
}
