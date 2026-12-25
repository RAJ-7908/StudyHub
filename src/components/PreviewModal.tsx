import { useEffect, useState } from 'react'
import {
  X,
  Download,
  Sparkles,
  ExternalLink,
  Copy,
  Check,
  Flag,
  ZoomIn,
  ZoomOut,
  FileWarning,
} from 'lucide-react'
import type { Resource } from '../types.ts'
import {
  buildDeepLink,
  formatBytes,
  getResourceDownloadUrl,
  getResourcePreviewUrl,
} from '../utils/storage.ts'
import { reportResource } from '../utils/api.ts'

interface PreviewModalProps {
  resource: Resource | null
  onClose: () => void
  onTeach: (resource: Resource) => void
  onDownload: (resource: Resource) => void
  onNotify: (msg: string) => void
}

export function PreviewModal({
  resource,
  onClose,
  onTeach,
  onDownload,
  onNotify,
}: PreviewModalProps) {
  const [copied, setCopied] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [reporting, setReporting] = useState(false)
  const [reason, setReason] = useState('Broken link')
  const [details, setDetails] = useState('')

  useEffect(() => {
    if (!resource) return
    setZoom(1)
    setReporting(false)
    setDetails('')
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [resource, onClose])

  if (!resource) return null

  const previewUrl = getResourcePreviewUrl(resource)
  const downloadUrl = getResourceDownloadUrl(resource)

  const handleCopyLink = async () => {
    const link = buildDeepLink({
      semester: resource.semester_id,
      subject: resource.subject_code,
      resource: resource.id,
    })
    await navigator.clipboard.writeText(link).catch(() => undefined)
    setCopied(true)
    onNotify('Direct link copied!')
    setTimeout(() => setCopied(false), 1800)
  }

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await reportResource(resource.id, reason, details)
      onNotify('Thanks! Report sent to maintainer.')
    } catch {
      onNotify('Report saved locally (connect live D1 to send to maintainer).')
    }
    setReporting(false)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        className="surface-elevated animate-in-soft flex h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold sm:text-base">{resource.title}</h3>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {resource.subject_code && (
                <span className="font-mono-ui font-medium" style={{ color: 'var(--accent)' }}>
                  {resource.subject_code}
                </span>
              )}
              {resource.category_label && <span>· {resource.category_label}</span>}
              {resource.teacher_name && <span>· {resource.teacher_name}</span>}
              <span>· {resource.file_type}</span>
              <span>· {formatBytes(resource.file_size_bytes)}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {resource.file_type === 'IMG' && previewUrl && (
              <>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
                  className="btn-subtle rounded-lg p-1.5 cursor-pointer"
                  title="Zoom out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
                  className="btn-subtle rounded-lg p-1.5 cursor-pointer"
                  title="Zoom in"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => onTeach(resource)}
              className="btn-gold inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Teach
            </button>
            <button
              type="button"
              onClick={() => onDownload(resource)}
              className="btn-gold-outline inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="btn-subtle inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs cursor-pointer"
              title="Copy shareable link"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setReporting((v) => !v)}
              className="btn-subtle rounded-lg p-1.5 cursor-pointer"
              title="Report broken or wrong file"
            >
              <Flag className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-subtle rounded-lg p-1.5 cursor-pointer"
              title="Close (Esc)"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Report Inline Bar */}
        {reporting && (
          <form
            onSubmit={handleReport}
            className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5 text-xs"
            style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
          >
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="rounded-lg border px-2 py-1.5 text-xs outline-none"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
            >
              <option>Broken link</option>
              <option>Wrong subject / semester</option>
              <option>Blurry scan</option>
              <option>Duplicate file</option>
            </select>
            <input
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Optional note..."
              className="min-w-[160px] flex-1 rounded-lg border px-2.5 py-1.5 text-xs outline-none"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text)' }}
            />
            <button type="submit" className="btn-gold rounded-lg px-3 py-1.5 text-xs cursor-pointer">
              Send Report
            </button>
          </form>
        )}

        {/* Viewer Body */}
        <div className="relative flex-1 overflow-auto bg-[#0b0b0f]">
          {!previewUrl ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
              <div
                className="flex h-14 w-14 items-center justify-center rounded-2xl border"
                style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)' }}
              >
                <FileWarning className="h-7 w-7" style={{ color: 'var(--accent)' }} />
              </div>
              <h4 className="font-display text-lg font-bold">Sample Placeholder Entry</h4>
              <p className="max-w-md text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {resource.description || 'No file URL is attached to this sample entry yet.'}{' '}
                Upload your real PDF to Google Drive (free 15 GB, no card) and paste the link via{' '}
                <strong>I&apos;m maintainer</strong> or <strong>Upload</strong> — StudyHub automatically converts it into an instant in-browser preview!
              </p>
              <button
                type="button"
                onClick={() => onTeach(resource)}
                className="btn-gold mt-1 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Open AI Teach Guide
              </button>
            </div>
          ) : resource.file_type === 'IMG' ? (
            <div className="flex min-h-full items-center justify-center p-4">
              <img
                src={previewUrl}
                alt={resource.title}
                style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                className="max-w-full rounded-lg transition-transform duration-150"
              />
            </div>
          ) : (
            <iframe
              src={previewUrl}
              title={resource.title}
              className="h-full w-full border-0 bg-white"
              allow="autoplay"
            />
          )}
        </div>

        {/* Bottom Description Bar */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2.5 text-xs"
          style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
        >
          <span className="truncate">
            {resource.description || `Uploaded by ${resource.uploader_name}`}
          </span>
          {downloadUrl && (
            <a
              href={downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 font-medium hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              Open in new tab
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
