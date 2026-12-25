export type FileType = 'PDF' | 'IMG' | 'DOC' | 'PPT' | 'MD' | 'LINK'
export type StorageProvider = 'gdrive' | 'external' | 'inline' | 'b2' | 'r2'
export type ResourceStatus = 'pending' | 'published' | 'archived'
export type TeachMode = 'explain' | 'summary' | 'quiz_5' | 'flashcards' | 'eli5'

export interface Department {
  id: number
  slug: string
  code: string
  name: string
  description: string
  sort_order: number
}

export interface Semester {
  id: number
  department_id: number | null
  number: number
  title: string
  sort_order: number
  is_active: number
}

export interface Category {
  id: number
  slug: string
  label: string
  short_label: string
  icon: string
  accent_color: string
  sort_order: number
}

export interface Subject {
  id: number
  semester_id: number
  department_id: number | null
  code: string
  name: string
  credits: number
  syllabus_url: string
  description: string
  sort_order: number
}

export interface Resource {
  id: number
  title: string
  description: string
  subject_id: number | null
  category_id: number | null
  semester_id: number | null
  exam_type: string
  exam_year: string
  teacher_name: string
  tags_json: string
  file_type: FileType
  mime_type: string
  file_size_bytes: number
  page_count: number
  storage_provider: StorageProvider
  storage_key: string
  preview_url: string
  download_url: string
  inline_data_id: number | null
  status: ResourceStatus
  is_pinned: number
  is_organised: number
  uploader_name: string
  downloads: number
  upvotes: number
  created_at: string
  updated_at: string
  subject_code?: string
  subject_name?: string
  category_slug?: string
  category_label?: string
  semester_title?: string
}

export interface Contributor {
  id: number
  name: string
  roll_no: string
  role: string
  contributions_count: number
  avatar_url: string
  social_url: string
  is_featured: number
}

export interface ResourceReport {
  id: number
  resource_id: number
  resource_title?: string
  reason: string
  details: string
  status: 'open' | 'resolved' | 'dismissed'
  created_at: string
}

export interface StorageStats {
  inline_bytes_used: number
  inline_hard_cap_bytes: number
  external_links_count: number
}

export interface SiteSettings {
  portal_name: string
  college_name: string
  department_badge: string
  hero_title: string
  hero_subtitle: string
  creator_line: string
  disclaimer: string
  student_portal_url: string
  syllabus_url: string
}

export interface BootstrapPayload {
  mode: 'live' | 'mock'
  settings: SiteSettings
  departments: Department[]
  semesters: Semester[]
  categories: Category[]
  subjects: Subject[]
  resources: Resource[]
  pending_resources: Resource[]
  contributors: Contributor[]
  storage_stats: StorageStats
  updated_at: string
}

export interface SubmissionInput {
  title: string
  description?: string
  subject_id: number | null
  category_id: number | null
  semester_id: number | null
  exam_type?: string
  exam_year?: string
  teacher_name?: string
  tags?: string[]
  file_type: FileType
  mime_type?: string
  file_size_bytes?: number
  page_count?: number
  storage_provider: StorageProvider
  raw_url?: string
  uploader_name?: string
  inline_file_name?: string
  inline_data_base64?: string
}

export interface TeachResponse {
  mode: TeachMode
  content: string
  provider: 'gemini' | 'offline-guide'
  model?: string
}
