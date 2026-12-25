import { useState } from 'react'
import {
  X,
  ShieldCheck,
  Check,
  Trash2,
  Pin,
  Download,
  Plus,
  LogOut,
  Flag,
} from 'lucide-react'
import type { Category, Resource, ResourceReport, Semester, Subject } from '../types.ts'
import {
  adminCreateCategory,
  adminCreateSemester,
  adminCreateSubject,
  adminDeleteResource,
  adminExportJson,
  adminFetchReports,
  adminLogin,
  adminLogout,
  adminPatchResource,
} from '../utils/api.ts'

interface MaintainerDrawerProps {
  open: boolean
  mode: 'live' | 'mock'
  resources: Resource[]
  pendingResources: Resource[]
  semesters: Semester[]
  subjects: Subject[]
  categories: Category[]
  onClose: () => void
  onRefresh: () => void
  onLocalUpdate: (action: {
    type: 'approve' | 'delete' | 'pin' | 'add_category' | 'add_subject' | 'add_semester'
    id?: number
    payload?: Record<string, unknown>
  }) => void
  onNotify: (msg: string) => void
}

type Tab = 'queue' | 'manage' | 'structure' | 'reports'

export function MaintainerDrawer({
  open,
  mode,
  resources,
  pendingResources,
  semesters,
  subjects,
  categories,
  onClose,
  onRefresh,
  onLocalUpdate,
  onNotify,
}: MaintainerDrawerProps) {
  const [authenticated, setAuthenticated] = useState(false)
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [tab, setTab] = useState<Tab>('queue')
  const [reports, setReports] = useState<ResourceReport[]>([])

  // Quick structure forms
  const [newSemNum, setNewSemNum] = useState('3')
  const [newSemTitle, setNewSemTitle] = useState('3rd Semester')
  const [newSubCode, setNewSubCode] = useState('')
  const [newSubName, setNewSubName] = useState('')
  const [newSubSem, setNewSubSem] = useState(String(semesters[0]?.id ?? 1))
  const [newCatLabel, setNewCatLabel] = useState('')
  const [newCatColor, setNewCatColor] = useState('#f5c542')

  // Assign state for pending items
  const [assignMap, setAssignMap] = useState<Record<number, { sem: string; sub: string; cat: string }>>({})

  if (!open) return null

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setAuthError('')
    if (mode === 'mock') {
      setAuthenticated(true)
      onNotify('Demo Maintainer Mode unlocked (local preview only).')
      return
    }
    try {
      await adminLogin(password)
      setAuthenticated(true)
      setPassword('')
      const list = await adminFetchReports()
      setReports(list)
      onNotify('Signed in as Maintainer!')
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed')
    }
  }

  const handleLogout = async () => {
    if (mode === 'live') await adminLogout()
    setAuthenticated(false)
  }

  const handleApprove = async (item: Resource) => {
    const a = assignMap[item.id] ?? {
      sem: String(item.semester_id ?? semesters[0]?.id ?? 1),
      sub: String(item.subject_id ?? subjects[0]?.id ?? 1),
      cat: String(item.category_id ?? categories[0]?.id ?? 1),
    }
    const payload = {
      semester_id: Number(a.sem),
      subject_id: Number(a.sub),
      category_id: Number(a.cat),
      status: 'published',
      is_organised: 1,
    }
    if (mode === 'mock') {
      onLocalUpdate({ type: 'approve', id: item.id, payload })
      onNotify('Approved & organised (preview mode)!')
      return
    }
    await adminPatchResource(item.id, payload)
    onNotify('Published live!')
    onRefresh()
  }

  const handlePin = async (item: Resource) => {
    const nextPin = item.is_pinned === 1 ? 0 : 1
    if (mode === 'mock') {
      onLocalUpdate({ type: 'pin', id: item.id, payload: { is_pinned: nextPin } })
      return
    }
    await adminPatchResource(item.id, { is_pinned: nextPin })
    onRefresh()
  }

  const handleDelete = async (id: number) => {
    if (mode === 'mock') {
      onLocalUpdate({ type: 'delete', id })
      onNotify('Deleted (preview mode).')
      return
    }
    await adminDeleteResource(id)
    onNotify('Resource deleted.')
    onRefresh()
  }

  const handleExport = async () => {
    const data =
      mode === 'mock'
        ? { semesters, subjects, categories, resources, pendingResources }
        : await adminExportJson()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `studyhub-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    onNotify('Backup JSON downloaded!')
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs" onClick={onClose}>
      <aside
        className="surface-elevated animate-in-soft flex h-full w-full max-w-lg flex-col border-l shadow-2xl"
        style={{ borderColor: 'var(--border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b p-4" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" style={{ color: 'var(--accent)' }} />
            <div>
              <h3 className="font-display text-base font-bold">Maintainer Studio</h3>
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {mode === 'mock' ? 'Demo Preview (no live DB connected yet)' : 'Live Cloudflare D1 Mode'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {authenticated && (
              <button
                type="button"
                onClick={handleLogout}
                className="btn-subtle rounded-lg p-1.5 cursor-pointer"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
            <button type="button" onClick={onClose} className="btn-subtle rounded-lg p-1.5 cursor-pointer">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {!authenticated ? (
          <form onSubmit={handleLogin} className="flex flex-1 flex-col justify-center gap-4 p-6">
            <div className="space-y-1 text-center">
              <h4 className="font-display text-lg font-bold">Verify Maintainer Access</h4>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                {mode === 'mock'
                  ? 'Running in local preview mode — click Unlock to try editing, organising uploads, and adding subjects/categories.'
                  : 'Enter your ADMIN_SECRET passphrase configured in Cloudflare Worker secrets.'}
              </p>
            </div>
            {mode === 'live' && (
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter maintainer passphrase..."
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--text)' }}
              />
            )}
            {authError && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {authError}
              </div>
            )}
            <button type="submit" className="btn-gold rounded-xl py-2.5 text-sm cursor-pointer">
              {mode === 'mock' ? 'Unlock Demo Studio' : 'Sign In'}
            </button>
          </form>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-1.5 border-b px-4 py-2.5" style={{ borderColor: 'var(--border)' }}>
              {([
                ['queue', `Queue (${pendingResources.length})`],
                ['manage', `Resources (${resources.length})`],
                ['structure', 'Add Structure'],
                ['reports', `Reports (${reports.length})`],
              ] as Array<[Tab, string]>).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                    tab === id ? 'btn-gold' : 'btn-subtle'
                  }`}
                >
                  {label}
                </button>
              ))}
              <button
                type="button"
                onClick={handleExport}
                className="btn-gold-outline ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] cursor-pointer"
                title="Download JSON backup"
              >
                <Download className="h-3 w-3" />
                Backup
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {tab === 'queue' && (
                pendingResources.length === 0 ? (
                  <div className="py-12 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    All caught up! No pending or unorganised uploads right now.
                  </div>
                ) : (
                  pendingResources.map((item) => {
                    const a = assignMap[item.id] ?? {
                      sem: String(item.semester_id ?? semesters[0]?.id ?? 1),
                      sub: String(item.subject_id ?? subjects[0]?.id ?? 1),
                      cat: String(item.category_id ?? categories[0]?.id ?? 1),
                    }
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border p-3 space-y-2.5"
                        style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
                      >
                        <div className="text-xs font-semibold">{item.title}</div>
                        <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          By {item.uploader_name} · {item.file_type} · {item.storage_provider}
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          <select
                            value={a.sem}
                            onChange={(e) =>
                              setAssignMap((p) => ({ ...p, [item.id]: { ...a, sem: e.target.value } }))
                            }
                            className="rounded-lg border px-1.5 py-1 text-[11px]"
                            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
                          >
                            {semesters.map((s) => (
                              <option key={s.id} value={s.id}>{s.title}</option>
                            ))}
                          </select>
                          <select
                            value={a.sub}
                            onChange={(e) =>
                              setAssignMap((p) => ({ ...p, [item.id]: { ...a, sub: e.target.value } }))
                            }
                            className="rounded-lg border px-1.5 py-1 text-[11px]"
                            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
                          >
                            {subjects.map((s) => (
                              <option key={s.id} value={s.id}>{s.code}</option>
                            ))}
                          </select>
                          <select
                            value={a.cat}
                            onChange={(e) =>
                              setAssignMap((p) => ({ ...p, [item.id]: { ...a, cat: e.target.value } }))
                            }
                            className="rounded-lg border px-1.5 py-1 text-[11px]"
                            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
                          >
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>{c.label}</option>
                            ))}
                          </select>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleApprove(item)}
                            className="btn-gold inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve &amp; Publish
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="btn-subtle inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] text-red-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove
                          </button>
                        </div>
                      </div>
                    )
                  })
                )
              )}

              {tab === 'manage' && (
                resources.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between gap-2 rounded-xl border p-3"
                    style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold">{r.title}</div>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {r.subject_code} · {r.category_label} · {r.downloads} dl
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handlePin(r)}
                        title={r.is_pinned ? 'Unpin' : 'Pin to top'}
                        className="btn-subtle rounded-lg p-1.5 cursor-pointer"
                        style={{ color: r.is_pinned ? 'var(--accent)' : 'var(--text-muted)' }}
                      >
                        <Pin className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(r.id)}
                        title="Delete resource"
                        className="btn-subtle rounded-lg p-1.5 text-red-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}

              {tab === 'structure' && (
                <div className="space-y-4">
                  {/* Add Semester */}
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault()
                      if (!newSemTitle.trim()) return
                      if (mode === 'mock') {
                        onLocalUpdate({
                          type: 'add_semester',
                          payload: { number: Number(newSemNum), title: newSemTitle.trim() },
                        })
                        onNotify('Semester added (preview mode)!')
                      } else {
                        await adminCreateSemester({ number: Number(newSemNum), title: newSemTitle.trim() })
                        onRefresh()
                        onNotify('Semester created!')
                      }
                    }}
                    className="rounded-xl border p-3.5 space-y-2"
                    style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
                  >
                    <div className="text-xs font-semibold">Add Semester</div>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        value={newSemNum}
                        onChange={(e) => setNewSemNum(e.target.value)}
                        className="w-16 rounded-lg border px-2 py-1.5 text-xs"
                        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
                      />
                      <input
                        value={newSemTitle}
                        onChange={(e) => setNewSemTitle(e.target.value)}
                        placeholder="3rd Semester"
                        className="flex-1 rounded-lg border px-2.5 py-1.5 text-xs"
                        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
                      />
                      <button type="submit" className="btn-gold inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs cursor-pointer">
                        <Plus className="h-3.5 w-3.5" /> Add
                      </button>
                    </div>
                  </form>

                  {/* Add Subject */}
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault()
                      if (!newSubCode.trim() || !newSubName.trim()) return
                      if (mode === 'mock') {
                        onLocalUpdate({
                          type: 'add_subject',
                          payload: {
                            semester_id: Number(newSubSem),
                            code: newSubCode.trim().toUpperCase(),
                            name: newSubName.trim(),
                          },
                        })
                        onNotify('Subject added (preview mode)!')
                      } else {
                        await adminCreateSubject({
                          semester_id: Number(newSubSem),
                          code: newSubCode.trim().toUpperCase(),
                          name: newSubName.trim(),
                        })
                        onRefresh()
                        onNotify('Subject created!')
                      }
                      setNewSubCode('')
                      setNewSubName('')
                    }}
                    className="rounded-xl border p-3.5 space-y-2"
                    style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
                  >
                    <div className="text-xs font-semibold">Add Subject</div>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={newSubSem}
                        onChange={(e) => setNewSubSem(e.target.value)}
                        className="rounded-lg border px-2 py-1.5 text-xs"
                        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
                      >
                        {semesters.map((s) => (
                          <option key={s.id} value={s.id}>{s.title}</option>
                        ))}
                      </select>
                      <input
                        value={newSubCode}
                        onChange={(e) => setNewSubCode(e.target.value)}
                        placeholder="e.g. PCC-CS301"
                        className="rounded-lg border px-2.5 py-1.5 text-xs"
                        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
                      />
                    </div>
                    <div className="flex gap-2">
                      <input
                        value={newSubName}
                        onChange={(e) => setNewSubName(e.target.value)}
                        placeholder="Data Structures & Algorithms"
                        className="flex-1 rounded-lg border px-2.5 py-1.5 text-xs"
                        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
                      />
                      <button type="submit" className="btn-gold inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs cursor-pointer">
                        <Plus className="h-3.5 w-3.5" /> Add
                      </button>
                    </div>
                  </form>

                  {/* Add Category */}
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault()
                      if (!newCatLabel.trim()) return
                      const slug = newCatLabel.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')
                      if (mode === 'mock') {
                        onLocalUpdate({
                          type: 'add_category',
                          payload: { slug, label: newCatLabel.trim(), accent_color: newCatColor },
                        })
                        onNotify('Category added (preview mode)!')
                      } else {
                        await adminCreateCategory({ slug, label: newCatLabel.trim(), accent_color: newCatColor })
                        onRefresh()
                        onNotify('Category created!')
                      }
                      setNewCatLabel('')
                    }}
                    className="rounded-xl border p-3.5 space-y-2"
                    style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
                  >
                    <div className="text-xs font-semibold">Add Custom Category (e.g. Slides, Syllabus, Viva)</div>
                    <div className="flex items-center gap-2">
                      <input
                        value={newCatLabel}
                        onChange={(e) => setNewCatLabel(e.target.value)}
                        placeholder="Viva Questions"
                        className="flex-1 rounded-lg border px-2.5 py-1.5 text-xs"
                        style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
                      />
                      <input
                        type="color"
                        value={newCatColor}
                        onChange={(e) => setNewCatColor(e.target.value)}
                        className="h-8 w-10 cursor-pointer rounded border-0 bg-transparent"
                      />
                      <button type="submit" className="btn-gold inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs cursor-pointer">
                        <Plus className="h-3.5 w-3.5" /> Add
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {tab === 'reports' && (
                reports.length === 0 ? (
                  <div className="py-12 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                    <Flag className="mx-auto mb-2 h-5 w-5 opacity-40" />
                    No broken-file reports right now.
                  </div>
                ) : (
                  reports.map((rep) => (
                    <div
                      key={rep.id}
                      className="rounded-xl border p-3 text-xs space-y-1"
                      style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
                    >
                      <div className="font-semibold">{rep.resource_title || `Resource #${rep.resource_id}`}</div>
                      <div style={{ color: 'var(--accent)' }}>{rep.reason}</div>
                      {rep.details && <div style={{ color: 'var(--text-secondary)' }}>{rep.details}</div>}
                    </div>
                  ))
                )
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
