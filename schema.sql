-- StudyHub D1 Schema (SQLite + FTS5) — 100% Zero-Card Option B Ready
-- Apply locally:  npx wrangler d1 execute studyhub-db --local --file=./schema.sql
-- Apply remotely: npx wrangler d1 execute studyhub-db --remote --file=./schema.sql

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS departments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS semesters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
  number INTEGER NOT NULL,
  title TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(department_id, number)
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  short_label TEXT NOT NULL DEFAULT '',
  icon TEXT NOT NULL DEFAULT 'file-text',
  accent_color TEXT NOT NULL DEFAULT '#f5c542',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS subjects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  semester_id INTEGER NOT NULL REFERENCES semesters(id) ON DELETE CASCADE,
  department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  credits INTEGER DEFAULT 3,
  syllabus_url TEXT DEFAULT '',
  description TEXT DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS resources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  semester_id INTEGER REFERENCES semesters(id) ON DELETE SET NULL,
  exam_type TEXT NOT NULL DEFAULT '',        -- '', 'MidSem', 'EndSem', 'Quiz', 'Lab'
  exam_year TEXT NOT NULL DEFAULT '',        -- e.g. '2025-2026'
  teacher_name TEXT NOT NULL DEFAULT '',
  tags_json TEXT NOT NULL DEFAULT '[]',      -- JSON array of short search tags
  file_type TEXT NOT NULL DEFAULT 'PDF',     -- 'PDF', 'IMG', 'DOC', 'PPT', 'MD', 'LINK'
  mime_type TEXT NOT NULL DEFAULT 'application/pdf',
  file_size_bytes INTEGER NOT NULL DEFAULT 0,
  page_count INTEGER NOT NULL DEFAULT 0,
  storage_provider TEXT NOT NULL DEFAULT 'gdrive'
    CHECK (storage_provider IN ('gdrive', 'external', 'inline', 'b2', 'r2')),
  storage_key TEXT NOT NULL DEFAULT '',      -- Google Drive FILE_ID or bucket key
  preview_url TEXT NOT NULL DEFAULT '',      -- Embed/preview URL (https://...)
  download_url TEXT NOT NULL DEFAULT '',     -- Direct download URL (https://...)
  inline_data_id INTEGER DEFAULT NULL,       -- Optional FK for small compressed inline files
  status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('pending', 'published', 'archived')),
  is_pinned INTEGER NOT NULL DEFAULT 0,
  is_organised INTEGER NOT NULL DEFAULT 1,
  uploader_name TEXT NOT NULL DEFAULT 'Anonymous',
  downloads INTEGER NOT NULL DEFAULT 0,
  upvotes INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Separate blob table so normal SELECT queries never scan large binary payloads
CREATE TABLE IF NOT EXISTS inline_files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mime_type TEXT NOT NULL,
  file_name TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  data_base64 TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contributors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  roll_no TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'Contributor',
  contributions_count INTEGER NOT NULL DEFAULT 1,
  avatar_url TEXT NOT NULL DEFAULT '',
  social_url TEXT NOT NULL DEFAULT '',
  is_featured INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  resource_id INTEGER NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'resolved', 'dismissed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Single-row storage quota guard (protects D1 inline cap & optional future R2 cap)
CREATE TABLE IF NOT EXISTS storage_stats (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  inline_bytes_used INTEGER NOT NULL DEFAULT 0,
  inline_hard_cap_bytes INTEGER NOT NULL DEFAULT 524288000,  -- 500 MB safety cap inside 5 GB D1 free
  external_links_count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO storage_stats (id, inline_bytes_used, inline_hard_cap_bytes, external_links_count)
VALUES (1, 0, 524288000, 0);

-- Performance indexes to stay well within D1 5M rows read/day free tier
CREATE INDEX IF NOT EXISTS idx_resources_status_created ON resources(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_resources_semester ON resources(semester_id, status);
CREATE INDEX IF NOT EXISTS idx_resources_subject_cat ON resources(subject_id, category_id, status);
CREATE INDEX IF NOT EXISTS idx_resources_organised ON resources(is_organised, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_subjects_semester ON subjects(semester_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status, created_at DESC);

-- Full-text search index (SQLite FTS5)
CREATE VIRTUAL TABLE IF NOT EXISTS resources_fts USING fts5(
  title,
  description,
  teacher_name,
  exam_year,
  exam_type,
  tags_json,
  content='resources',
  content_rowid='id',
  tokenize='unicode61 remove_diacritics 2'
);

CREATE TRIGGER IF NOT EXISTS resources_ai AFTER INSERT ON resources BEGIN
  INSERT INTO resources_fts(rowid, title, description, teacher_name, exam_year, exam_type, tags_json)
  VALUES (new.id, new.title, new.description, new.teacher_name, new.exam_year, new.exam_type, new.tags_json);
END;

CREATE TRIGGER IF NOT EXISTS resources_ad AFTER DELETE ON resources BEGIN
  INSERT INTO resources_fts(resources_fts, rowid, title, description, teacher_name, exam_year, exam_type, tags_json)
  VALUES ('delete', old.id, old.title, old.description, old.teacher_name, old.exam_year, old.exam_type, old.tags_json);
END;

CREATE TRIGGER IF NOT EXISTS resources_au AFTER UPDATE ON resources BEGIN
  INSERT INTO resources_fts(resources_fts, rowid, title, description, teacher_name, exam_year, exam_type, tags_json)
  VALUES ('delete', old.id, old.title, old.description, old.teacher_name, old.exam_year, old.exam_type, old.tags_json);
  INSERT INTO resources_fts(rowid, title, description, teacher_name, exam_year, exam_type, tags_json)
  VALUES (new.id, new.title, new.description, new.teacher_name, new.exam_year, new.exam_type, new.tags_json);
END;
