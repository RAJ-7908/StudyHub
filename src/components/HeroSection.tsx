import { Search, BookOpen, FileClock, Clock, Upload, HelpCircle, Sparkles } from 'lucide-react'
import type { SiteSettings } from '../types.ts'

interface HeroSectionProps {
  settings: SiteSettings
  totalResources: number
  totalSubjects: number
  mode: 'live' | 'mock'
  onOpenSearch: () => void
  onSelectQuickCategory: (slug: string) => void
  onJumpRecent: () => void
  onOpenUpload: () => void
}

export function HeroSection({
  settings,
  totalResources,
  totalSubjects,
  mode,
  onOpenSearch,
  onSelectQuickCategory,
  onJumpRecent,
  onOpenUpload,
}: HeroSectionProps) {
  return (
    <section id="top" className="hero-backdrop border-b" style={{ borderColor: 'var(--border)' }}>
      <div className="hero-dots relative z-10 mx-auto max-w-6xl px-4 pb-10 pt-10 sm:px-6 sm:pb-14 sm:pt-14">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="font-mono-ui inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-medium uppercase tracking-widest sm:text-[11px]"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent-border)',
              color: 'var(--accent)',
            }}
          >
            <Sparkles className="h-3 w-3" />
            {settings.department_badge}
          </span>
          {mode === 'mock' && (
            <span
              className="rounded-full border px-2.5 py-1 text-[10px] font-medium"
              style={{
                backgroundColor: 'var(--card)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-secondary)',
              }}
            >
              Preview Data · Connect D1 for Live Sync
            </span>
          )}
        </div>

        <h1 className="font-display mt-5 max-w-2xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.5rem]">
          Your academics,{' '}
          <span style={{ color: 'var(--accent)' }}>all in one place.</span>
        </h1>

        <p className="mt-4 max-w-xl text-sm leading-relaxed sm:text-base" style={{ color: 'var(--text-secondary)' }}>
          {settings.hero_subtitle}
        </p>

        <div className="mt-3 space-y-1 text-xs" style={{ color: 'var(--text-muted)' }}>
          <p>{settings.creator_line}</p>
          <p>{settings.disclaimer}</p>
        </div>

        {/* High-contrast white search pill matching reference */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="mt-7 flex w-full max-w-3xl items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3.5 text-left text-neutral-600 shadow-xl transition-transform hover:scale-[1.005] cursor-pointer sm:px-5"
        >
          <span className="flex items-center gap-3 min-w-0">
            <Search className="h-4.5 w-4.5 shrink-0 text-neutral-500" />
            <span className="truncate text-sm font-medium text-neutral-600">
              Search subjects, notes, PYQs, teachers, exam years...
            </span>
          </span>
          <kbd className="font-mono-ui hidden shrink-0 rounded-md border border-neutral-300 bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-600 sm:inline-block">
            Ctrl+K
          </kbd>
        </button>

        {/* Quick nav pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectQuickCategory('notes')}
            className="btn-subtle inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--card)' }}
          >
            <BookOpen className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
            Notes
          </button>
          <button
            type="button"
            onClick={() => onSelectQuickCategory('pyqs')}
            className="btn-subtle inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--card)' }}
          >
            <FileClock className="h-3.5 w-3.5 text-sky-400" />
            PYQs
          </button>
          <button
            type="button"
            onClick={() => onSelectQuickCategory('questions')}
            className="btn-subtle inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--card)' }}
          >
            <HelpCircle className="h-3.5 w-3.5 text-emerald-400" />
            Questions
          </button>
          <button
            type="button"
            onClick={onJumpRecent}
            className="btn-subtle inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--card)' }}
          >
            <Clock className="h-3.5 w-3.5 text-purple-400" />
            Recently Added
          </button>
          <button
            type="button"
            onClick={onOpenUpload}
            className="btn-gold-outline inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload
          </button>

          <span className="ml-auto hidden text-xs md:inline-block" style={{ color: 'var(--text-muted)' }}>
            <strong style={{ color: 'var(--text)' }}>{totalResources}</strong> resources ·{' '}
            <strong style={{ color: 'var(--text)' }}>{totalSubjects}</strong> subjects · $0 forever
          </span>
        </div>
      </div>
    </section>
  )
}
