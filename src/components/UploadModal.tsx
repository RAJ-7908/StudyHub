import { useEffect, useState } from 'react'
import { X, Upload, Link2, Sparkles, CheckCircle2, FileImage, FileText } from 'lucide-react'
import type { Category, Semester, Subject, SubmissionInput } from '../types.ts'
import {
  compressImageToWebP,
  fileToBase64,
  imagesToPdf,
} from '../utils/fileProcessor.ts'
import {
  detectFileTypeFromMimeOrName,
  formatBytes,
  resolveDriveUrls,
} from '../utils/storage.ts'

interface UploadModalProps {
  open: boolean
  semesters: Semester[]
  subjects: Subject[]
  categories: Category[]
  onClose: () => void
  onSubmit: (input: SubmissionInput) => Promise<void>
}

export function UploadModal({
  open,
  semesters,
  subjects,
  categories,
  onClose,
  onSubmit,
}: UploadModalProps) {
  const [sourceMode, setSourceMode] = useState<'gdrive' | 'inline'>('gdrive')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [semesterId, setSemesterId] = useState<string>('')
  const [subjectId, setSubjectId] = useState<string>('')
  const [categoryId, setCategoryId] = useState<string>('')
  const [examType, setExamType] = useState('')
  const [examYear, setExamYear] = useState('2025-2026')
  const [teacherName, setTeacherName] = useState('')
  const [tagsText, setTagsText] = useState('')
  const [uploaderName, setUploaderName] = useState('')
  const [rawUrl, setRawUrl] = useState('')
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [compressInfo, setCompressInfo] = useState<string>('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const filteredSubjects = semesterId
    ? subjects.filter((s) => String(s.semester_id) === semesterId)
    : subjects

  const driveCheck = resolveDriveUrls(rawUrl)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (title.trim().length < 3) {
      setError('Please enter a clear title (at least 3 characters).')
      return
    }

    setSubmitting(true)
    try {
      const tags = tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 10)

      if (sourceMode === 'gdrive') {
        if (!rawUrl.trim()) {
          setError('Please paste a Google Drive or https:// link.')
          setSubmitting(false)
          return
        }
        await onSubmit({
          title: title.trim(),
          description: description.trim(),
          semester_id: semesterId ? Number(semesterId) : null,
          subject_id: subjectId ? Number(subjectId) : null,
          category_id: categoryId ? Number(categoryId) : null,
          exam_type: examType,
          exam_year: examYear.trim(),
          teacher_name: teacherName.trim(),
          tags,
          file_type: driveCheck.isDrive ? 'PDF' : detectFileTypeFromMimeOrName('', rawUrl),
          mime_type: 'application/pdf',
          file_size_bytes: 0,
          storage_provider: driveCheck.isDrive ? 'gdrive' : 'external',
          raw_url: rawUrl.trim(),
          uploader_name: uploaderName.trim() || 'Student Contributor',
        })
      } else {
        if (selectedFiles.length === 0) {
          setError('Choose a PDF or 1+ note photos to compress & upload.')
          setSubmitting(false)
          return
        }

        let finalFile: File
        let pageCount = 1
        const allImages = selectedFiles.every((f) => f.type.startsWith('image/'))

        if (allImages && selectedFiles.length > 1) {
          setCompressInfo(`Merging & compressing ${selectedFiles.length} photos into 1 PDF...`)
          const res = await imagesToPdf(selectedFiles, title.trim())
          finalFile = res.file
          pageCount = res.pageCount
          setCompressInfo(
            `Bundled ${pageCount} pages: ${formatBytes(res.originalBytes)} → ${formatBytes(res.finalBytes)} (saved ${res.savedPercent}%!)`
          )
        } else if (allImages && selectedFiles.length === 1) {
          const res = await compressImageToWebP(selectedFiles[0])
          finalFile = res.file
          setCompressInfo(
            `Compressed: ${formatBytes(res.originalBytes)} → ${formatBytes(res.finalBytes)} (saved ${res.savedPercent}%!)`
          )
        } else {
          finalFile = selectedFiles[0]
        }

        if (finalFile.size > 2 * 1024 * 1024) {
          setError(
            `Compressed file is ${formatBytes(finalFile.size)} (over 2 MB direct limit). Upload it to your free Google Drive and switch to "Google Drive / Link" mode!`
          )
          setSubmitting(false)
          return
        }

        const b64 = await fileToBase64(finalFile)
        await onSubmit({
          title: title.trim(),
          description: description.trim(),
          semester_id: semesterId ? Number(semesterId) : null,
          subject_id: subjectId ? Number(subjectId) : null,
          category_id: categoryId ? Number(categoryId) : null,
          exam_type: examType,
          exam_year: examYear.trim(),
          teacher_name: teacherName.trim(),
          tags,
          file_type: detectFileTypeFromMimeOrName(finalFile.type, finalFile.name),
          mime_type: finalFile.type || 'application/pdf',
          file_size_bytes: finalFile.size,
          page_count: pageCount,
          storage_provider: 'inline',
          uploader_name: uploaderName.trim() || 'Student Contributor',
          inline_file_name: finalFile.name,
          inline_data_base64: b64,
        })
      }

      setTitle('')
      setDescription('')
      setRawUrl('')
      setSelectedFiles([])
      setTagsText('')
      setCompressInfo('')
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        className="surface-elevated animate-in-soft max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="sticky top-0 z-10 flex items-center justify-between border-b px-5 py-4"
          style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border)' }}
        >
          <div>
            <h3 className="font-display text-lg font-bold">Share Study Material</h3>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Option B Zero-Card Mode · Unsorted files land safely in Unorganised Uploads
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-subtle rounded-lg p-1.5 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Storage mode toggle */}
          <div
            className="grid grid-cols-2 gap-1.5 rounded-xl border p-1"
            style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)' }}
          >
            <button
              type="button"
              onClick={() => setSourceMode('gdrive')}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                sourceMode === 'gdrive' ? 'btn-gold' : 'text-[var(--text-secondary)]'
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              Google Drive / Link (15 GB+)
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('inline')}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                sourceMode === 'inline' ? 'btn-gold' : 'text-[var(--text-secondary)]'
              }`}
            >
              <FileImage className="h-3.5 w-3.5" />
              Direct Upload (&le;2 MB)
            </button>
          </div>

          {sourceMode === 'gdrive' ? (
            <div className="space-y-1.5">
              <label className="text-xs font-medium">Google Drive or Direct PDF Link *</label>
              <input
                type="url"
                value={rawUrl}
                onChange={(e) => setRawUrl(e.target.value)}
                placeholder="https://drive.google.com/file/d/..."
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--text)' }}
              />
              {rawUrl && driveCheck.isDrive && (
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Google Drive file detected! Auto-converts to fast in-app Preview &amp; Download.
                </div>
              )}
              <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Tip: On Google Drive, set sharing to <em>&ldquo;Anyone with the link can view&rdquo;</em> for instant preview.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <label
                className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center transition-colors hover:border-[var(--accent)]"
                style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border-strong)' }}
              >
                <Upload className="h-6 w-6" style={{ color: 'var(--accent)' }} />
                <div className="text-xs font-medium">
                  Click to select 1 PDF, or multiple note photos (auto-compressed!)
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Multiple phone photos automatically merge into 1 crisp compressed PDF
                </div>
                <input
                  type="file"
                  multiple
                  accept=".pdf,image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const list = Array.from(e.target.files ?? [])
                    setSelectedFiles(list)
                    setCompressInfo('')
                    if (!title && list[0]) {
                      setTitle(list[0].name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '))
                    }
                  }}
                />
              </label>
              {selectedFiles.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  <FileText className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                  <span>
                    {selectedFiles.length} file{selectedFiles.length > 1 ? 's' : ''} selected (
                    {formatBytes(selectedFiles.reduce((s, f) => s + f.size, 0))})
                  </span>
                </div>
              )}
              {compressInfo && (
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-400">
                  <Sparkles className="h-3.5 w-3.5" />
                  {compressInfo}
                </div>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Semiconductor Physics Unit 2 Notes"
              className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
              style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--text)' }}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs font-medium">Semester (optional)</label>
              <select
                value={semesterId}
                onChange={(e) => {
                  setSemesterId(e.target.value)
                  setSubjectId('')
                }}
                className="w-full rounded-xl border px-2.5 py-2 text-xs outline-none"
                style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--text)' }}
              >
                <option value="">Unsorted</option>
                {semesters.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">Subject (optional)</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full rounded-xl border px-2.5 py-2 text-xs outline-none"
                style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--text)' }}
              >
                <option value="">Unsorted</option>
                {filteredSubjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium">Category (optional)</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border px-2.5 py-2 text-xs outline-none"
                style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--text)' }}
              >
                <option value="">Unsorted</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs font-medium">Exam Type</label>
              <select
                value={examType}
                onChange={(e) => setExamType(e.target.value)}
                className="w-full rounded-xl border px-2.5 py-2 text-xs outline-none"
                style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--text)' }}
              >
                <option value="">Any</option>
                <option value="MidSem">MidSem</option>
                <option value="EndSem">EndSem</option>
                <option value="Quiz">Quiz</option>
                <option value="Lab">Lab</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Year</label>
              <input
                value={examYear}
                onChange={(e) => setExamYear(e.target.value)}
                placeholder="2025-2026"
                className="w-full rounded-xl border px-2.5 py-2 text-xs outline-none"
                style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--text)' }}
              />
            </div>
            <div className="col-span-2 space-y-1 sm:col-span-1">
              <label className="text-xs font-medium">Teacher Name</label>
              <input
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                placeholder="e.g. KD Sir"
                className="w-full rounded-xl border px-2.5 py-2 text-xs outline-none"
                style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--text)' }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium">Tags (comma separated)</label>
              <input
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="optics, lasers, important"
                className="w-full rounded-xl border px-3 py-2 text-xs outline-none"
                style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--text)' }}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium">Your Name (for Hall of Fame)</label>
              <input
                value={uploaderName}
                onChange={(e) => setUploaderName(e.target.value)}
                placeholder="Anonymous Student"
                className="w-full rounded-xl border px-3 py-2 text-xs outline-none"
                style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--text)' }}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium">Short Description (optional)</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Topics covered, chapters included, etc."
              className="w-full resize-none rounded-xl border px-3 py-2 text-xs outline-none"
              style={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', color: 'var(--text)' }}
            />
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-subtle rounded-xl px-4 py-2 text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-gold inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs cursor-pointer disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5" />
              {submitting ? 'Uploading...' : 'Submit Resource'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
