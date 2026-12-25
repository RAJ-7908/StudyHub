import type { BootstrapPayload } from '../types.ts'

export const MOCK_BOOTSTRAP: BootstrapPayload = {
  mode: 'mock',
  updated_at: new Date().toISOString(),
  settings: {
    portal_name: 'StudyHub',
    college_name: 'Open Student Archive',
    department_badge: 'BY STUDENTS, FOR STUDENTS · FOREVER-FREE ACADEMIC ARCHIVE',
    hero_title: 'Your academics, all in one place.',
    hero_subtitle:
      'Notes, PYQs, question banks, lab manuals & AI study tools — preview PDFs fast before downloading.',
    creator_line:
      'Made with ☕, late-night caffeine & clean engineering by StudyHub Maintainers.',
    disclaimer:
      'Unofficial student-run academic archive — always verify exam syllabi with your department.',
    student_portal_url: '',
    syllabus_url: '#syllabus',
  },
  departments: [
    {
      id: 1,
      slug: 'cse',
      code: 'CSE',
      name: 'Computer Science & Engineering',
      description: 'Core CS, Mathematics, Physics & Engineering Sciences',
      sort_order: 1,
    },
    {
      id: 2,
      slug: 'ece',
      code: 'ECE',
      name: 'Electronics & Communication',
      description: 'Circuits, Signals, Embedded & Communications',
      sort_order: 2,
    },
  ],
  semesters: [
    { id: 1, department_id: 1, number: 1, title: 'Semester 1', sort_order: 1, is_active: 1 },
    { id: 2, department_id: 1, number: 2, title: 'Semester 2', sort_order: 2, is_active: 1 },
  ],
  categories: [
    { id: 1, slug: 'notes', label: 'Notes', short_label: 'Notes', icon: 'book-open', accent_color: '#f5c542', sort_order: 1 },
    { id: 2, slug: 'pyqs', label: 'PYQs', short_label: 'PYQs', icon: 'file-clock', accent_color: '#60a5fa', sort_order: 2 },
    { id: 3, slug: 'questions', label: 'Questions', short_label: 'Questions', icon: 'help-circle', accent_color: '#34d399', sort_order: 3 },
    { id: 4, slug: 'lab-manuals', label: 'Lab Manuals', short_label: 'Lab Manuals', icon: 'flask-conical', accent_color: '#fb923c', sort_order: 4 },
  ],
  subjects: [],
  resources: [],
  pending_resources: [],
  contributors: [],
  storage_stats: {
    inline_bytes_used: 0,
    inline_hard_cap_bytes: 524288000,
    external_links_count: 0,
  },
}
