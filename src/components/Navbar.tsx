import { useState, useRef, useEffect } from 'react'
import {
  Search,
  Upload,
  Sun,
  Moon,
  Share2,
  ExternalLink,
  BookMarked,
  ChevronDown,
  Wrench,
} from 'lucide-react'
import type { SiteSettings, Subject } from '../types.ts'

interface NavbarProps {
  settings: SiteSettings
  subjects: Subject[]
  theme: 'dark' | 'light'
  onToggleTheme: () => void
  onOpenSearch: () => void
  onOpenUpload: () => void
  onOpenToolkit: () => void
  onShare: () => void
  onJumpSubject: (code: string) => void
}

export function Navbar({
  settings,
  subjects,
  theme,
  onToggleTheme,
  onOpenSearch,
  onOpenUpload,
  onOpenToolkit,
  onShare,
  onJumpSubject,
}: NavbarProps) {
  const [syllabusOpen, setSyllabusOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setSyllabusOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-md"
      style={{
        backgroundColor: theme === 'dark' ? 'rgba(8, 8, 11, 0.86)' : 'rgba(246, 244, 238, 0.9)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <a href="#top" className="flex min-w-0 items-center gap-2.5 group">
          <img
            src="/assets/logo.jpg"
            alt={settings.portal_name}
            className="h-9 w-9 shrink-0 rounded-xl border object-cover transition-transform group-hover:scale-105"
            style={{ borderColor: 'var(--accent-border)' }}
          />
          <div className="min-w-0 leading-tight">
            <div className="font-display truncate text-base font-bold tracking-tight">
              {settings.portal_name}
            </div>
            <div className="truncate text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {settings.college_name}
            </div>
          </div>
        </a>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="relative hidden md:block" ref={menuRef}>
            <button
              type="button"
              onClick={() => setSyllabusOpen((v) => !v)}
              className="btn-subtle flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
            >
              <BookMarked className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
              Syllabus
              <ChevronDown className="h-3 w-3 opacity-70" />
            </button>
            {syllabusOpen && (
              <div
                className="surface-elevated absolute right-0 mt-2 w-72 rounded-xl p-2 shadow-2xl"
                style={{ boxShadow: 'var(--shadow-lg)' }}
              >
                <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Jump to Subject
                </div>
                <div className="max-h-64 overflow-y-auto space-y-0.5">
                  {subjects.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => {
                        onJumpSubject(sub.code)
                        setSyllabusOpen(false)
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-[var(--card-hover)] cursor-pointer"
                    >
                      <span className="truncate font-medium">{sub.name}</span>
                      <span
                        className="font-mono-ui shrink-0 rounded px-1.5 py-0.5 text-[10px]"
                        style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                      >
                        {sub.code}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <a
            href={settings.student_portal_url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-gold-outline hidden sm:inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs"
          >
            GitHub
            <ExternalLink className="h-3 w-3" />
          </a>

          <button
            type="button"
            onClick={onOpenToolkit}
            title="Student Toolkit (Bookmarks, SGPA, Attendance, Timer)"
            className="btn-subtle flex h-9 w-9 items-center justify-center rounded-lg cursor-pointer"
          >
            <Wrench className="h-4 w-4" style={{ color: 'var(--accent)' }} />
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            title="Quick Search (Ctrl+K)"
            className="btn-subtle flex h-9 w-9 items-center justify-center rounded-lg cursor-pointer"
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={`Switch to ${theme === 'dark' ? 'Light Paper' : 'Obsidian Dark'} mode`}
            className="btn-subtle flex h-9 w-9 items-center justify-center rounded-lg cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenUpload}
            className="btn-gold inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:px-3.5 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload</span>
          </button>

          <button
            type="button"
            onClick={onShare}
            title="Share StudyHub"
            className="btn-subtle hidden sm:flex h-9 w-9 items-center justify-center rounded-lg cursor-pointer"
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  )
}
