-- StudyHub Initial Seed Data (Sample Engineering Portal — fully editable in I'm Maintainer mode)

INSERT OR IGNORE INTO site_settings (key, value) VALUES
  ('portal_name', 'StudyHub'),
  ('college_name', 'University Institute'),
  ('department_badge', 'BY STUDENTS, FOR STUDENTS · OPEN ACADEMIC ARCHIVE'),
  ('hero_title', 'Your academics, all in one place.'),
  ('hero_subtitle', 'Notes, PYQs, questions, lab manuals & AI study tools — preview PDFs fast before downloading.'),
  ('creator_line', 'Built with ☕, late-night caffeine & clean engineering by StudyHub Maintainers.'),
  ('disclaimer', 'Unofficial student-run academic archive — always verify exam syllabi with your department.'),
  ('student_portal_url', 'https://github.com/RAJ-7908/StudyHub'),
  ('syllabus_url', '#syllabus');

INSERT OR IGNORE INTO departments (id, slug, code, name, description, sort_order) VALUES
  (1, 'cse', 'CSE', 'Computer Science & Engineering', 'Core CS, Mathematics, Physics & Engineering Sciences', 1),
  (2, 'ece', 'ECE', 'Electronics & Communication', 'Circuits, Signals, Embedded & Communications', 2);

INSERT OR IGNORE INTO semesters (id, department_id, number, title, sort_order, is_active) VALUES
  (1, 1, 1, '1st Semester', 1, 1),
  (2, 1, 2, '2nd Semester', 2, 1);

INSERT OR IGNORE INTO categories (id, slug, label, short_label, icon, accent_color, sort_order) VALUES
  (1, 'notes', 'Notes', 'Notes', 'book-open', '#f5c542', 1),
  (2, 'pyqs', 'PYQs', 'PYQs', 'file-clock', '#60a5fa', 2),
  (3, 'questions', 'Question Bank', 'Questions', 'help-circle', '#34d399', 3),
  (4, 'assignments', 'Assignments', 'Tasks', 'clipboard-list', '#c084fc', 4),
  (5, 'lab-manuals', 'Lab Manuals', 'Labs', 'flask-conical', '#fb923c', 5),
  (6, 'formulas', 'Formula Sheets', 'Formulas', 'sigma', '#f472b6', 6);

INSERT OR IGNORE INTO subjects (id, semester_id, department_id, code, name, credits, syllabus_url, description, sort_order) VALUES
  (1, 1, 1, 'BSC-M102', 'Mathematics I (Calculus & Linear Algebra)', 4, '', 'Matrices, eigenvalues, differential & integral calculus, multivariable analysis.', 1),
  (2, 1, 1, 'BSC-PH105', 'Engineering Physics (Optics & Quantum)', 4, '', 'Wave optics, lasers, semiconductors, quantum mechanics fundamentals.', 2),
  (3, 1, 1, 'ESC-EE101', 'Basic Electrical Engineering', 3, '', 'DC/AC circuits, transformers, electrical machines & power fundamentals.', 3),
  (4, 1, 1, 'ESC-ME102', 'Engineering Drawing & Graphics', 3, '', 'Orthographic projections, isometric views, CAD basics & sectioning.', 4),
  (5, 2, 1, 'ESC-CS201', 'Programming for Problem Solving (C)', 4, '', 'Pointers, arrays, recursion, structs, file handling & algorithms in C.', 1),
  (6, 2, 1, 'BSC-CH203', 'Engineering Chemistry', 3, '', 'Thermodynamics, electrochemistry, polymers, spectroscopy & water analysis.', 2);

INSERT OR IGNORE INTO resources (
  id, title, description, subject_id, category_id, semester_id,
  exam_type, exam_year, teacher_name, tags_json, file_type, mime_type,
  file_size_bytes, page_count, storage_provider, storage_key,
  preview_url, download_url, status, is_pinned, is_organised,
  uploader_name, downloads, upvotes
) VALUES
  (1, 'Semiconductor Physics Complete Notes', 'Clean handwritten + typed lecture notes covering energy bands, Fermi level, p-n junction, and Hall effect.', 2, 1, 1, 'EndSem', '2025-2026', 'SB Sir', '["semiconductor","physics","bands","diodes"]', 'PDF', 'application/pdf', 980000, 28, 'external', '', 'https://arxiv.org/pdf/2303.08774.pdf', 'https://arxiv.org/pdf/2303.08774.pdf', 'published', 1, 1, 'Roll No 56', 142, 34),
  (2, 'Linear Algebra & Matrices Before MidSem', 'Eigenvalues, Cayley-Hamilton theorem, rank-nullity, and solved examples.', 1, 1, 1, 'MidSem', '2025-2026', 'KD Sir', '["matrices","eigenvalues","midsem","math"]', 'PDF', 'application/pdf', 640000, 16, 'external', '', '', '', 'published', 1, 1, 'Roll No 56', 98, 27),
  (3, 'Mathematics BSC-M102 PYQ 2024-2025', 'Official end-semester question paper with full section breakdown.', 1, 2, 1, 'EndSem', '2024-2025', '', '["pyq","math","2024","2025"]', 'PDF', 'application/pdf', 148000, 4, 'external', '', '', '', 'published', 0, 1, 'Indradip Debnath', 210, 41),
  (4, 'Mathematics BSC-M102 MidSem PYQ 2025-2026', 'Clean phone-scanned question paper compressed to WebP.', 1, 2, 1, 'MidSem', '2025-2026', '', '["midsem","pyq","math"]', 'IMG', 'image/webp', 196000, 2, 'external', '', '', '', 'published', 0, 1, 'Amlan Sinha', 84, 19),
  (5, 'Mathematics Important Suggestion Questions', 'Top 40 high-probability exam problems grouped by unit.', 1, 3, 1, 'EndSem', '2025-2026', 'KD Sir', '["suggestions","important","questions"]', 'PDF', 'application/pdf', 320000, 8, 'external', '', '', '', 'published', 1, 1, 'Roll No 56', 167, 45),
  (6, 'Calculus & Matrix Formula Cheat Sheet', 'Two-page printable formula reference for last-minute revision.', 1, 6, 1, '', '2025-2026', 'TD Maam', '["formula","cheatsheet","revision"]', 'PDF', 'application/pdf', 210000, 2, 'external', '', '', '', 'published', 0, 1, 'Debjyoti Nath', 129, 32),
  (7, 'Physics BSC-PH105 PYQ 2023-2024', 'Full 1st semester end-sem question paper.', 2, 2, 1, 'EndSem', '2023-2024', '', '["pyq","physics","optics"]', 'PDF', 'application/pdf', 175000, 4, 'external', '', '', '', 'published', 0, 1, 'Sourish Sarkar', 156, 22),
  (8, 'Transformers Complete Notes (Part 1 & 2)', 'Equivalent circuit, losses, efficiency, OC/SC tests with phasor diagrams.', 3, 1, 1, 'EndSem', '2025-2026', 'KR Sir', '["transformers","electrical","ac","phasor"]', 'PDF', 'application/pdf', 2600000, 34, 'external', '', '', '', 'published', 1, 1, 'Roll No 56', 188, 39),
  (9, 'DC & AC Circuits Solved Question Bank', 'Nodal, mesh, Thevenin, Norton & RLC resonance practice sets.', 3, 3, 1, 'MidSem', '2025-2026', 'SS Sir', '["circuits","thevenin","norton","rlc"]', 'PDF', 'application/pdf', 442000, 12, 'external', '', '', '', 'published', 0, 1, 'Amlan Sinha', 91, 18),
  (10, 'Electrical Engineering MidSem PYQ 2025', 'Scanned question sheet covering Units 1-3.', 3, 2, 1, 'MidSem', '2025-2026', '', '["pyq","electrical","midsem"]', 'IMG', 'image/webp', 142000, 1, 'external', '', '', '', 'published', 0, 1, 'Indradip Debnath', 73, 14),
  (11, 'Engineering Drawing Orthographic Projection Guide', 'Step-by-step solved projection plates and dimensioning rules.', 4, 5, 1, 'Lab', '2025-2026', 'Dept Faculty', '["drawing","orthographic","cad","plates"]', 'PDF', 'application/pdf', 3700000, 22, 'external', '', '', '', 'published', 0, 1, 'Sourish Sarkar', 133, 28),
  (12, 'C Pointers & Recursion Lab Manual', '12 lab exercises with sample input/output and dry-run explanations.', 5, 5, 2, 'Lab', '2025-2026', 'CS Lab', '["c","pointers","recursion","lab"]', 'PDF', 'application/pdf', 510000, 18, 'external', '', '', '', 'published', 1, 1, 'Roll No 56', 105, 29),
  (13, 'Unorganised Optics Revision Photo', 'Uploaded directly via quick drop — waiting for maintainer sorting.', NULL, 1, NULL, 'MidSem', '2025-2026', '', '["optics","revision","unorganised"]', 'IMG', 'image/webp', 265000, 1, 'external', '', '', '', 'pending', 0, 0, 'Guest Student', 0, 1);

INSERT OR IGNORE INTO contributors (id, name, roll_no, role, contributions_count, is_featured) VALUES
  (1, 'RAJ (StudyHub)', 'Founder', 'Creator & Maintainer', 42, 1),
  (2, 'Indradip Debnath', 'CSE', 'Top Contributor', 18, 1),
  (3, 'Amlan Sinha', 'CSE', 'PYQ Archiver', 15, 1),
  (4, 'Sourish Sarkar', 'CSE', 'Lab & Notes Lead', 12, 1),
  (5, 'Debjyoti Nath', 'CSE', 'Formula Sheets', 9, 1);
