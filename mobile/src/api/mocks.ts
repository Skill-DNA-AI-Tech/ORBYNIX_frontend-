import type { ModuleKey } from '@/types/navigation';

/**
 * Isolated mock / placeholder adapters for modules that do NOT yet have
 * live backend endpoints or Supabase tables on the website.
 * Strictly mirrors ORBYNIX_frontend-/components/route-page.tsx ("No sample data is shown").
 */

export interface ModuleMetadata {
  title: string;
  eyebrow: string;
  description: string;
  statLabel: string;
  emptyHeadline: string;
  emptyBody: string;
  plannedEndpoints: string[];
}

// TODO: LIVE API — Replace each module metadata adapter with real backend endpoints when tables are added.
export const moduleMockAdapters: Record<ModuleKey, ModuleMetadata> = {
  Finance: {
    title: 'Finance',
    eyebrow: 'Know your numbers',
    description:
      'A clear view of cash flow, invoices, and business performance—built for decisions.',
    statLabel: 'Production data unavailable',
    emptyHeadline: 'No finance records yet',
    emptyBody: 'Connect this module to a production table before showing records.',
    plannedEndpoints: ['GET /api/v1/finance/summary', 'GET /api/v1/finance/invoices'],
  },
  Inventory: {
    title: 'Inventory',
    eyebrow: 'Stay ahead of demand',
    description:
      'Track stock levels and supplier signals before they become customer-facing problems.',
    statLabel: 'Production data unavailable',
    emptyHeadline: 'No inventory records yet',
    emptyBody: 'Connect this module to a production table before showing records.',
    plannedEndpoints: ['GET /api/v1/inventory/items'],
  },
  Employees: {
    title: 'Employees',
    eyebrow: 'Your people, supported',
    description: 'See team capacity, celebrate progress, and help people do their best work.',
    statLabel: 'Production data unavailable',
    emptyHeadline: 'No employee directory yet',
    emptyBody: 'Connect this module to a production table before showing records.',
    plannedEndpoints: ['GET /api/v1/employees'],
  },
  'AI Assistant': {
    title: 'AI Assistant',
    eyebrow: 'Your intelligent co-pilot',
    description: 'Ask questions about your business and turn insights into action in seconds.',
    statLabel: 'Production data unavailable',
    emptyHeadline: 'AI Assistant not connected',
    emptyBody: 'Connect this module to a production AI service before enabling prompts.',
    plannedEndpoints: ['POST /api/v1/assistant/query'],
  },
};
