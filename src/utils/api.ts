import { MOCK_BOOTSTRAP } from '../data/mockData.ts'
import type {
  BootstrapPayload,
  ResourceReport,
  SubmissionInput,
  TeachMode,
  TeachResponse,
} from '../types.ts'

export async function fetchBootstrap(): Promise<BootstrapPayload> {
  try {
    const res = await fetch('/api/bootstrap', { headers: { Accept: 'application/json' } })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = (await res.json()) as BootstrapPayload
    return { ...data, mode: 'live' }
  } catch {
    return { ...MOCK_BOOTSTRAP, updated_at: new Date().toISOString() }
  }
}

export async function submitResource(input: SubmissionInput): Promise<{
  ok: boolean
  id?: number
  status?: 'pending' | 'published'
  message: string
}> {
  const res = await fetch('/api/submissions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean
    id?: number
    status?: 'pending' | 'published'
    message?: string
    error?: string
  }
  if (!res.ok) {
    throw new Error(data.error || `Upload failed (HTTP ${res.status})`)
  }
  return {
    ok: true,
    id: data.id,
    status: data.status,
    message: data.message || 'Submitted!',
  }
}

export async function requestTeach(params: {
  title: string
  subject?: string
  category?: string
  description?: string
  mode: TeachMode
}): Promise<TeachResponse> {
  try {
    const res = await fetch('/api/teach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return (await res.json()) as TeachResponse
  } catch {
    const title = params.title
    const sub = params.subject ? ` (${params.subject})` : ''
    const templates: Record<TeachMode, string> = {
      explain: `### Study Breakdown — ${title}${sub}\n\n1. **Core Concept:** Start by reading the main definitions and highlighted theorems in **Preview**.\n2. **Worked Pattern:** Copy one solved example step-by-step onto paper — notice which formula connects the given data to the target.\n3. **Exam Tip:** Match this file with the PYQs in the same subject card to spot repeated derivations.\n\n_Deploy with a free Gemini API key (\`wrangler secret put GEMINI_API_KEY\`) for live AI tutoring!_`,
      summary: `### Quick Revision Summary — ${title}${sub}\n\n- Focus on **bold terms, equations, and units**.\n- Write a 5-line mini cheat sheet from memory after closing Preview.\n- Practice the top 2 numericals before moving on.`,
      quiz_5: `### 5 Likely Exam Questions — ${title}${sub}\n\n1. State and explain the core theorem or law behind *${title}*.\n2. Draw a neat labeled diagram explaining how it works.\n3. Compare two key cases or limitations tested in past papers.\n4. Solve a typical exam numerical using this concept.\n5. Give two real-world engineering applications.`,
      flashcards: `### Flashcards — ${title}${sub}\n\n- **Q:** What is the #1 idea in *${title}*?\n  **A:** Open Preview and capture the headline definition in one sentence.\n- **Q:** How do you revise it fast?\n  **A:** Pair it with 2 matching PYQs from the same subject card.`,
      eli5: `### ELI5 — ${title}${sub}\n\nThink of **${title}** like a real-life shortcut: instead of guessing every step, it gives you one clean rulebook to solve the whole problem faster. Once you deploy StudyHub with a free Gemini API key, I'll generate custom real-world analogies for every PDF!`,
    }
    return { mode: params.mode, provider: 'offline-guide', content: templates[params.mode] }
  }
}

export async function reportResource(resourceId: number, reason: string, details: string): Promise<void> {
  const res = await fetch('/api/reports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resource_id: resourceId, reason, details }),
  })
  if (!res.ok) throw new Error('Could not send report')
}

export async function trackDownload(resourceId: number): Promise<void> {
  await fetch(`/api/resources/${resourceId}/download`, { method: 'POST' }).catch(() => undefined)
}

export async function upvoteResource(resourceId: number): Promise<number | null> {
  const res = await fetch(`/api/resources/${resourceId}/upvote`, { method: 'POST' }).catch(() => null)
  if (!res?.ok) return null
  const data = (await res.json()) as { upvotes?: number }
  return typeof data.upvotes === 'number' ? data.upvotes : null
}

export async function adminLogin(password: string): Promise<void> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  })
  const data = (await res.json().catch(() => ({}))) as { error?: string }
  if (!res.ok) throw new Error(data.error || 'Login failed')
}

export async function adminLogout(): Promise<void> {
  await fetch('/api/admin/logout', { method: 'POST' }).catch(() => undefined)
}

export async function adminPatchResource(id: number, payload: Record<string, unknown>): Promise<void> {
  const res = await fetch(`/api/admin/resources/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error('Failed to update resource')
}

export async function adminDeleteResource(id: number): Promise<void> {
  const res = await fetch(`/api/admin/resources/${id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Failed to delete resource')
}

export async function adminCreateSemester(payload: { number: number; title: string }): Promise<void> {
  const res = await fetch('/api/admin/semesters', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error('Failed to create semester')
}

export async function adminCreateSubject(payload: {
  semester_id: number
  code: string
  name: string
  credits?: number
  syllabus_url?: string
  description?: string
}): Promise<void> {
  const res = await fetch('/api/admin/subjects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error('Failed to create subject')
}

export async function adminCreateCategory(payload: {
  slug: string
  label: string
  short_label?: string
  accent_color?: string
}): Promise<void> {
  const res = await fetch('/api/admin/categories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error('Failed to create category')
}

export async function adminFetchReports(): Promise<ResourceReport[]> {
  const res = await fetch('/api/admin/reports')
  if (!res.ok) return []
  const data = (await res.json()) as { reports?: ResourceReport[] }
  return data.reports ?? []
}

export async function adminExportJson(): Promise<unknown> {
  const res = await fetch('/api/admin/export')
  if (!res.ok) throw new Error('Export failed')
  return res.json()
}
