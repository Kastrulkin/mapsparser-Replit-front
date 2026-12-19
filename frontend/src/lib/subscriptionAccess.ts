import type { BusinessRecord } from '@/types/business';

type SubscriptionBusiness = Pick<BusinessRecord, 'subscription_tier' | 'subscription_status' | 'subscription_ends_at'> & { subscription_access?: Omit<SubscriptionAccessPayload, 'capabilities'> & { capabilities: string[] } };
export type SubscriptionCapability =
  | 'maps' | 'maps.audit' | 'maps.services' | 'maps.reviews' | 'maps.news'
  | 'maps.photos' | 'maps.competitors' | 'progress' | 'telegram_radar' | 'web_analytics'
  | 'acquisition' | 'partnerships' | 'influencers' | 'ai_visibility'
  | 'management' | 'finance' | 'average_ticket' | 'agents' | 'operator'
  | 'chats' | 'social_content' | 'automation';

export interface SubscriptionAutomationAccess {
  automationAllowed: boolean;
  message: string | null;
}

export interface BusinessCapabilityAccess {
  allowed: boolean;
  capability: SubscriptionCapability;
  tier: string;
  tierName: string;
  requiredTier: 'starter' | 'professional' | 'concierge';
  requiredTierName: 'Карты' | 'Привлечение' | 'Управление';
  message: string | null;
}

export interface SubscriptionAccessPayload {
  tier: string;
  tier_name: string;
  status: string;
  active: boolean;
  subscription_expired?: boolean;
  capabilities: SubscriptionCapability[];
  groups?: { maps?: boolean; acquisition?: boolean; management?: boolean };
}

const ACTIVE_STATUSES = new Set(['active', 'trialing']);
const TIER_ALIASES: Record<string, string> = { basic: 'starter', pro: 'professional', enterprise: 'concierge', paid: 'concierge' };
const PAID_TIERS = new Set(['starter', 'professional', 'concierge', 'elite', 'promo']);
const TIER_NAMES: Record<string, string> = { starter: 'Карты', professional: 'Привлечение', concierge: 'Управление', elite: 'Elite', promo: 'Промо', trial: 'Пробный доступ' };

const isSubscriptionExpired = (value: unknown) => {
  if (!value) return false;
  const date = new Date(String(value));
  return !Number.isNaN(date.getTime()) && date.getTime() < Date.now();
};

export const getCapabilityAccessForBusiness = (business: SubscriptionBusiness | null | undefined, capability: SubscriptionCapability): BusinessCapabilityAccess => {
  const serverAccess = business?.subscription_access;
  const rawTier = String(business?.subscription_tier || '').trim().toLowerCase();
  const tier = serverAccess?.tier || TIER_ALIASES[rawTier] || rawTier || 'none';
  const active = ACTIVE_STATUSES.has(String(business?.subscription_status || '').trim().toLowerCase())
    && !isSubscriptionExpired(business?.subscription_ends_at);
  const allowed = Array.isArray(serverAccess?.capabilities)
    ? serverAccess.capabilities.includes(capability)
    : capability === 'operator' || (active && PAID_TIERS.has(tier));
  return {
    allowed, capability, tier, tierName: tier === 'trial' ? TIER_NAMES.trial : serverAccess?.tier_name || TIER_NAMES[tier] || 'Без тарифа',
    requiredTier: 'starter', requiredTierName: 'Карты',
    message: allowed ? null : serverAccess?.active ? 'Проверьте права доступа к разделу.' : 'Все функции доступны на любом активном тарифе.',
  };
};

export type ContentAccess = 'open' | 'restricted' | 'unknown' | BusinessCapabilityAccess['requiredTier'];

export function contentAccess(businessId: string, business?: SubscriptionBusiness & { id: string } | null, admin?: boolean): ContentAccess {
  if (admin) return 'open';
  if (!business || business.id !== businessId) return 'unknown';
  const access = getCapabilityAccessForBusiness(business, 'social_content');
  if (access.allowed) return 'open';
  return business.subscription_access?.active ? 'restricted' : access.requiredTier;
}

export function contentPlanOptions(tier: BusinessCapabilityAccess['requiredTier'], business: string, destination: string) {
  const params = new URLSearchParams({ focus: 'subscription', tier, business_id: business, return_to: destination });
  return '/dashboard/profile?' + params + '#subscription';
}

export function getAutomationAccessForBusiness(business: SubscriptionBusiness | null | undefined): SubscriptionAutomationAccess {
  const access = getCapabilityAccessForBusiness(business, 'automation');
  return { automationAllowed: access.allowed, message: access.message };
}
