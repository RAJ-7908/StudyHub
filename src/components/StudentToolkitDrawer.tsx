import { useEffect, useState } from 'react'
import { X, Star, Calculator, CalendarCheck2, Timer, Eye, Play, Pause, RotateCcw } from 'lucide-react'
import type { Resource } from '../types.ts'

interface StudentToolkitDrawerProps {
  open: boolean
  resources: Resource[]
  bookmarks: Set<number>
  revised: Set<number>
  onClose: () => void
  onPreview: (resource: Resource) => void
}

type Tab = 'saved' | 'attendance' | 'sgpa' | 'timer'

export function StudentToolkitDrawer({
  open,
  resources,
  bookmarks,
  revised,
  onClose,
  onPreview,
}: StudentToolkitDrawerProps) {
  const [tab, setTab] = useState<Tab>('saved')

  // Attendance
  const [attended, setAttended] = useState('22')
  const [totalClasses, setTotalClasses] = useState('28')
  const [targetPct, setTargetPct] = useState('75')

  // SGPA
  const [rows, setRows] = useState([
    { credit: '4', gp: '9' },
    { credit: '4', gp: '8' },
    { credit: '3', gp: '9' },
    { credit: '3', gp: '8' },
  ])

  // Pomodoro
  const [secondsLeft, setSecondsLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0))
    }, 1000)
    return () => window.clearInterval(id)
  }, [running])

  if (!open) return null

  const savedList = resources.filter((r) => bookmarks.has(r.id))
  const revisedPct = resources.length > 0 ? Math.round((revised.size / resources.length) * 100) : 0

  const a = Math.max(0, Number(attended) || 0)
  const t = Math.max(0, Number(totalClasses) || 0)
  const tgt = Math.min(99, Math.max(1, Number(targetPct) || 75)) / 100
  const currentPct = t > 0 ? (a / t) * 100 : 0
  const canMiss = t > 0 && a / t >= tgt ? Math.floor(a / tgt - t) : 0
  const needAttend = t > 0 && a / t < tgt ? Math.ceil((tgt * t - a) / (1 - tgt)) : 0

  const totalCredits = rows.reduce((s, r) => s + (Number(r.credit) || 0), 0)
  const weightedSum = rows.reduce((s, r) => s + (Number(r.credit) || 0) * (Number(r.gp) || 0), 0)
  const sgpa = totalCredits > 0 ? (weightedSum / totalCredits).toFixed(2) : '0.00'

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0')
  const secs = String(secondsLeft % 60).padStart(2, '0')

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs" onClick={onClose}>
      <aside
        className="surface-elevated animate-in-soft flex h-full w-full max-w-md flex-col border-l shadow-2xl"
        style={{ borderColor: 'var(--border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b p-4" style={{ borderColor: 'var(--border)' }}>
          <div>
            <h3 className="font-display text-base font-bold">Student Toolkit</h3>
            <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              100% browser-saved · Zero server cost
            </p>
          </div>
          <button type="button" onClick={onClose} className="btn-subtle rounded-lg p-1.5 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1 border-b p-2" style={{ borderColor: 'var(--border)' }}>
          {([
            ['saved', 'Saved', Star],
            ['attendance', 'Attend.', CalendarCheck2],
            ['sgpa', 'SGPA', Calculator],
            ['timer', 'Focus', Timer],
          ] as Array<[Tab, string, typeof Star]>).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex flex-col items-center gap-1 rounded-lg py-2 text-[10px] font-semibold cursor-pointer ${
                tab === id ? 'btn-gold' : 'btn-subtle'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tab === 'saved' && (
            <>
              <div className="rounded-xl border p-3.5" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Revision Progress</span>
                  <span style={{ color: 'var(--accent)' }}>
                    {revised.size}/{resources.length} ({revisedPct}%)
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${revisedPct}%`, backgroundColor: 'var(--accent)' }}
                  />
                </div>
              </div>

              {savedList.length === 0 ? (
                <div className="py-10 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
                  Click the star icon on any note or PYQ to pin it here for exam morning.
                </div>
              ) : (
                <div className="space-y-2">
                  {savedList.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-2 rounded-xl border p-3"
                      style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold">{r.title}</div>
                        <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {r.subject_code} · {r.category_label}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onPreview(r)
                          onClose()
                        }}
                        className="btn-gold-outline inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] cursor-pointer"
                      >
                        <Eye className="h-3 w-3" /> Open
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {tab === 'attendance' && (
            <div className="space-y-3 rounded-xl border p-4" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
              <div className="grid grid-cols-3 gap-2">
                <label className="space-y-1 text-[11px]">
                  <span style={{ color: 'var(--text-muted)' }}>Attended</span>
                  <input
                    type="number"
                    value={attended}
                    onChange={(e) => setAttended(e.target.value)}
                    className="w-full rounded-lg border px-2.5 py-2 text-sm font-semibold"
                    style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
                  />
                </label>
                <label className="space-y-1 text-[11px]">
                  <span style={{ color: 'var(--text-muted)' }}>Total</span>
                  <input
                    type="number"
                    value={totalClasses}
                    onChange={(e) => setTotalClasses(e.target.value)}
                    className="w-full rounded-lg border px-2.5 py-2 text-sm font-semibold"
                    style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
                  />
                </label>
                <label className="space-y-1 text-[11px]">
                  <span style={{ color: 'var(--text-muted)' }}>Target %</span>
                  <input
                    type="number"
                    value={targetPct}
                    onChange={(e) => setTargetPct(e.target.value)}
                    className="w-full rounded-lg border px-2.5 py-2 text-sm font-semibold"
                    style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
                  />
                </label>
              </div>
              <div className="pt-2 text-center">
                <div className="font-display text-4xl font-bold" style={{ color: currentPct >= tgt * 100 ? '#34d399' : '#f87171' }}>
                  {currentPct.toFixed(1)}%
                </div>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {currentPct >= tgt * 100
                    ? `Safe! You can skip up to ${canMiss} upcoming class${canMiss === 1 ? '' : 'es'}.`
                    : `Attend the next ${needAttend} class${needAttend === 1 ? '' : 'es'} straight to reach ${Math.round(tgt * 100)}%.`}
                </p>
              </div>
            </div>
          )}

          {tab === 'sgpa' && (
            <div className="space-y-3 rounded-xl border p-4" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Credits &amp; Grade Points (10-pt)</span>
                <span className="font-display text-lg" style={{ color: 'var(--accent)' }}>
                  SGPA: {sgpa}
                </span>
              </div>
              <div className="space-y-2">
                {rows.map((r, i) => (
                  <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                    <input
                      type="number"
                      value={r.credit}
                      onChange={(e) =>
                        setRows((prev) => prev.map((row, idx) => (idx === i ? { ...row, credit: e.target.value } : row)))
                      }
                      placeholder="Credits"
                      className="rounded-lg border px-2.5 py-1.5 text-xs"
                      style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
                    />
                    <input
                      type="number"
                      value={r.gp}
                      onChange={(e) =>
                        setRows((prev) => prev.map((row, idx) => (idx === i ? { ...row, gp: e.target.value } : row)))
                      }
                      placeholder="Grade Pt"
                      className="rounded-lg border px-2.5 py-1.5 text-xs"
                      style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
                    />
                    <button
                      type="button"
                      onClick={() => setRows((prev) => prev.filter((_, idx) => idx !== i))}
                      className="btn-subtle rounded-lg px-2 text-xs cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setRows((prev) => [...prev, { credit: '3', gp: '8' }])}
                className="btn-gold-outline w-full rounded-lg py-1.5 text-xs cursor-pointer"
              >
                + Add Subject Row
              </button>
            </div>
          )}

          {tab === 'timer' && (
            <div className="flex flex-col items-center gap-4 rounded-xl border p-6 text-center" style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}>
              <div className="font-mono-ui text-5xl font-bold tracking-wider" style={{ color: 'var(--accent)' }}>
                {mins}:{secs}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRunning((v) => !v)}
                  className="btn-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs cursor-pointer"
                >
                  {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {running ? 'Pause' : 'Start Focus'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false)
                    setSecondsLeft(25 * 60)
                  }}
                  className="btn-subtle rounded-xl p-2 cursor-pointer"
                  title="Reset 25 min"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
              <div className="flex gap-2">
                {[15, 25, 50].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setRunning(false)
                      setSecondsLeft(m * 60)
                    }}
                    className="btn-subtle rounded-lg px-2.5 py-1 text-[11px] cursor-pointer"
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  )
}
