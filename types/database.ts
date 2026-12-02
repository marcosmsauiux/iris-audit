export type Role = 'admin' | 'viewer'
export type AuditStatus = 'running' | 'completed' | 'failed'
export type IssueStatus = 'todo' | 'in_progress' | 'done'
export type IssueSeverity = 'critical' | 'medium' | 'low'
export type IssueCategory = 'link' | 'layout' | 'image' | 'console' | 'render' | 'content'

/** Áreas da plataforma que o admin pode liberar/bloquear por usuário. */
export type PermissionArea = 'dashboard' | 'sites' | 'kanban' | 'projetos' | 'tarefas'
export type PermissionMap = Partial<Record<PermissionArea, boolean>>

export interface Profile {
  id: string
  name: string | null
  role: Role
  /** Permissões granulares por área (ignorado quando role = 'admin'). */
  permissions: PermissionMap | null
  /** Workspaces que o usuário pode ver em Projetos ([] = nenhum; ignorado p/ admin). */
  allowed_workspace_ids: string[] | null
  created_at: string
}

export interface Site {
  id: string
  name: string
  short: string
  url: string
  color: string
  active: boolean
  created_at: string
}

export interface SiteUrl {
  id: string
  site_id: string
  url: string
  label: string | null
  is_blog_sample: boolean
  active: boolean
  created_at: string
}

export interface Audit {
  id: string
  site_id: string
  triggered_by: string
  started_at: string
  finished_at: string | null
  status: AuditStatus
  total_urls: number
  total_links: number
  total_issues: number
  error_message: string | null
  site?: Site
}

export interface Issue {
  id: string
  audit_id: string | null
  site_id: string
  title: string
  description: string | null
  category: IssueCategory | null
  severity: IssueSeverity | null
  page_url: string | null
  affected_url: string | null
  evidence_url: string | null
  status: IssueStatus
  days_open: number
  detected_at: string
  started_at: string | null
  resolved_at: string | null
  created_at: string
  site?: Site
}

export interface IssueComment {
  id: string
  issue_id: string
  author_id: string
  content: string
  created_at: string
  author?: Profile
}

export interface IssueHistory {
  id: string
  issue_id: string
  from_status: string | null
  to_status: string
  moved_by: string
  moved_at: string
  profile?: Profile
}

export type ExpectedLinkType = 'whatsapp' | 'instagram' | 'youtube' | 'facebook' | 'custom'

export interface SiteExpectedLink {
  id: string
  site_id: string
  type: ExpectedLinkType
  label: string
  expected_url: string
  active: boolean
  created_at: string
}

export interface LayoutSelector {
  selector: string
  label: string
  required: boolean
}

export interface SiteUrlLayout {
  id: string
  site_url_id: string
  baseline_screenshot_url: string | null
  last_audit_screenshot: string | null
  selectors: LayoutSelector[]
  created_at: string
  updated_at: string
}

export interface AuditSuppression {
  id: string
  site_id: string
  affected_url: string
  reason: string | null
  created_by: string | null
  created_at: string
}
