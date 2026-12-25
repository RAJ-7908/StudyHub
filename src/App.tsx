import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  RefreshCw,
  Upload,
  ShieldCheck,
  Clock,
  Inbox,
  CheckCircle2,
  X,
} from 'lucide-react'
import type { BootstrapPayload, Resource, SubmissionInput } from './types.ts'
import { MOCK_BOOTSTRAP } from './data/mockData.ts'
import {
  fetchBootstrap,
  submitResource,
  trackDownload,
  upvoteResource,
} from './utils/api.ts'
import {
  buildWhatsAppShareUrl,
  formatRelativeTime,
  getResourceDownloadUrl,
  resolveDriveUrls,
} from './utils/storage.ts'
import { Navbar } from './components/Navbar.tsx'
import { HeroSection } from './components/HeroSection.tsx'
import { ResourceCard } from './components/ResourceCard.tsx'
import { SemesterSection } from './components/SemesterSection.tsx'
import { HallOfFame, Footer } from './components/HallOfFame.tsx'
import { SearchModal } from './components/SearchModal.tsx'
import { PreviewModal } from './components/PreviewModal.tsx'
import { UploadModal } from './components/UploadModal.tsx'
import { TeachDrawer } from './components/TeachDrawer.tsx'
import { MaintainerDrawer } from './components/MaintainerDrawer.tsx'
import { StudentToolkitDrawer } from './components/StudentToolkitDrawer.tsx'
import { InstallPwaBanner } from './components/InstallPwaBanner.tsx'

function loadIdSet(key: string): Set<number> {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '[]')
    return new Set(Array.isArray(raw) ? raw.filter((n): n is number => typeof n === 'number') : [])
  } catch {
    return new Set()
  }
}

export function App() {
  const [data, setData] = useState<BootstrapPayload>(MOCK_BOOTSTRAP)
  const [loading, setLoading] = useState(true)
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    localStorage.getItem('studyhub_theme') === 'light' ? 'light' : 'dark'
  )

  const [activeCategorySlug, setActiveCategorySlug] = useState<string>('all')
  const [activeSubjectCode, setActiveSubjectCode] = useState<string>('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [maintainerOpen, setMaintainerOpen] = useState(false)
  const [toolkitOpen, setToolkitOpen] = useState(false)
  const [previewResource, setPreviewResource] = useState<Resource | null>(null)
  const [teachResource, setTeachResource] = useState<Resource | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const [bookmarks, setBookmarks] = useState<Set<number>>(() => loadIdSet('studyhub_bookmarks'))
  const [revised, setRevised] = useState<Set<number>>(() => loadIdSet('studyhub_revised'))

  const notify = useCallback((msg: string) => {
    setToast(msg)
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 3200)
    return () => window.clearTimeout(t)
  }, [toast])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('studyhub_theme', theme)
  }, [theme])

  const refresh = useCallback(async () => {
    setLoading(true)
    const next = await fetchBootstrap()
    setData(next)
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  // Global Ctrl+K / Cmd+K search shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Handle deep links (?res=123&sub=BSC-M102)
  useEffect(() => {
    if (data.resources.length === 0) return
    const params = new URLSearchParams(window.location.search)
    const resId = Number(params.get('res'))
    if (resId) {
      const found = data.resources.find((r) => r.id === resId)
      if (found) setPreviewResource(found)
    }
    const subCode = params.get('sub')
    if (subCode) setActiveSubjectCode(subCode)
  }, [data.resources])

  const toggleBookmark = (id: number) => {
    setBookmarks((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
        notify('Removed from Saved Notes')
      } else {
        next.add(id)
        notify('Saved to Student Toolkit!')
      }
      localStorage.setItem('studyhub_bookmarks', JSON.stringify([...next]))
      return next
    })
  }

  const toggleRevised = (id: number) => {
    setRevised((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      localStorage.setItem('studyhub_revised', JSON.stringify([...next]))
      return next
    })
  }

  const handleDownload = (resource: Resource) => {
    const url = getResourceDownloadUrl(resource)
    trackDownload(resource.id)
    setData((prev) => ({
      ...prev,
      resources: prev.resources.map((r) =>
        r.id === resource.id ? { ...r, downloads: r.downloads + 1 } : r
      ),
    }))
    if (!url) {
      notify('Sample placeholder entry — attach a real Google Drive link to download!')
      return
    }
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const handleUpvote = async (id: number) => {
    setData((prev) => ({
      ...prev,
      resources: prev.resources.map((r) => (r.id === id ? { ...r, upvotes: r.upvotes + 1 } : r)),
    }))
    const updated = await upvoteResource(id)
    if (updated !== null) {
      setData((prev) => ({
        ...prev,
        resources: prev.resources.map((r) => (r.id === id ? { ...r, upvotes: updated } : r)),
      }))
    }
  }

  const handleShare = async () => {
    const shareUrl = window.location.href
    if (navigator.share) {
      await navigator
        .share({ title: data.settings.portal_name, text: data.settings.hero_subtitle, url: shareUrl })
        .catch(() => undefined)
      return
    }
    await navigator.clipboard.writeText(shareUrl).catch(() => undefined)
    notify('Portal link copied! Ready to share on WhatsApp.')
    window.open(buildWhatsAppShareUrl(`${data.settings.portal_name} — ${data.settings.hero_subtitle}`, shareUrl), '_blank', 'noopener,noreferrer')
  }

  const handleJumpSubject = (code: string) => {
    setActiveSubjectCode('')
    setActiveCategorySlug('all')
    setTimeout(() => {
      document.getElementById(`subject-${code}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 60)
  }

  const handleSubmitUpload = async (input: SubmissionInput) => {
    if (data.mode === 'mock') {
      const drive = resolveDriveUrls(input.raw_url || '')
      const sub = data.subjects.find((s) => s.id === input.subject_id)
      const cat = data.categories.find((c) => c.id === input.category_id)
      const sem = data.semesters.find((s) => s.id === input.semester_id)
      const isOrganised = Boolean(input.subject_id && input.category_id && input.semester_id)
      const newRes: Resource = {
        id: Date.now(),
        title: input.title,
        description: input.description || '',
        subject_id: input.subject_id,
        category_id: input.category_id,
        semester_id: input.semester_id,
        exam_type: input.exam_type || '',
        exam_year: input.exam_year || '',
        teacher_name: input.teacher_name || '',
        tags_json: JSON.stringify(input.tags || []),
        file_type: input.file_type,
        mime_type: input.mime_type || 'application/pdf',
        file_size_bytes: input.file_size_bytes || 0,
        page_count: input.page_count || 0,
        storage_provider: input.storage_provider,
        storage_key: drive.fileId || '',
        preview_url:
          input.storage_provider === 'inline' && input.inline_data_base64
            ? `data:${input.mime_type};base64,${input.inline_data_base64}`
            : drive.previewUrl,
        download_url: drive.downloadUrl,
        inline_data_id: null,
        status: isOrganised ? 'published' : 'pending',
        is_pinned: 0,
        is_organised: isOrganised ? 1 : 0,
        uploader_name: input.uploader_name || 'Student Contributor',
        downloads: 0,
        upvotes: 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        subject_code: sub?.code,
        category_slug: cat?.slug,
        category_label: cat?.label,
        semester_title: sem?.title,
      }
      setData((prev) => ({
        ...prev,
        resources: isOrganised ? [newRes, ...prev.resources] : prev.resources,
        pending_resources: !isOrganised ? [newRes, ...prev.pending_resources] : prev.pending_resources,
      }))
      notify(
        isOrganised
          ? 'Added live in preview mode! Connect D1 to persist permanently.'
          : 'Dropped into Unorganised Uploads! Open "I\'m maintainer" to sort & publish.'
      )
      return
    }

    const res = await submitResource(input)
    notify(res.message)
    await refresh()
  }

  const handleLocalMaintainerAction = (action: {
    type: 'approve' | 'delete' | 'pin' | 'add_category' | 'add_subject' | 'add_semester'
    id?: number
    payload?: Record<string, unknown>
  }) => {
    setData((prev) => {
      if (action.type === 'approve' && action.id && action.payload) {
        const item = prev.pending_resources.find((r) => r.id === action.id)
        if (!item) return prev
        const semId = Number(action.payload.semester_id)
        const subId = Number(action.payload.subject_id)
        const catId = Number(action.payload.category_id)
        const sub = prev.subjects.find((s) => s.id === subId)
        const cat = prev.categories.find((c) => c.id === catId)
        const sem = prev.semesters.find((s) => s.id === semId)
        const approved: Resource = {
          ...item,
          semester_id: semId,
          subject_id: subId,
          category_id: catId,
          status: 'published',
          is_organised: 1,
          subject_code: sub?.code,
          category_slug: cat?.slug,
          category_label: cat?.label,
          semester_title: sem?.title,
        }
        return {
          ...prev,
          pending_resources: prev.pending_resources.filter((r) => r.id !== action.id),
          resources: [approved, ...prev.resources],
        }
      }
      if (action.type === 'delete' && action.id) {
        return {
          ...prev,
          resources: prev.resources.filter((r) => r.id !== action.id),
          pending_resources: prev.pending_resources.filter((r) => r.id !== action.id),
        }
      }
      if (action.type === 'pin' && action.id && action.payload) {
        const nextPin = Number(action.payload.is_pinned)
        return {
          ...prev,
          resources: prev.resources.map((r) =>
            r.id === action.id ? { ...r, is_pinned: nextPin } : r
          ),
        }
      }
      if (action.type === 'add_category' && action.payload) {
        const id = Date.now()
        return {
          ...prev,
          categories: [
            ...prev.categories,
            {
              id,
              slug: String(action.payload.slug),
              label: String(action.payload.label),
              short_label: String(action.payload.label),
              icon: 'folder',
              accent_color: String(action.payload.accent_color || '#f5c542'),
              sort_order: prev.categories.length + 1,
            },
          ],
        }
      }
      if (action.type === 'add_semester' && action.payload) {
        const id = Date.now()
        return {
          ...prev,
          semesters: [
            ...prev.semesters,
            {
              id,
              department_id: 1,
              number: Number(action.payload.number),
              title: String(action.payload.title),
              sort_order: Number(action.payload.number),
              is_active: 1,
            },
          ],
        }
      }
      if (action.type === 'add_subject' && action.payload) {
        const id = Date.now()
        return {
          ...prev,
          subjects: [
            ...prev.subjects,
            {
              id,
              semester_id: Number(action.payload.semester_id),
              department_id: 1,
              code: String(action.payload.code),
              name: String(action.payload.name),
              credits: 3,
              syllabus_url: '',
              description: '',
              sort_order: prev.subjects.length + 1,
            },
          ],
        }
      }
      return prev
    })
  }

  const filteredResources = useMemo(() => {
    return data.resources.filter((r) => {
      if (activeCategorySlug !== 'all' && r.category_slug !== activeCategorySlug) return false
      if (activeSubjectCode && r.subject_code !== activeSubjectCode) return false
      return true
    })
  }, [data.resources, activeCategorySlug, activeSubjectCode])

  const latestFive = useMemo(
    () => [...data.resources].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5),
    [data.resources]
  )

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}>
      <Navbar
        settings={data.settings}
        subjects={data.subjects}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenUpload={() => setUploadOpen(true)}
        onOpenToolkit={() => setToolkitOpen(true)}
        onShare={handleShare}
        onJumpSubject={handleJumpSubject}
      />

      <HeroSection
        settings={data.settings}
        totalResources={data.resources.length}
        totalSubjects={data.subjects.length}
        mode={data.mode}
        onOpenSearch={() => setSearchOpen(true)}
        onSelectQuickCategory={(slug) => {
          setActiveCategorySlug(slug)
          document.getElementById('filter-bar')?.scrollIntoView({ behavior: 'smooth' })
        }}
        onJumpRecent={() => {
          document.getElementById('recently-uploaded')?.scrollIntoView({ behavior: 'smooth' })
        }}
        onOpenUpload={() => setUploadOpen(true)}
      />

      <main className="mx-auto max-w-6xl space-y-10 px-4 pt-6 sm:px-6">
        {/* Filter Bar matching reference */}
        <section id="filter-bar" className="scroll-mt-20 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Dynamic Category Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActiveCategorySlug('all')}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  activeCategorySlug === 'all' ? 'btn-gold' : 'btn-subtle'
                }`}
              >
                All
              </button>
              {data.categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategorySlug(cat.slug)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    activeCategorySlug === cat.slug ? 'btn-gold' : 'btn-subtle'
                  }`}
                >
                  {cat.short_label || cat.label}
                </button>
              ))}
            </div>

            {/* Subject code pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {activeSubjectCode && (
                <button
                  type="button"
                  onClick={() => setActiveSubjectCode('')}
                  className="btn-gold-outline inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] cursor-pointer"
                >
                  {activeSubjectCode}
                  <X className="h-3 w-3" />
                </button>
              )}
              {data.subjects.slice(0, 6).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() =>
                    setActiveSubjectCode((cur) => (cur === s.code ? '' : s.code))
                  }
                  className={`font-mono-ui rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                    activeSubjectCode === s.code
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
                  }`}
                >
                  {s.code}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
            <span>Updated: {formatRelativeTime(data.updated_at)}</span>
            <button
              type="button"
              onClick={refresh}
              className="btn-subtle inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] cursor-pointer"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </section>

        {/* Recently Uploaded + Unorganised Uploads Queue */}
        <section id="recently-uploaded" className="scroll-mt-20 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="h-4.5 w-4.5" style={{ color: 'var(--accent)' }} />
              <h2 className="font-display text-xl font-bold tracking-tight">Recently Uploaded</h2>
            </div>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="btn-subtle inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
              Upload File
            </button>
          </div>

          {/* Unorganised Uploads */}
          <div className="space-y-2">
            <div className="font-mono-ui flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
              <Inbox className="h-3.5 w-3.5" />
              Unorganised Uploads ({data.pending_resources.length})
            </div>
            {data.pending_resources.length === 0 ? (
              <div
                className="surface-card rounded-xl border-dashed px-4 py-5 text-center text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                No unorganised uploads yet. Have notes or PYQs to share? Click{' '}
                <button
                  type="button"
                  onClick={() => setUploadOpen(true)}
                  className="underline hover:opacity-80 cursor-pointer"
                  style={{ color: 'var(--accent)' }}
                >
                  Upload File
                </button>{' '}
                to add them here!
              </div>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {data.pending_resources.map((item) => (
                  <div
                    key={item.id}
                    className="surface-card flex items-center justify-between gap-3 rounded-xl px-4 py-3"
                    style={{ borderColor: 'var(--accent-border)' }}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold">{item.title}</div>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        By {item.uploader_name} · awaiting maintainer sorting
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMaintainerOpen(true)}
                      className="btn-gold-outline shrink-0 rounded-lg px-2.5 py-1 text-[10px] cursor-pointer"
                    >
                      Sort
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Latest 5 Uploaded */}
          <div className="space-y-2">
            <div className="font-mono-ui flex items-center justify-between text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
              <span>Latest 5 Uploaded</span>
              <span>{latestFive.length}</span>
            </div>
            <div className="grid gap-2.5">
              {latestFive.map((res) => (
                <ResourceCard
                  key={`latest-${res.id}`}
                  resource={res}
                  isBookmarked={bookmarks.has(res.id)}
                  isRevised={revised.has(res.id)}
                  onTeach={setTeachResource}
                  onPreview={setPreviewResource}
                  onDownload={handleDownload}
                  onToggleBookmark={toggleBookmark}
                  onToggleRevised={toggleRevised}
                  onUpvote={handleUpvote}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Semester Sections */}
        <div className="space-y-10">
          {data.semesters.map((sem) => (
            <SemesterSection
              key={sem.id}
              semester={sem}
              subjects={data.subjects.filter((s) => s.semester_id === sem.id)}
              categories={data.categories}
              resources={filteredResources}
              activeCategorySlug={activeCategorySlug}
              activeSubjectCode={activeSubjectCode}
              bookmarks={bookmarks}
              revised={revised}
              onTeach={setTeachResource}
              onPreview={setPreviewResource}
              onDownload={handleDownload}
              onToggleBookmark={toggleBookmark}
              onToggleRevised={toggleRevised}
              onUpvote={handleUpvote}
            />
          ))}
        </div>

        {/* Hall of Fame */}
        <HallOfFame contributors={data.contributors} />
      </main>

      <Footer
        settings={data.settings}
        inlineBytesUsed={data.storage_stats.inline_bytes_used}
        externalLinksCount={data.storage_stats.external_links_count}
      />

      {/* Floating Right-Edge "I'm maintainer" pill matching reference */}
      <button
        type="button"
        onClick={() => setMaintainerOpen(true)}
        className="surface-elevated fixed right-4 bottom-4 z-40 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold shadow-xl transition-all hover:scale-105 cursor-pointer"
        style={{
          borderColor: 'var(--accent-border)',
          color: 'var(--accent)',
          boxShadow: 'var(--shadow-lg)',
        }}
      >
        <ShieldCheck className="h-3.5 w-3.5" />
        I&apos;m maintainer
      </button>

      <InstallPwaBanner />

      {/* Modals & Drawers */}
      <SearchModal
        open={searchOpen}
        resources={data.resources}
        subjects={data.subjects}
        onClose={() => setSearchOpen(false)}
        onPreview={setPreviewResource}
        onTeach={setTeachResource}
        onJumpSubject={handleJumpSubject}
      />

      <PreviewModal
        resource={previewResource}
        onClose={() => setPreviewResource(null)}
        onTeach={(r) => {
          setPreviewResource(null)
          setTeachResource(r)
        }}
        onDownload={handleDownload}
        onNotify={notify}
      />

      <UploadModal
        open={uploadOpen}
        semesters={data.semesters}
        subjects={data.subjects}
        categories={data.categories}
        onClose={() => setUploadOpen(false)}
        onSubmit={handleSubmitUpload}
      />

      <TeachDrawer resource={teachResource} onClose={() => setTeachResource(null)} />

      <MaintainerDrawer
        open={maintainerOpen}
        mode={data.mode}
        resources={data.resources}
        pendingResources={data.pending_resources}
        semesters={data.semesters}
        subjects={data.subjects}
        categories={data.categories}
        onClose={() => setMaintainerOpen(false)}
        onRefresh={refresh}
        onLocalUpdate={handleLocalMaintainerAction}
        onNotify={notify}
      />

      <StudentToolkitDrawer
        open={toolkitOpen}
        resources={data.resources}
        bookmarks={bookmarks}
        revised={revised}
        onClose={() => setToolkitOpen(false)}
        onPreview={setPreviewResource}
      />

      {/* Toast */}
      {toast && (
        <div
          className="surface-elevated animate-in-soft fixed bottom-16 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2 text-xs font-medium shadow-2xl"
          style={{ borderColor: 'var(--accent-border)', boxShadow: 'var(--shadow-lg)' }}
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}

export default App
