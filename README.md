# StudyHub — Forever-Free Academic Archive (Option B: 100% Zero-Card)

Dark obsidian & amber-gold student study portal for **Notes, PYQs, Question Banks, Assignments, Lab Manuals, Formula Sheets**, and **AI Study Tools** — built to run forever for **$0/month** with **zero credit card required**.

## Included Features
- **Obsidian Gold + Light Paper Mode** responsive UI (mobile-first PWA with `Install as Web App`)
- **Instant `Ctrl+K` Global Search** (plus SQLite **FTS5** full-text search on Cloudflare D1)
- **Semester → Subject → Dynamic Categories** (add any category in `I'm maintainer` mode)
- **Hybrid Zero-Card Storage:**
  - **Google Drive / External Links** (15 GB free per Google account, auto-converts share links to fast `/preview` iframes!)
  - **Direct Compressed Uploads (&le;2 MB)** stored in a separate D1 `inline_files` table with a **500 MB safety cap** (client-side WebP photo compression + **multiple photos → 1 PDF** merger via `pdf-lib`)
- **In-Browser `Preview` Modal** (PDFs, Google Drive embeds, zoomable images, report broken file, copy share link)
- **AI `Teach` Study Drawer** (Explain, Cheat Sheet, 5 Exam Qs, Flashcards, ELI5 — connects to Gemini free tier via `GEMINI_API_KEY`, with built-in offline study guide fallback)
- **`Recently Uploaded` & `Unorganised Uploads` Queue**
- **`I'm maintainer` Studio** (login via `ADMIN_SECRET`, approve/sort pending uploads, pin/delete resources, add Semesters/Subjects/Categories, download JSON backup)
- **Student Toolkit** (100% client-side `localStorage`): Saved Notes, Revision Progress, Attendance Calculator, SGPA Calculator, Pomodoro Focus Timer
- **Weekly Automated GitHub Backup** (`.github/workflows/backup-d1.yml`)

## Local Development
```powershell
npm install
npm run dev
```
The UI automatically runs with clean sample data (`src/data/mockData.ts`) until your Cloudflare D1 database is connected.

## Deploy Forever-Free on Cloudflare (Zero Credit Card!)
1. Sign in to Cloudflare:
   ```powershell
   npx wrangler login
   ```
2. Create your free D1 database (5 GB free, no card):
   ```powershell
   npx wrangler d1 create studyhub-db
   ```
   Copy the returned `database_id`, uncomment the `d1_databases` block in `wrangler.jsonc`, and paste it in.
3. Apply the schema & starter seed data:
   ```powershell
   npx wrangler d1 execute studyhub-db --remote --file=./schema.sql
   npx wrangler d1 execute studyhub-db --remote --file=./seed.sql
   ```
4. Set your secrets (never commit secrets to Git!):
   ```powershell
   npx wrangler secret put ADMIN_SECRET
   # Optional — free Gemini API key from https://aistudio.google.com/
   npx wrangler secret put GEMINI_API_KEY
   # Optional — for weekly GitHub Actions backup
   npx wrangler secret put BACKUP_TOKEN
   ```
5. Build & deploy live:
   ```powershell
   npm run build
   npx wrangler deploy
   ```
