import { Hono, type Context } from 'hono'
import { cors } from 'hono/cors'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import { z } from 'zod'

interface Env {
  DB?: D1Database
  ASSETS?: Fetcher
  ADMIN_SECRET?: string
  GEMINI_API_KEY?: string
  BACKUP_TOKEN?: string
}

const app = new Hono<{ Bindings: Env }>()

const SESSION_COOKIE = 'studyhub_admin'
const MAX_INLINE_BYTES = 2 * 1024 * 1024 // 2 MB per compressed inline file
const INLINE_HARD_CAP_BYTES = 500 * 1024 * 1024 // 500 MB safety guard inside 5 GB D1 free tier
const ALLOWED_INLINE_MIMES = new Set([
  'application/pdf',
  'image/webp',
  'image/jpeg',
  'image/png',
  'image/gif',
  'text/markdown',
  'text/plain',
])

app.use(
  '/api/*',
  cors({
    origin: (origin) => origin || '*',
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization', 'X-Backup-Token'],
    credentials: true,
  })
)

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder()
  const ab = enc.encode(a)
  const bb = enc.encode(b)
  if (ab.length !== bb.length) return false
  let diff = 0
  for (let i = 0; i < ab.length; i++) diff |= ab[i] ^ bb[i]
  return diff === 0
}

async function hmacSign(payload: string, secret: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload))
  return btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

async function createAdminToken(secret: string): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7 // 7 days
  const payload = `admin.${exp}`
  const sig = await hmacSign(payload, secret)
  return `${payload}.${sig}`
}

async function isAdmin(c: Context<{ Bindings: Env }>): Promise<boolean> {
  const secret = c.env.ADMIN_SECRET
  if (!secret || secret.length < 6) return false

  const authHeader = c.req.header('Authorization')
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim()
    if (timingSafeEqual(token, secret)) return true
  }

  const cookie = getCookie(c, SESSION_COOKIE)
  if (!cookie) return false
  const parts = cookie.split('.')
  if (parts.length !== 3 || parts[0] !== 'admin') return false
  const exp = Number(parts[1])
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false
  const expected = await hmacSign(`admin.${parts[1]}`, secret)
  return timingSafeEqual(parts[2], expected)
}

function isSafeUrl(raw: string): boolean {
  if (!raw) return true
  if (raw.startsWith('/api/files/')) return true
  try {
    const u = new URL(raw)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

function extractDriveId(raw: string): string | null {
  if (!raw) return null
  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{10,})/,
    /drive\.google\.com\/open\?id=([a-zA-Z0-9_-]{10,})/,
    /drive\.google\.com\/uc\?(?:.*&)?id=([a-zA-Z0-9_-]{10,})/,
    /docs\.google\.com\/(?:document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]{10,})/,
  ]
  for (const re of patterns) {
    const m = raw.match(re)
    if (m?.[1]) return m[1]
  }
  return null
}

function sanitizeFtsQuery(raw: string): string {
  const tokens = raw
    .trim()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2)
    .slice(0, 6)
  return tokens.map((t) => `"${t}"*`).join(' AND ')
}

function base64ToUint8Array(b64: string): Uint8Array {
  const clean = b64.includes(',') ? b64.split(',')[1] : b64
  const binary = atob(clean)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

const ResourceSelectSQL = `
  SELECT r.*,
         s.code AS subject_code,
         s.name AS subject_name,
         c.slug AS category_slug,
         c.label AS category_label,
         sem.title AS semester_title
  FROM resources r
  LEFT JOIN subjects s ON r.subject_id = s.id
  LEFT JOIN categories c ON r.category_id = c.id
  LEFT JOIN semesters sem ON r.semester_id = sem.id
`

// ---------- Health ----------
app.get('/api/health', (c) => {
  return c.json({
    ok: true,
    db_connected: Boolean(c.env.DB),
    admin_configured: Boolean(c.env.ADMIN_SECRET && c.env.ADMIN_SECRET.length >= 6),
    ai_configured: Boolean(c.env.GEMINI_API_KEY),
    time: new Date().toISOString(),
  })
})

// ---------- Bootstrap ----------
app.get('/api/bootstrap', async (c) => {
  if (!c.env.DB) {
    return c.json({ error: 'Database binding (DB) not attached yet. Running in mock mode.' }, 503)
  }

  const db = c.env.DB
  const [settingsRes, deptRes, semRes, catRes, subRes, resRes, pendingRes, contribRes, statsRes] =
    await db.batch([
      db.prepare('SELECT key, value FROM site_settings'),
      db.prepare('SELECT * FROM departments ORDER BY sort_order, id'),
      db.prepare('SELECT * FROM semesters WHERE is_active = 1 ORDER BY sort_order, number'),
      db.prepare('SELECT * FROM categories ORDER BY sort_order, id'),
      db.prepare('SELECT * FROM subjects ORDER BY sort_order, code'),
      db.prepare(`${ResourceSelectSQL} WHERE r.status = 'published' ORDER BY r.is_pinned DESC, r.created_at DESC LIMIT 500`),
      db.prepare(`${ResourceSelectSQL} WHERE r.status = 'pending' OR r.is_organised = 0 ORDER BY r.created_at DESC LIMIT 50`),
      db.prepare('SELECT * FROM contributors WHERE is_featured = 1 ORDER BY contributions_count DESC, id ASC LIMIT 20'),
      db.prepare('SELECT inline_bytes_used, inline_hard_cap_bytes, external_links_count FROM storage_stats WHERE id = 1'),
    ])

  const settings: Record<string, string> = {}
  for (const row of (settingsRes.results ?? []) as Array<{ key: string; value: string }>) {
    settings[row.key] = row.value
  }

  c.header('Cache-Control', 'public, max-age=15, stale-while-revalidate=60')
  return c.json({
    mode: 'live',
    settings: {
      portal_name: settings.portal_name ?? 'StudyHub',
      college_name: settings.college_name ?? 'Open Student Archive',
      department_badge: settings.department_badge ?? 'BY STUDENTS, FOR STUDENTS · OPEN ACADEMIC ARCHIVE',
      hero_title: settings.hero_title ?? 'Your academics, all in one place.',
      hero_subtitle: settings.hero_subtitle ?? 'Notes, PYQs, questions & AI study tools.',
      creator_line: settings.creator_line ?? 'Built by StudyHub Maintainers.',
      disclaimer: settings.disclaimer ?? 'Unofficial student-run academic archive.',
      student_portal_url: settings.student_portal_url ?? 'https://github.com/RAJ-7908/StudyHub',
      syllabus_url: settings.syllabus_url ?? '#syllabus',
    },
    departments: deptRes.results ?? [],
    semesters: semRes.results ?? [],
    categories: catRes.results ?? [],
    subjects: subRes.results ?? [],
    resources: resRes.results ?? [],
    pending_resources: pendingRes.results ?? [],
    contributors: contribRes.results ?? [],
    storage_stats: (statsRes.results?.[0] as Record<string, number> | undefined) ?? {
      inline_bytes_used: 0,
      inline_hard_cap_bytes: INLINE_HARD_CAP_BYTES,
      external_links_count: 0,
    },
    updated_at: new Date().toISOString(),
  })
})

// ---------- Search & Filter Resources ----------
app.get('/api/resources', async (c) => {
  if (!c.env.DB) return c.json({ error: 'DB not configured' }, 503)
  const db = c.env.DB
  const q = c.req.query('q')?.trim() ?? ''
  const semester = c.req.query('semester')
  const subject = c.req.query('subject')
  const category = c.req.query('category')
  const year = c.req.query('year')
  const examType = c.req.query('exam_type')
  const limit = Math.min(Math.max(Number(c.req.query('limit') ?? 100), 1), 200)
  const offset = Math.max(Number(c.req.query('offset') ?? 0), 0)

  const where: string[] = ["r.status = 'published'"]
  const params: unknown[] = []

  if (semester) {
    where.push('r.semester_id = ?')
    params.push(Number(semester))
  }
  if (subject) {
    where.push('(s.code = ? OR r.subject_id = ?)')
    params.push(subject, Number(subject) || -1)
  }
  if (category) {
    where.push('(c.slug = ? OR r.category_id = ?)')
    params.push(category, Number(category) || -1)
  }
  if (year) {
    where.push('r.exam_year = ?')
    params.push(year)
  }
  if (examType) {
    where.push('r.exam_type = ?')
    params.push(examType)
  }

  let sql = `${ResourceSelectSQL}`
  if (q) {
    const ftsQuery = sanitizeFtsQuery(q)
    if (ftsQuery) {
      sql += ` JOIN resources_fts fts ON fts.rowid = r.id `
      where.push('(resources_fts MATCH ? OR s.code LIKE ? OR s.name LIKE ?)')
      params.push(ftsQuery, `%${q}%`, `%${q}%`)
    } else {
      where.push('(r.title LIKE ? OR r.description LIKE ? OR s.code LIKE ?)')
      params.push(`%${q}%`, `%${q}%`, `%${q}%`)
    }
  }

  sql += ` WHERE ${where.join(' AND ')} ORDER BY r.is_pinned DESC, r.created_at DESC LIMIT ? OFFSET ?`
  params.push(limit, offset)

  const result = await db.prepare(sql).bind(...params).all()
  return c.json({ resources: result.results ?? [] })
})

// ---------- Serve Small Compressed Inline Files ----------
app.get('/api/files/:id', async (c) => {
  if (!c.env.DB) return c.text('DB not configured', 503)
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id) || id <= 0) return c.text('Invalid file ID', 400)

  const row = await c.env.DB
    .prepare('SELECT mime_type, file_name, data_base64 FROM inline_files WHERE id = ?')
    .bind(id)
    .first<{ mime_type: string; file_name: string; data_base64: string }>()

  if (!row) return c.text('File not found', 404)
  const bytes = base64ToUint8Array(row.data_base64)
  const isDownload = c.req.query('download') === '1'
  const safeName = row.file_name.replace(/[^a-zA-Z0-9._-]/g, '_')

  return new Response(bytes as BodyInit, {
    headers: {
      'Content-Type': ALLOWED_INLINE_MIMES.has(row.mime_type) ? row.mime_type : 'application/octet-stream',
      'Content-Disposition': `${isDownload ? 'attachment' : 'inline'}; filename="${safeName}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=604800, immutable',
    },
  })
})

// ---------- Download Counter & Upvote ----------
app.post('/api/resources/:id/download', async (c) => {
  if (!c.env.DB) return c.json({ ok: true })
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid ID' }, 400)
  await c.env.DB.prepare('UPDATE resources SET downloads = downloads + 1 WHERE id = ?').bind(id).run()
  return c.json({ ok: true })
})

app.post('/api/resources/:id/upvote', async (c) => {
  if (!c.env.DB) return c.json({ ok: true })
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid ID' }, 400)
  await c.env.DB.prepare('UPDATE resources SET upvotes = upvotes + 1 WHERE id = ?').bind(id).run()
  const row = await c.env.DB.prepare('SELECT upvotes FROM resources WHERE id = ?').bind(id).first<{ upvotes: number }>()
  return c.json({ ok: true, upvotes: row?.upvotes ?? 0 })
})

// ---------- Public Upload Submission (Queue to Unorganised/Pending) ----------
const submissionSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(1000).optional().default(''),
  subject_id: z.number().int().positive().nullable().optional().default(null),
  category_id: z.number().int().positive().nullable().optional().default(null),
  semester_id: z.number().int().positive().nullable().optional().default(null),
  exam_type: z.string().trim().max(32).optional().default(''),
  exam_year: z.string().trim().max(24).optional().default(''),
  teacher_name: z.string().trim().max(80).optional().default(''),
  tags: z.array(z.string().trim().min(1).max(32)).max(10).optional().default([]),
  file_type: z.enum(['PDF', 'IMG', 'DOC', 'PPT', 'MD', 'LINK']).default('PDF'),
  mime_type: z.string().trim().max(100).optional().default('application/pdf'),
  file_size_bytes: z.number().int().min(0).max(500 * 1024 * 1024).optional().default(0),
  page_count: z.number().int().min(0).max(2000).optional().default(0),
  storage_provider: z.enum(['gdrive', 'external', 'inline', 'b2', 'r2']).default('gdrive'),
  raw_url: z.string().trim().max(1000).optional().default(''),
  uploader_name: z.string().trim().min(1).max(60).optional().default('Student Contributor'),
  inline_file_name: z.string().trim().max(120).optional(),
  inline_data_base64: z.string().max(3_200_000).optional(),
})

app.post('/api/submissions', async (c) => {
  if (!c.env.DB) return c.json({ error: 'Database not attached yet.' }, 503)
  const body = await c.req.json().catch(() => null)
  const parsed = submissionSchema.safeParse(body)
  if (!parsed.success) {
    return c.json({ error: 'Invalid submission fields', details: parsed.error.flatten() }, 400)
  }

  const data = parsed.data
  const db = c.env.DB
  const adminSession = await isAdmin(c)

  let storageProvider = data.storage_provider
  let storageKey = ''
  let previewUrl = ''
  let downloadUrl = ''
  let inlineDataId: number | null = null
  let sizeBytes = data.file_size_bytes

  if (data.storage_provider === 'inline') {
    if (!data.inline_data_base64 || !ALLOWED_INLINE_MIMES.has(data.mime_type)) {
      return c.json({ error: 'Unsupported file type for direct storage. Use Google Drive link instead.' }, 400)
    }
    const approxBytes = Math.ceil((data.inline_data_base64.length * 3) / 4)
    if (approxBytes > MAX_INLINE_BYTES) {
      return c.json({ error: 'Direct file exceeds 2 MB compressed limit. Upload to Google Drive and paste the link.' }, 413)
    }
    const stats = await db
      .prepare('SELECT inline_bytes_used, inline_hard_cap_bytes FROM storage_stats WHERE id = 1')
      .first<{ inline_bytes_used: number; inline_hard_cap_bytes: number }>()
    if ((stats?.inline_bytes_used ?? 0) + approxBytes > (stats?.inline_hard_cap_bytes ?? INLINE_HARD_CAP_BYTES)) {
      return c.json({ error: 'Direct free quota reached (500 MB safety cap). Please paste a Google Drive link.' }, 507)
    }
    const fileName = (data.inline_file_name || data.title).replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100)
    const insertFile = await db
      .prepare('INSERT INTO inline_files (mime_type, file_name, size_bytes, data_base64) VALUES (?, ?, ?, ?)')
      .bind(data.mime_type, fileName, approxBytes, data.inline_data_base64)
      .run()
    inlineDataId = Number(insertFile.meta.last_row_id)
    sizeBytes = approxBytes
    previewUrl = `/api/files/${inlineDataId}`
    downloadUrl = `/api/files/${inlineDataId}?download=1`
    await db
      .prepare("UPDATE storage_stats SET inline_bytes_used = inline_bytes_used + ?, updated_at = datetime('now') WHERE id = 1")
      .bind(approxBytes)
      .run()
  } else {
    if (!data.raw_url || !isSafeUrl(data.raw_url)) {
      return c.json({ error: 'Please provide a valid https:// file or Google Drive link.' }, 400)
    }
    const driveId = extractDriveId(data.raw_url)
    if (driveId) {
      storageProvider = 'gdrive'
      storageKey = driveId
      previewUrl = `https://drive.google.com/file/d/${driveId}/preview`
      downloadUrl = `https://drive.google.com/uc?export=download&id=${driveId}`
    } else {
      storageProvider = 'external'
      previewUrl = data.raw_url
      downloadUrl = data.raw_url
    }
    await db
      .prepare("UPDATE storage_stats SET external_links_count = external_links_count + 1, updated_at = datetime('now') WHERE id = 1")
      .run()
  }

  const isOrganised = data.subject_id && data.category_id && data.semester_id ? 1 : 0
  const status = adminSession && isOrganised ? 'published' : 'pending'

  const inserted = await db
    .prepare(
      `INSERT INTO resources (
        title, description, subject_id, category_id, semester_id,
        exam_type, exam_year, teacher_name, tags_json, file_type, mime_type,
        file_size_bytes, page_count, storage_provider, storage_key,
        preview_url, download_url, inline_data_id, status, is_organised, uploader_name
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      data.title,
      data.description,
      data.subject_id,
      data.category_id,
      data.semester_id,
      data.exam_type,
      data.exam_year,
      data.teacher_name,
      JSON.stringify(data.tags),
      data.file_type,
      data.mime_type,
      sizeBytes,
      data.page_count,
      storageProvider,
      storageKey,
      previewUrl,
      downloadUrl,
      inlineDataId,
      status,
      isOrganised,
      data.uploader_name
    )
    .run()

  return c.json(
    {
      ok: true,
      id: Number(inserted.meta.last_row_id),
      status,
      is_organised: Boolean(isOrganised),
      message:
        status === 'published'
          ? 'Published live to StudyHub!'
          : 'Submitted! It now appears in Unorganised Uploads awaiting maintainer review.',
    },
    201
  )
})

// ---------- Report Broken / Wrong Resource ----------
app.post('/api/reports', async (c) => {
  if (!c.env.DB) return c.json({ error: 'DB not configured' }, 503)
  const schema = z.object({
    resource_id: z.number().int().positive(),
    reason: z.string().trim().min(3).max(80),
    details: z.string().trim().max(500).optional().default(''),
  })
  const parsed = schema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) return c.json({ error: 'Invalid report payload' }, 400)
  await c.env.DB
    .prepare('INSERT INTO reports (resource_id, reason, details) VALUES (?, ?, ?)')
    .bind(parsed.data.resource_id, parsed.data.reason, parsed.data.details)
    .run()
  return c.json({ ok: true })
})

// ---------- AI Teach Study Tutor (Gemini Free Tier Proxy) ----------
const teachSchema = z.object({
  title: z.string().trim().min(2).max(200),
  subject: z.string().trim().max(120).optional().default(''),
  category: z.string().trim().max(60).optional().default(''),
  description: z.string().trim().max(800).optional().default(''),
  mode: z.enum(['explain', 'summary', 'quiz_5', 'flashcards', 'eli5']).default('explain'),
})

function buildOfflineStudyGuide(input: z.infer<typeof teachSchema>): string {
  const topic = `${input.title}${input.subject ? ` (${input.subject})` : ''}`
  if (input.mode === 'quiz_5') {
    return [
      `### 5 Quick Exam Practice Questions — ${topic}`,
      `1. Define the core principle behind **${input.title}** and state its key assumptions.`,
      `2. Draw and label the standard diagram or workflow used in **${input.subject || 'this topic'}**.`,
      `3. Differentiate between the two main cases or theorems commonly tested from **${input.title}**.`,
      `4. Solve or outline a step-by-step numerical/example applying this concept.`,
      `5. Mention two real-world engineering applications and common exam mistakes to avoid.`,
      `\n_Connect a free \`GEMINI_API_KEY\` in Cloudflare secrets (\`npx wrangler secret put GEMINI_API_KEY\`) to unlock live AI explanations & answers!_`,
    ].join('\n\n')
  }
  if (input.mode === 'flashcards') {
    return [
      `### Study Flashcards — ${topic}`,
      `- **Q:** What is the core goal of *${input.title}*?\n  **A:** Review the definitions & first formula block in the preview PDF.`,
      `- **Q:** Which exam section does this appear in most often?\n  **A:** Check matching PYQs in the same subject card for repeat patterns.`,
      `- **Q:** Quick memory anchor?\n  **A:** Summarize each sub-heading in one line on paper before sleeping.`,
      `\n_Tip: Add your free Gemini API key via \`npx wrangler secret put GEMINI_API_KEY\` for custom AI-generated flashcards._`,
    ].join('\n\n')
  }
  return [
    `### Structured Study Guide — ${topic}`,
    input.description ? `**Overview:** ${input.description}` : '**Overview:** Open Preview to scan headings and diagrams first.',
    '**Fast 3-Pass Study Plan:**\n- **Pass 1 (5 min):** Skim headings, formulas, and bold terms.\n- **Pass 2 (15 min):** Re-derive 1 key proof or solved example without peeking.\n- **Pass 3 (10 min):** Open a matching PYQ from this subject and solve 2 past questions.',
    '_Live AI tutor mode activates automatically once you add a free Google AI Studio key as `GEMINI_API_KEY` on Cloudflare._',
  ].join('\n\n')
}

app.post('/api/teach', async (c) => {
  const parsed = teachSchema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) return c.json({ error: 'Invalid teach request' }, 400)
  const input = parsed.data

  if (!c.env.GEMINI_API_KEY) {
    return c.json({
      mode: input.mode,
      provider: 'offline-guide',
      content: buildOfflineStudyGuide(input),
    })
  }

  const modeInstructions: Record<typeof input.mode, string> = {
    explain: 'Explain the core concepts clearly like a helpful senior engineering tutor with bullet points, key formulas, and exam tips.',
    summary: 'Write a crisp, high-yield last-minute revision cheat sheet with key definitions, formulas, and takeaways.',
    quiz_5: 'Generate 5 likely university exam questions (mix of conceptual + numerical) with concise answer hints below each.',
    flashcards: 'Generate 6 compact Q&A flashcards formatted as bold **Q:** and **A:** pairs for rapid exam memorization.',
    eli5: 'Explain this topic in super simple everyday language with a memorable real-life analogy, then connect back to the formal term.',
  }

  const prompt = [
    `Resource title: ${input.title}`,
    input.subject ? `Subject: ${input.subject}` : '',
    input.category ? `Category: ${input.category}` : '',
    input.description ? `Notes context: ${input.description}` : '',
    `Task: ${modeInstructions[input.mode]}`,
    'Keep it concise, accurate, structured in clean Markdown, and directly helpful for college exam preparation.',
  ]
    .filter(Boolean)
    .join('\n')

  try {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': c.env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 1024 },
        }),
      }
    )

    if (!resp.ok) {
      return c.json({
        mode: input.mode,
        provider: 'offline-guide',
        content: buildOfflineStudyGuide(input),
      })
    }

    const json = (await resp.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
    }
    const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
    if (!text) {
      return c.json({
        mode: input.mode,
        provider: 'offline-guide',
        content: buildOfflineStudyGuide(input),
      })
    }
    return c.json({ mode: input.mode, provider: 'gemini', model: 'gemini-2.5-flash', content: text })
  } catch {
    return c.json({
      mode: input.mode,
      provider: 'offline-guide',
      content: buildOfflineStudyGuide(input),
    })
  }
})

// ---------- Maintainer Auth ----------
app.post('/api/admin/login', async (c) => {
  const secret = c.env.ADMIN_SECRET
  if (!secret || secret.length < 6) {
    return c.json(
      { error: 'ADMIN_SECRET not set. Run: npx wrangler secret put ADMIN_SECRET' },
      503
    )
  }
  const body = (await c.req.json().catch(() => null)) as { password?: string } | null
  const password = body?.password ?? ''
  if (!password || !timingSafeEqual(password, secret)) {
    return c.json({ error: 'Invalid maintainer passphrase.' }, 401)
  }
  const token = await createAdminToken(secret)
  const isHttps = c.req.url.startsWith('https://')
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'Lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  })
  return c.json({ ok: true })
})

app.post('/api/admin/logout', (c) => {
  deleteCookie(c, SESSION_COOKIE, { path: '/' })
  return c.json({ ok: true })
})

app.get('/api/admin/me', async (c) => {
  return c.json({ authenticated: await isAdmin(c) })
})

// ---------- Protected Maintainer CRUD ----------
app.patch('/api/admin/resources/:id', async (c) => {
  if (!(await isAdmin(c))) return c.json({ error: 'Unauthorized' }, 401)
  if (!c.env.DB) return c.json({ error: 'DB not configured' }, 503)

  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid ID' }, 400)

  const schema = z.object({
    title: z.string().trim().min(2).max(160).optional(),
    description: z.string().trim().max(1000).optional(),
    subject_id: z.number().int().positive().nullable().optional(),
    category_id: z.number().int().positive().nullable().optional(),
    semester_id: z.number().int().positive().nullable().optional(),
    exam_type: z.string().trim().max(32).optional(),
    exam_year: z.string().trim().max(24).optional(),
    teacher_name: z.string().trim().max(80).optional(),
    status: z.enum(['pending', 'published', 'archived']).optional(),
    is_pinned: z.number().int().min(0).max(1).optional(),
    is_organised: z.number().int().min(0).max(1).optional(),
    raw_url: z.string().trim().max(1000).optional(),
  })

  const parsed = schema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) return c.json({ error: 'Invalid update payload' }, 400)
  const d = parsed.data

  const sets: string[] = ["updated_at = datetime('now')"]
  const vals: unknown[] = []

  const add = (col: string, val: unknown) => {
    if (val !== undefined) {
      sets.push(`${col} = ?`)
      vals.push(val)
    }
  }
  add('title', d.title)
  add('description', d.description)
  add('subject_id', d.subject_id)
  add('category_id', d.category_id)
  add('semester_id', d.semester_id)
  add('exam_type', d.exam_type)
  add('exam_year', d.exam_year)
  add('teacher_name', d.teacher_name)
  add('status', d.status)
  add('is_pinned', d.is_pinned)
  add('is_organised', d.is_organised)

  if (d.raw_url !== undefined) {
    if (!isSafeUrl(d.raw_url)) return c.json({ error: 'Invalid URL' }, 400)
    const driveId = extractDriveId(d.raw_url)
    if (driveId) {
      add('storage_provider', 'gdrive')
      add('storage_key', driveId)
      add('preview_url', `https://drive.google.com/file/d/${driveId}/preview`)
      add('download_url', `https://drive.google.com/uc?export=download&id=${driveId}`)
    } else {
      add('storage_provider', 'external')
      add('preview_url', d.raw_url)
      add('download_url', d.raw_url)
    }
  }

  vals.push(id)
  await c.env.DB.prepare(`UPDATE resources SET ${sets.join(', ')} WHERE id = ?`).bind(...vals).run()
  return c.json({ ok: true })
})

app.delete('/api/admin/resources/:id', async (c) => {
  if (!(await isAdmin(c))) return c.json({ error: 'Unauthorized' }, 401)
  if (!c.env.DB) return c.json({ error: 'DB not configured' }, 503)

  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id) || id <= 0) return c.json({ error: 'Invalid ID' }, 400)

  const existing = await c.env.DB
    .prepare('SELECT inline_data_id, file_size_bytes FROM resources WHERE id = ?')
    .bind(id)
    .first<{ inline_data_id: number | null; file_size_bytes: number }>()

  if (existing?.inline_data_id) {
    await c.env.DB.prepare('DELETE FROM inline_files WHERE id = ?').bind(existing.inline_data_id).run()
    await c.env.DB
      .prepare('UPDATE storage_stats SET inline_bytes_used = MAX(0, inline_bytes_used - ?) WHERE id = 1')
      .bind(existing.file_size_bytes)
      .run()
  }
  await c.env.DB.prepare('DELETE FROM resources WHERE id = ?').bind(id).run()
  return c.json({ ok: true })
})

app.post('/api/admin/semesters', async (c) => {
  if (!(await isAdmin(c))) return c.json({ error: 'Unauthorized' }, 401)
  if (!c.env.DB) return c.json({ error: 'DB not configured' }, 503)
  const schema = z.object({
    number: z.number().int().min(1).max(16),
    title: z.string().trim().min(2).max(60),
    department_id: z.number().int().positive().nullable().optional().default(1),
  })
  const parsed = schema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) return c.json({ error: 'Invalid semester' }, 400)
  const res = await c.env.DB
    .prepare('INSERT INTO semesters (department_id, number, title, sort_order) VALUES (?, ?, ?, ?)')
    .bind(parsed.data.department_id, parsed.data.number, parsed.data.title, parsed.data.number)
    .run()
  return c.json({ ok: true, id: Number(res.meta.last_row_id) }, 201)
})

app.post('/api/admin/subjects', async (c) => {
  if (!(await isAdmin(c))) return c.json({ error: 'Unauthorized' }, 401)
  if (!c.env.DB) return c.json({ error: 'DB not configured' }, 503)
  const schema = z.object({
    semester_id: z.number().int().positive(),
    code: z.string().trim().min(2).max(24),
    name: z.string().trim().min(2).max(120),
    credits: z.number().int().min(0).max(12).optional().default(3),
    syllabus_url: z.string().trim().max(500).optional().default(''),
    description: z.string().trim().max(500).optional().default(''),
  })
  const parsed = schema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) return c.json({ error: 'Invalid subject' }, 400)
  const d = parsed.data
  const res = await c.env.DB
    .prepare('INSERT INTO subjects (semester_id, department_id, code, name, credits, syllabus_url, description) VALUES (?, 1, ?, ?, ?, ?, ?)')
    .bind(d.semester_id, d.code.toUpperCase(), d.name, d.credits, isSafeUrl(d.syllabus_url) ? d.syllabus_url : '', d.description)
    .run()
  return c.json({ ok: true, id: Number(res.meta.last_row_id) }, 201)
})

app.post('/api/admin/categories', async (c) => {
  if (!(await isAdmin(c))) return c.json({ error: 'Unauthorized' }, 401)
  if (!c.env.DB) return c.json({ error: 'DB not configured' }, 503)
  const schema = z.object({
    slug: z.string().trim().min(2).max(32).regex(/^[a-z0-9-]+$/),
    label: z.string().trim().min(2).max(40),
    short_label: z.string().trim().max(20).optional().default(''),
    accent_color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional().default('#f5c542'),
  })
  const parsed = schema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) return c.json({ error: 'Invalid category' }, 400)
  const d = parsed.data
  const res = await c.env.DB
    .prepare('INSERT INTO categories (slug, label, short_label, accent_color, sort_order) VALUES (?, ?, ?, ?, 99)')
    .bind(d.slug, d.label, d.short_label || d.label, d.accent_color)
    .run()
  return c.json({ ok: true, id: Number(res.meta.last_row_id) }, 201)
})

app.get('/api/admin/reports', async (c) => {
  if (!(await isAdmin(c))) return c.json({ error: 'Unauthorized' }, 401)
  if (!c.env.DB) return c.json({ reports: [] })
  const res = await c.env.DB
    .prepare(`SELECT rep.*, r.title AS resource_title FROM reports rep LEFT JOIN resources r ON rep.resource_id = r.id ORDER BY rep.created_at DESC LIMIT 100`)
    .all()
  return c.json({ reports: res.results ?? [] })
})

app.get('/api/admin/export', async (c) => {
  const backupHeader = c.req.header('X-Backup-Token')
  const backupAllowed =
    Boolean(c.env.BACKUP_TOKEN && backupHeader && timingSafeEqual(backupHeader, c.env.BACKUP_TOKEN))
  if (!backupAllowed && !(await isAdmin(c))) {
    return c.json({ error: 'Unauthorized' }, 401)
  }
  if (!c.env.DB) return c.json({ error: 'DB not configured' }, 503)

  const db = c.env.DB
  const [departments, semesters, categories, subjects, resources, contributors, settings] =
    await db.batch([
      db.prepare('SELECT * FROM departments'),
      db.prepare('SELECT * FROM semesters'),
      db.prepare('SELECT * FROM categories'),
      db.prepare('SELECT * FROM subjects'),
      db.prepare('SELECT * FROM resources'),
      db.prepare('SELECT * FROM contributors'),
      db.prepare('SELECT * FROM site_settings'),
    ])

  return c.json({
    exported_at: new Date().toISOString(),
    departments: departments.results ?? [],
    semesters: semesters.results ?? [],
    categories: categories.results ?? [],
    subjects: subjects.results ?? [],
    resources: resources.results ?? [],
    contributors: contributors.results ?? [],
    settings: settings.results ?? [],
  })
})

// Fallback: serve static SPA assets via Cloudflare Static Assets binding
app.all('*', async (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw)
  }
  return c.json({ error: 'Not found' }, 404)
})

export default app
