import { useState } from 'react'
import { ChevronDown, ChevronRight, FolderOpen } from 'lucide-react'
import type { Category, Resource, Semester, Subject } from '../types.ts'
import { ResourceCard } from './ResourceCard.tsx'

interface SemesterSectionProps {
  semester: Semester
  subjects: Subject[]
  categories: Category[]
  resources: Resource[]
  activeCategorySlug: string
  activeSubjectCode: string
  bookmarks: Set<number>
  revised: Set<number>
  onTeach: (resource: Resource) => void
  onPreview: (resource: Resource) => void
  onDownload: (resource: Resource) => void
  onToggleBookmark: (id: number) => void
  onToggleRevised: (id: number) => void
  onUpvote: (id: number) => void
}

export function SemesterSection({
  semester,
  subjects,
  categories,
  resources,
  activeCategorySlug,
  activeSubjectCode,
  bookmarks,
  revised,
  onTeach,
  onPreview,
  onDownload,
  onToggleBookmark,
  onToggleRevised,
  onUpvote,
}: SemesterSectionProps) {
  const [collapsedSubjects, setCollapsedSubjects] = useState<Record<number, boolean>>({})

  const visibleSubjects = subjects.filter((sub) => {
    if (activeSubjectCode && sub.code !== activeSubjectCode) return false
    const subResources = resources.filter((r) => r.subject_id === sub.id)
    if (activeCategorySlug !== 'all' && subResources.length === 0) return false
    return true
  })

  if (visibleSubjects.length === 0) return null

  const toggleSubject = (id: number) =>
    setCollapsedSubjects((prev) => ({ ...prev, [id]: !prev[id] }))

  return (
    <section className="space-y-4">
      <div
        className="flex items-end justify-between border-b pb-2.5"
        style={{ borderColor: 'var(--border)' }}
      >
        <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">
          {semester.title}
        </h2>
        <span className="font-mono-ui text-xs" style={{ color: 'var(--text-muted)' }}>
          {visibleSubjects.length} {visibleSubjects.length === 1 ? 'subject' : 'subjects'}
        </span>
      </div>

      <div className="space-y-4">
        {visibleSubjects.map((sub) => {
          const subResources = resources.filter((r) => r.subject_id === sub.id)
          const isCollapsed = Boolean(collapsedSubjects[sub.id])

          // Build dynamic columns for every category that actually has items (or Notes + PYQs by default)
          const groupedCategories = categories
            .map((cat) => ({
              category: cat,
              items: subResources.filter((r) => r.category_id === cat.id),
            }))
            .filter((g) =>
              activeCategorySlug === 'all'
                ? g.items.length > 0
                : g.category.slug === activeCategorySlug
            )

          const summaryParts = groupedCategories
            .slice(0, 4)
            .map((g) => `${g.items.length} ${g.category.short_label || g.category.label}`)
            .join(' · ')

          return (
            <div
              key={sub.id}
              id={`subject-${sub.code}`}
              className="surface-card scroll-mt-24 overflow-hidden rounded-2xl"
            >
              <button
                type="button"
                onClick={() => toggleSubject(sub.id)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[var(--card-hover)] sm:px-5 cursor-pointer"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="font-mono-ui shrink-0 rounded-lg border px-2.5 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--accent-soft)',
                      borderColor: 'var(--accent-border)',
                      color: 'var(--accent)',
                    }}
                  >
                    {sub.code}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold sm:text-[15px]">
                      {sub.name}
                    </div>
                    {sub.description && (
                      <div className="hidden truncate text-xs sm:block" style={{ color: 'var(--text-muted)' }}>
                        {sub.description}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="hidden text-xs sm:inline" style={{ color: 'var(--text-muted)' }}>
                    {summaryParts || '0 files'}
                  </span>
                  {isCollapsed ? (
                    <ChevronRight className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
                  ) : (
                    <ChevronDown className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
                  )}
                </div>
              </button>

              {!isCollapsed && (
                <div
                  className="border-t p-4 sm:p-5"
                  style={{ borderColor: 'var(--border)' }}
                >
                  {groupedCategories.length === 0 ? (
                    <div
                      className="flex items-center justify-center gap-2 rounded-xl border border-dashed py-8 text-xs"
                      style={{ borderColor: 'var(--border-strong)', color: 'var(--text-muted)' }}
                    >
                      <FolderOpen className="h-4 w-4" />
                      No resources uploaded yet for this filter. Be the first to share!
                    </div>
                  ) : (
                    <div
                      className={`grid gap-5 ${
                        groupedCategories.length === 1 ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'
                      }`}
                    >
                      {groupedCategories.map(({ category, items }) => (
                        <div key={category.id} className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: category.accent_color }}
                              />
                              <h3 className="font-mono-ui text-[11px] font-semibold uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>
                                {category.label}
                              </h3>
                            </div>
                            <span
                              className="font-mono-ui rounded-full px-2 py-0.5 text-[10px]"
                              style={{ backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}
                            >
                              {items.length}
                            </span>
                          </div>
                          <div className="space-y-2.5">
                            {items.map((res) => (
                              <ResourceCard
                                key={res.id}
                                resource={res}
                                isBookmarked={bookmarks.has(res.id)}
                                isRevised={revised.has(res.id)}
                                onTeach={onTeach}
                                onPreview={onPreview}
                                onDownload={onDownload}
                                onToggleBookmark={onToggleBookmark}
                                onToggleRevised={onToggleRevised}
                                onUpvote={onUpvote}
                                compact
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
