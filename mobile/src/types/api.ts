/**
 * Shared TypeScript types mirroring ORBYNIX_backend-/app/models/schemas.py
 */

export interface TenantContext {
  tenant_id: string;
  is_demo: boolean;
  source: string;
}

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
}

export interface Customer {
  id: string;
  name: string;
  status: 'lead' | 'qualified' | 'active' | 'at_risk' | 'churned' | 'inactive' | string;
  industry: string;
  health_score: number;
  next_follow_up_at?: string | null;
  annual_value?: number;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'blocked' | 'done' | string;
  priority: 'low' | 'medium' | 'high' | 'urgent' | string;
  assignee: string;
  due_at: string;
  project_id?: string | null;
  customer_id?: string | null;
  channel_id?: string | null;
  source_message_id?: string | null;
  labels?: string[];
  estimate_hours?: number | null;
  position?: number;
}

export interface ActionableFocusItem {
  id: string;
  kind: 'task' | 'defect' | 'event' | 'crm' | string;
  title: string;
  subtitle: string;
  href: string;
}

export interface ActionableOverviewResponse {
  metrics: {
    customers?: number;
    active_customers?: number;
    at_risk_customers?: number;
    open_tasks?: number;
    my_open_tasks?: number;
    overdue_items?: number;
    active_defects?: number;
    todays_meetings?: number;
    unread_notifications?: number;
    [key: string]: number | undefined;
  };
  focus: string[];
  focus_items: ActionableFocusItem[];
}

export interface OverviewResponse {
  tenant: TenantContext;
  metrics: {
    customers?: number;
    active_customers?: number;
    open_tasks?: number;
    at_risk_customers?: number;
    total_revenue?: number;
    net_profit?: number;
    [key: string]: number | undefined;
  };
  focus: string[];
}

export interface ResolvedCard {
  key: string;
  title: string;
  description: string;
  category: string;
  route_web: string;
  route_mobile: string;
  sort_order: number;
  is_enabled: boolean;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
}

export interface AuthSessionResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  expires_at?: number | null;
  user_id: string;
  email: string;
  display_name: string;
  is_super_admin: boolean;
}

export interface MeResponse {
  user_id: string;
  email?: string;
  display_name: string;
  role: 'owner' | 'company_admin' | 'manager' | 'developer' | 'tester' | 'member' | string;
  department?: string | null;
  is_super_admin?: boolean;
  company_name?: string | null;
  company_status?: string | null;
  business_model?: string;
  tenant: TenantContext | null;
  allowed_cards?: ResolvedCard[];
}

export interface Defect {
  id: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical' | string;
  status: string;
  reporter_id: string;
  reporter_name: string;
  assignee_name?: string | null;
  repro_steps?: string | null;
  expected_behavior?: string | null;
  actual_behavior?: string | null;
  environment?: string | null;
  linked_channel_id?: string | null;
  linked_task_id?: string | null;
  project_id?: string | null;
  customer_id?: string | null;
  source_message_id?: string | null;
  target_date?: string | null;
  created_at: string;
  updated_at: string;
}

export interface DefectCreate {
  title: string;
  description?: string;
  severity?: 'low' | 'medium' | 'high' | 'critical';
  assignee_name?: string | null;
  repro_steps?: string | null;
  expected_behavior?: string | null;
  actual_behavior?: string | null;
  environment?: string | null;
  linked_channel_id?: string | null;
  project_id?: string | null;
  customer_id?: string | null;
  source_message_id?: string | null;
  target_date?: string | null;
}

export interface DefectUpdate {
  title?: string;
  description?: string;
  status?: string;
  severity?: string;
  assignee_name?: string | null;
  repro_steps?: string | null;
  environment?: string | null;
}

export interface CollectionResponse<T> {
  items: T[];
  count: number;
  tenant: TenantContext;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
}

export interface Channel {
  id: string;
  name: string;
  channel_type: 'public' | 'private' | 'dm' | string;
  description?: string | null;
}

export interface Message {
  id: string;
  channel_id: string;
  sender_id: string;
  sender_name: string;
  body: string;
  parent_message_id?: string | null;
  edited_at?: string | null;
  is_deleted?: boolean;
  is_pinned?: boolean;
  created_at: string;
}

export interface MessageCreate {
  body: string;
  parent_message_id?: string | null;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  starts_at: string;
  ends_at: string;
  location?: string | null;
  meeting_url?: string | null;
  provider: string;
  project_id?: string | null;
  customer_id?: string | null;
}

export interface Integration {
  provider: string;
  status: 'not_connected' | 'pending' | 'connected' | 'error' | string;
  account_label?: string | null;
  scopes: string[];
}

export interface VersionManifest {
  latestVersionName: string;
  latestVersionCode: number;
  minSupportedVersionCode: number;
  apkUrl: string;
  sha256: string;
  fileSizeMb: number;
  releaseDate: string;
  releasedAt?: string;
  environment?: string;
  gitCommit?: string;
  releaseNotes: string[];
}

export interface ApiErrorEnvelope {
  error?: {
    code?: string;
    message?: string;
    request_id?: string;
    details?: Record<string, unknown>;
  };
  detail?: string;
}

export interface CustomerCreate {
  name: string;
  industry?: string;
  status?: 'lead' | 'qualified' | 'active' | 'at_risk' | 'churned' | 'inactive' | string;
  health_score?: number;
  next_follow_up_at?: string | null;
  annual_value?: number;
}

export interface CustomerUpdate {
  name?: string;
  industry?: string;
  status?: 'lead' | 'qualified' | 'active' | 'at_risk' | 'churned' | 'inactive' | string;
  health_score?: number;
  next_follow_up_at?: string | null;
  annual_value?: number;
}

export interface TaskCreate {
  title: string;
  description?: string;
  status?: 'todo' | 'in_progress' | 'blocked' | 'done' | string;
  priority?: 'low' | 'medium' | 'high' | 'urgent' | string;
  assignee: string;
  due_at: string;
  project_id?: string | null;
  customer_id?: string | null;
  channel_id?: string | null;
  source_message_id?: string | null;
  labels?: string[];
  estimate_hours?: number | null;
}

export interface TaskUpdate {
  title?: string;
  description?: string;
  status?: 'todo' | 'in_progress' | 'blocked' | 'done' | string;
  priority?: 'low' | 'medium' | 'high' | 'urgent' | string;
  assignee?: string;
  due_at?: string;
  project_id?: string | null;
  customer_id?: string | null;
  labels?: string[];
  position?: number;
}

export interface ChannelCreate {
  name: string;
  channel_type?: 'public' | 'private' | 'dm' | string;
  description?: string | null;
}

export interface CalendarEventCreate {
  title: string;
  starts_at: string;
  ends_at: string;
  location?: string | null;
  provider?: string;
}

export interface TeamMember {
  id?: string | null;
  user_id: string;
  display_name: string;
  email: string;
  role: string;
  department?: string | null;
  status?: string;
}

export interface TeamMemberInviteRequest {
  email: string;
  full_name: string;
  role: 'company_admin' | 'manager' | 'developer' | 'tester' | 'member';
  department?: string | null;
  temporary_password?: string | null;
  redirect_to?: string | null;
}

export interface TeamMemberUpdateRequest {
  full_name?: string;
  role?: 'company_admin' | 'manager' | 'developer' | 'tester' | 'member';
  department?: string | null;
  status?: 'active' | 'invited' | 'disabled';
}
