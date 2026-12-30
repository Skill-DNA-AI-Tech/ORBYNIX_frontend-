import type { ResolvedCard } from '@/types/api';

/**
 * Shared business rules & RBAC helpers mirrored 1:1 from:
 *   - ORBYNIX_backend-/app/core/presets.py
 *   - ORBYNIX_backend-/app/models/schemas.py
 *   - ORBYNIX_frontend-/app/signup/page.tsx
 *   - ORBYNIX_frontend-/components/auth-client.tsx
 */

export const BUSINESS_MODELS = [
  { value: 'corporate_office', label: 'Corporate Office (Dev, QA, Manager)' },
  { value: 'workshop_training', label: 'Workshop & Training' },
  { value: 'agency_services', label: 'Agency & Services' },
  { value: 'retail_inventory', label: 'Retail & Inventory' },
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'custom', label: 'Custom Workspace' },
] as const;

export const TASK_STATUSES = ['todo', 'in_progress', 'blocked', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const CUSTOMER_STATUSES = [
  'lead',
  'qualified',
  'active',
  'at_risk',
  'churned',
  'inactive',
] as const;
export type CustomerStatus = (typeof CUSTOMER_STATUSES)[number];

export const DEFECT_SEVERITIES = ['low', 'medium', 'high', 'critical'] as const;
export type DefectSeverity = (typeof DEFECT_SEVERITIES)[number];

export const DEFECT_STATUSES = [
  'open',
  'assigned',
  'in_progress',
  'fixed',
  'retest',
  'verified',
  'closed',
  'reopened',
] as const;
export type DefectStatus = (typeof DEFECT_STATUSES)[number];

export const ASSIGNABLE_ROLES = [
  'company_admin',
  'manager',
  'developer',
  'tester',
  'member',
] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

export function normalizeRole(role?: string | null): string {
  const r = (role || 'member').trim().toLowerCase();
  if (r === 'admin') return 'company_admin';
  if (r === 'viewer') return 'member';
  return r;
}

/**
 * Valid defect status transitions mirrored 1:1 from ORBYNIX_backend-/app/core/presets.py
 */
export const DEFECT_TRANSITIONS: Record<string, string[]> = {
  open: ['assigned', 'in_progress', 'reopened', 'closed'],
  assigned: ['in_progress', 'open', 'closed'],
  in_progress: ['fixed', 'assigned', 'reopened'],
  fixed: ['retest', 'verified', 'reopened', 'closed'],
  retest: ['verified', 'reopened'],
  verified: ['closed', 'reopened'],
  closed: ['reopened'],
  reopened: ['assigned', 'in_progress', 'fixed'],
};

/**
 * Role-gated target defect statuses mirrored 1:1 from ORBYNIX_backend-/app/core/presets.py
 */
export const ROLE_DEFECT_TARGET_STATUSES: Record<string, string[]> = {
  owner: ['open', 'assigned', 'in_progress', 'fixed', 'retest', 'verified', 'closed', 'reopened'],
  company_admin: ['open', 'assigned', 'in_progress', 'fixed', 'retest', 'verified', 'closed', 'reopened'],
  manager: ['open', 'assigned', 'in_progress', 'fixed', 'retest', 'verified', 'closed', 'reopened'],
  developer: ['in_progress', 'fixed'],
  tester: ['open', 'retest', 'verified', 'reopened'],
  member: [],
};

export function getAllowedDefectTransitions(role: string | undefined, currentStatus: string): string[] {
  const norm = normalizeRole(role);
  const validTargets = DEFECT_TRANSITIONS[currentStatus] ?? [];
  const roleTargets = new Set(ROLE_DEFECT_TARGET_STATUSES[norm] ?? []);
  return validTargets.filter((target) => roleTargets.has(target));
}

/**
 * Strict card permission check mirroring Web's auth-client.tsx (fails CLOSED).
 * If allowedCards hasn't loaded or doesn't include an enabled entry for `key`,
 * returns false so disabled modules never flash or expose controls.
 */
export function canAccessCard(
  cards: ResolvedCard[] | undefined,
  key: string,
  action: 'view' | 'create' | 'edit' | 'delete' = 'view',
): boolean {
  if (!cards || cards.length === 0) return false;
  const card = cards.find((c) => c.key === key);
  if (!card || !card.is_enabled) return false;
  if (action === 'create') return card.can_create;
  if (action === 'edit') return card.can_edit;
  if (action === 'delete') return card.can_delete;
  return card.can_view;
}

export function nextTaskStatus(status: string): TaskStatus {
  if (status === 'todo') return 'in_progress';
  if (status === 'in_progress') return 'done';
  if (status === 'blocked') return 'in_progress';
  return 'todo';
}

export function nextCustomerStatus(status: string): CustomerStatus {
  if (status === 'lead') return 'qualified';
  if (status === 'qualified') return 'active';
  if (status === 'active') return 'at_risk';
  if (status === 'at_risk') return 'inactive';
  return 'active';
}

export function formatLabel(value?: string | null): string {
  return (value || '').replace(/_/g, ' ');
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidDateYmd(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) return false;
  const d = new Date(`${value.trim()}T00:00:00Z`);
  return !Number.isNaN(d.getTime());
}

export function isValidTimeHm(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value.trim());
}
