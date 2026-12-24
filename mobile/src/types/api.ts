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
  status: 'active' | 'at_risk' | 'inactive' | string;
  industry: string;
  health_score: number;
}

export interface Task {
  id: string;
  title: string;
  status: 'todo' | 'in_progress' | 'blocked' | 'done' | string;
  priority: 'low' | 'medium' | 'high' | 'urgent' | string;
  assignee: string;
  due_at: string;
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

export interface MeResponse {
  user_id: string;
  display_name: string;
  role: 'owner' | 'admin' | 'member' | 'viewer' | string;
  tenant: TenantContext;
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
  created_at: string;
}

export interface MessageCreate {
  body: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  starts_at: string;
  ends_at: string;
  location?: string | null;
  provider: string;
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
