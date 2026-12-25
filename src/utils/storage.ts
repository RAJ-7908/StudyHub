import type { FileType, Resource } from '../types.ts'

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return 'Link'
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${Math.round(kb)} KB`
  const mb = kb / 1024
  if (mb < 1024) return `${mb.toFixed(mb >= 10 ? 1 : 2)} MB`
  return `${(mb / 1024).toFixed(2)} GB`
}

export function parseTags(tagsJson: string | undefined): string[] {
  if (!tagsJson) return []
  try {
    const parsed = JSON.parse(tagsJson)
    return Array.isArray(parsed) ? parsed.filter((t): t is string => typeof t === 'string') : []
  } catch {
    return []
  }
}

export function isSafeHttpUrl(raw: string): boolean {
  if (!raw) return false
  if (raw.startsWith('/api/files/')) return true
  try {
    const u = new URL(raw)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

/**
 * Extracts Google Drive FILE_ID from common share/open/preview/uc URLs.
 */
export function extractGoogleDriveId(url: string): string | null {
  if (!url) return null
  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{10,})/,
    /drive\.google\.com\/open\?id=([a-zA-Z0-9_-]{10,})/,
    /drive\.google\.com\/uc\?(?:.*&)?id=([a-zA-Z0-9_-]{10,})/,
    /docs\.google\.com\/(?:document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]{10,})/,
  ]
  for (const re of patterns) {
    const match = url.match(re)
    if (match?.[1]) return match[1]
  }
  return null
}

export function resolveDriveUrls(rawUrl: string): {
  isDrive: boolean
  fileId: string | null
  previewUrl: string
  downloadUrl: string
} {
  const fileId = extractGoogleDriveId(rawUrl)
  if (!fileId) {
    return {
      isDrive: false,
      fileId: null,
      previewUrl: isSafeHttpUrl(rawUrl) ? rawUrl : '',
      downloadUrl: isSafeHttpUrl(rawUrl) ? rawUrl : '',
    }
  }
  return {
    isDrive: true,
    fileId,
    previewUrl: `https://drive.google.com/file/d/${fileId}/preview`,
    downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
  }
}

export function getResourcePreviewUrl(resource: Resource): string {
  if (resource.storage_provider === 'inline' && resource.inline_data_id) {
    return `/api/files/${resource.inline_data_id}`
  }
  if (resource.preview_url && isSafeHttpUrl(resource.preview_url)) {
    return resource.preview_url
  }
  if (resource.storage_provider === 'gdrive' && resource.storage_key) {
    return `https://drive.google.com/file/d/${resource.storage_key}/preview`
  }
  return resource.download_url && isSafeHttpUrl(resource.download_url) ? resource.download_url : ''
}

export function getResourceDownloadUrl(resource: Resource): string {
  if (resource.storage_provider === 'inline' && resource.inline_data_id) {
    return `/api/files/${resource.inline_data_id}?download=1`
  }
  if (resource.download_url && isSafeHttpUrl(resource.download_url)) {
    return resource.download_url
  }
  if (resource.storage_provider === 'gdrive' && resource.storage_key) {
    return `https://drive.google.com/uc?export=download&id=${resource.storage_key}`
  }
  return resource.preview_url && isSafeHttpUrl(resource.preview_url) ? resource.preview_url : ''
}

export function detectFileTypeFromMimeOrName(mime: string, name: string): FileType {
  const lower = `${mime} ${name}`.toLowerCase()
  if (lower.includes('pdf') || name.toLowerCase().endsWith('.pdf')) return 'PDF'
  if (lower.includes('image/') || /\.(png|jpe?g|webp|gif)$/.test(lower)) return 'IMG'
  if (lower.includes('presentation') || /\.(ppt|pptx)$/.test(lower)) return 'PPT'
  if (lower.includes('markdown') || /\.md$/.test(lower)) return 'MD'
  if (lower.includes('word') || /\.(doc|docx)$/.test(lower)) return 'DOC'
  return 'LINK'
}

export function buildDeepLink(params: { semester?: number | null; subject?: string; category?: string; resource?: number }): string {
  const url = new URL(window.location.href)
  url.search = ''
  if (params.semester) url.searchParams.set('sem', String(params.semester))
  if (params.subject) url.searchParams.set('sub', params.subject)
  if (params.category) url.searchParams.set('cat', params.category)
  if (params.resource) url.searchParams.set('res', String(params.resource))
  return url.toString()
}

export function buildWhatsAppShareUrl(text: string, link: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${text}\n${link}`)}`
}

export function formatRelativeTime(iso: string): string {
  const d = new Date(iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z')
  if (Number.isNaN(d.getTime())) return 'Recently'
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000)
  if (diffSec < 60) return 'Just now'
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}
