-- StudyHub Initial Seed Data (clean starter — no sample rows, fully editable in Maintainer mode)

INSERT OR IGNORE INTO site_settings (key, value) VALUES
  ('portal_name', 'StudyHub'),
  ('college_name', 'University Institute'),
  ('department_badge', 'BY STUDENTS, FOR STUDENTS · OPEN ACADEMIC ARCHIVE'),
  ('hero_title', 'Your academics, all in one place.'),
  ('hero_subtitle', 'Notes, PYQs, questions, lab manuals & AI study tools — preview PDFs fast before downloading.'),
  ('creator_line', 'Built with ☕, late-night caffeine & clean engineering by StudyHub Maintainers.'),
  ('disclaimer', 'Unofficial student-run academic archive — always verify exam syllabi with your department.'),
  ('student_portal_url', ''),
  ('syllabus_url', '#syllabus');

INSERT OR IGNORE INTO departments (id, slug, code, name, description, sort_order) VALUES
  (1, 'cse', 'CSE', 'Computer Science & Engineering', 'Core CS, Mathematics, Physics & Engineering Sciences', 1),
  (2, 'ece', 'ECE', 'Electronics & Communication', 'Circuits, Signals, Embedded & Communications', 2);

INSERT OR IGNORE INTO semesters (id, department_id, number, title, sort_order, is_active) VALUES
  (1, 1, 1, 'Semester 1', 1, 1),
  (2, 1, 2, 'Semester 2', 2, 1);

INSERT OR IGNORE INTO categories (id, slug, label, short_label, icon, accent_color, sort_order) VALUES
  (1, 'notes', 'Notes', 'Notes', 'book-open', '#f5c542', 1),
  (2, 'pyqs', 'PYQs', 'PYQs', 'file-clock', '#60a5fa', 2),
  (3, 'questions', 'Questions', 'Questions', 'help-circle', '#34d399', 3),
  (4, 'lab-manuals', 'Lab Manuals', 'Lab Manuals', 'flask-conical', '#fb923c', 4);

-- Subjects: empty starter data. No sample subjects or subject codes.
-- Add your first subject row inside the VALUES list below.
-- INSERT OR IGNORE INTO subjects (id, semester_id, department_id, code, name, credits, syllabus_url, description, sort_order) VALUES
--   (1, 1, 1, '', '', 0, '', '', 1);

-- Resources: empty starter data. No sample resources, teachers or uploaders.
-- Add your first resource row inside the VALUES list below.
-- INSERT OR IGNORE INTO resources (
--   id, title, description, subject_id, category_id, semester_id,
--   exam_type, exam_year, teacher_name, tags_json, file_type, mime_type,
--   file_size_bytes, page_count, storage_provider, storage_key,
--   preview_url, download_url, status, is_pinned, is_organised,
--   uploader_name, downloads, upvotes
-- ) VALUES
--   (1, '', '', NULL, 1, 1, '', '', '', '[]', 'PDF', 'application/pdf', 0, 0, 'external', '', '', '', 'published', 0, 1, '', 0, 0);

-- Contributors: empty starter data. No sample contributor names.
-- Add your first contributor row inside the VALUES list below.
-- INSERT OR IGNORE INTO contributors (id, name, roll_no, role, contributions_count, is_featured) VALUES
--   (1, '', '', '', 0, 0);
