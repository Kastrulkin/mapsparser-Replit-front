import type { Language } from '@/i18n/LanguageContext.logic';
import { integrationNextStepCopy } from './integrationNextStepCopy';
import {
  SettingsHubBusiness,
  SettingsHubCrmProvider,
  SettingsHubExternalAccount,
  SettingsHubSocialReadiness,
} from './settingsHubState';

export type ConnectionType = 'oauth' | 'api_key' | 'manual' | 'credentials';

export type ConnectionStatus =
  | 'connected'
  | 'action_required'
  | 'not_connected'
  | 'manual'
  | 'error';

export type IntegrationAction = 'open' | 'connect' | 'check' | 'setup' | 'sync' | 'renew' | 'finish' | 'details';

export type IntegrationTag = 'tasks' | 'communication' | 'data' | 'maps' | 'publishing' | 'automation' | 'crm';

export type ServiceConnection = {
  id: string;
  name: string;
  tag?: IntegrationTag;
  description: string;
  connectionType: ConnectionType;
  status: ConnectionStatus;
  nextAction: string;
  primaryAction: {
    label: IntegrationAction;
    type: 'button' | 'link' | 'drawer';
    target: string;
  };
  hasLogs: boolean;
  hasHelp: boolean;
};

export type OutreachSenderAccountSummary = {
  id: string;
  channel?: string;
  sender_identity?: string | null;
  display_name?: string | null;
  status?: string;
  outreach_enabled?: boolean;
  reply_sync_enabled?: boolean;
  reply_sync_error?: string | null;
  health_status?: string | null;
  capabilities?: {
    manual_handoff?: boolean;
    direct_send?: boolean;
    reply_sync?: boolean;
  };
};

export type IntegrationsRegistryRawState = {
  yougileStatus?: { connected?: boolean; configured?: boolean; needs_reauthorization?: boolean } | null;
  trelloStatus?: { connected?: boolean; needs_reauthorization?: boolean } | null;
  business?: SettingsHubBusiness | null;
  telegramOwnerLinked?: boolean | null;
  telegramPublishStatus?: {
    configured?: boolean | null;
    global_bot_configured?: boolean | null;
    telegram_chat_id?: string | null;
  } | null;
  socialReadiness?: SettingsHubSocialReadiness[];
  externalAccounts?: SettingsHubExternalAccount[];
  crmProviders?: SettingsHubCrmProvider[];
  outreachSenders?: OutreachSenderAccountSummary[];
};

const hasText = (value: unknown) => String(value || '').trim().length > 0;

const accountIsActive = (account: SettingsHubExternalAccount) => {
  if (typeof account.is_active === 'number') return account.is_active !== 0;
  if (typeof account.is_active === 'boolean') return account.is_active;
  return true;
};

const findAccount = (accounts: SettingsHubExternalAccount[], sources: string[]) => (
  accounts.find((account) => account.source ? sources.includes(account.source) && accountIsActive(account) : false) || null
);

const findReadiness = (readiness: SettingsHubSocialReadiness[], platforms: string[]) => (
  readiness.find((item) => item.platform ? platforms.includes(item.platform) : false) || null
);

const socialConnectionStatus = (
  readiness: SettingsHubSocialReadiness | null,
  fallback: ConnectionStatus,
): ConnectionStatus => {
  if (!readiness) return fallback;
  if (readiness.status === 'error') return 'error';
  if (readiness.ready) return 'connected';
  if (readiness.publish_mode === 'api') return 'action_required';
  return 'manual';
};

const crmProviderStatus = (provider: SettingsHubCrmProvider | null): ConnectionStatus => {
  if (!provider) return 'not_connected';
  if (provider.connection?.status === 'connected') return 'connected';
  if (provider.connection?.status === 'error') return 'error';
  return 'action_required';
};

const crmNextAction = (provider: SettingsHubCrmProvider | null, label: string, next: (typeof integrationNextStepCopy)['ru']) => {
  if (!provider) return next.crmConnect.replace('{value}', () => label);
  if (provider.connection?.status === 'connected') return next.crmReady;
  if (provider.connection?.status === 'error') return next.crmError;
  return next.crmBranch;
};

export const mapIntegrationsState = (rawState: IntegrationsRegistryRawState, language: Language = 'ru'): ServiceConnection[] => {
  const next = integrationNextStepCopy[language];
  const business = rawState.business || {};
  const accounts = rawState.externalAccounts || [];
  const readiness = rawState.socialReadiness || [];
  const crmProviders = rawState.crmProviders || [];
  const outreachSenders = rawState.outreachSenders || [];

  const ownerBotConnected = Boolean(rawState.telegramOwnerLinked);
  const publicationTargetSet = hasText(rawState.telegramPublishStatus?.telegram_chat_id) || hasText(business.telegram_chat_id);
  const telegramCanPublish = Boolean(rawState.telegramPublishStatus?.configured || rawState.telegramPublishStatus?.global_bot_configured);
  const telegramReady = ownerBotConnected && publicationTargetSet && telegramCanPublish;
  const telegramPartial = ownerBotConnected || publicationTargetSet || telegramCanPublish;

  const phoneAdded = hasText(business.whatsapp_phone);
  const wabaConnected = hasText(business.waba_phone_id) && hasText(business.waba_access_token);

  const googleSheetsAccount = findAccount(accounts, ['google_sheets']);
  const googleBusinessAccount = findAccount(accounts, ['google_business']);
  const googleSheetsConnected = Boolean(googleSheetsAccount);
  const googleSheetsIdentity = String(
    googleSheetsAccount?.external_id
    || (googleSheetsAccount?.display_name !== 'Google Таблицы' ? googleSheetsAccount?.display_name : '')
    || '',
  ).trim();
  const googleBusinessConnected = Boolean(googleBusinessAccount && hasText(googleBusinessAccount.external_id));
  const vkAccount = findAccount(accounts, ['vk', 'vk_group', 'vk_business']);
  const vkOauthConnected = vkAccount?.connection_mode === 'vk_id_oauth';
  const metaAccount = findAccount(accounts, ['meta', 'instagram', 'facebook']);
  const matonAccount = findAccount(accounts, ['maton']);
  const emailSender = outreachSenders.find((sender) => sender.channel === 'email' && sender.status === 'connected') || null;
  const vkOutreachSender = outreachSenders.find((sender) => sender.channel === 'vk' && sender.status === 'connected') || null;
  const maxOutreachSender = outreachSenders.find((sender) => sender.channel === 'max' && sender.status === 'connected') || null;
  const emailReady = Boolean(
    emailSender
    && emailSender.outreach_enabled
    && emailSender.reply_sync_enabled
    && !emailSender.reply_sync_error
    && !['paused', 'blocked'].includes(String(emailSender.health_status || '')),
  );
  const vkOutreachReady = Boolean(
    vkOutreachSender
    && vkOutreachSender.outreach_enabled
    && vkOutreachSender.reply_sync_enabled
    && !vkOutreachSender.reply_sync_error
    && !['paused', 'blocked'].includes(String(vkOutreachSender.health_status || '')),
  );

  const vkReadiness = findReadiness(readiness, ['vk']);
  const metaFacebookReadiness = findReadiness(readiness, ['facebook']);
  const metaInstagramReadiness = findReadiness(readiness, ['instagram']);
  const metaBound = Boolean(metaAccount && hasText(metaAccount.external_id));
  const metaReady = Boolean(metaFacebookReadiness?.ready && metaInstagramReadiness?.ready);
  const yandexReadiness = findReadiness(readiness, ['yandex_maps', 'yandex_business', 'yandex']);
  const twoGisReadiness = findReadiness(readiness, ['2gis', 'dgis']);

  const yclientsProvider = crmProviders.find((provider) => provider.provider === 'yclients') || null;
  const altegioProvider = crmProviders.find((provider) => provider.provider === 'altegio') || null;

  return [
    {
      id: 'yougile', name: 'YouGile', tag: 'tasks',
      description: 'Задачи команды, исполнители и сроки. Создание и завершение после проверки.',
      connectionType: 'api_key',
      status: rawState.yougileStatus?.needs_reauthorization ? 'action_required' : rawState.yougileStatus?.configured ? 'connected' : rawState.yougileStatus?.connected ? 'action_required' : 'not_connected',
      nextAction: rawState.yougileStatus?.configured ? next.yougileReady : rawState.yougileStatus?.connected ? next.yougileBoard : next.yougileConnect,
      primaryAction: { label: rawState.yougileStatus?.connected ? 'open' : 'connect', type: 'drawer', target: 'yougile' },
      hasLogs: false, hasHelp: true,
    },
    {
      id: 'trello', name: 'Trello', tag: 'tasks',
      description: 'Чтение выбранных досок, карточек и сроков. Обновление по кнопке.',
      connectionType: 'oauth',
      status: rawState.trelloStatus?.needs_reauthorization ? 'action_required' : rawState.trelloStatus?.connected ? 'connected' : 'not_connected',
      nextAction: rawState.trelloStatus?.connected ? next.trelloBoard : next.trelloConnect,
      primaryAction: { label: rawState.trelloStatus?.connected ? 'open' : 'connect', type: 'drawer', target: 'trello' },
      hasLogs: false, hasHelp: true,
    },
    {
      id: 'telegram',
      name: 'Telegram',
      tag: 'communication',
      description: 'Бот LocalOS для управления и отдельный канал/чат для постов.',
      connectionType: 'credentials',
      status: telegramReady ? 'connected' : telegramPartial ? 'action_required' : 'not_connected',
      nextAction: telegramReady ? next.telegramReady : !ownerBotConnected ? next.telegramBot : next.telegramTarget,
      primaryAction: { label: telegramReady ? 'check' : 'setup', type: 'drawer', target: 'telegram' },
      hasLogs: true,
      hasHelp: true,
    },
    {
      id: 'whatsapp',
      name: 'WhatsApp',
      tag: 'communication',
      description: 'Номер и WABA-доступ для сообщений клиентам.',
      connectionType: 'credentials',
      status: wabaConnected ? 'connected' : phoneAdded ? 'action_required' : 'not_connected',
      nextAction: wabaConnected ? next.whatsappReady : phoneAdded ? next.whatsappAccess : next.whatsappNumber,
      primaryAction: { label: wabaConnected ? 'check' : 'setup', type: 'drawer', target: 'whatsapp' },
      hasLogs: true,
      hasHelp: true,
    },
    {
      id: 'outreach_email',
      name: 'Email для аутрича',
      tag: 'communication',
      description: 'Личный или рабочий mailbox для одобренных цепочек и проверки ответов.',
      connectionType: 'credentials',
      status: emailReady ? 'connected' : emailSender ? 'action_required' : 'not_connected',
      nextAction: emailReady
        ? next.outreachReady
        : emailSender
          ? next.outreachRestore
          : next.emailConnect,
      primaryAction: { label: emailReady ? 'check' : 'setup', type: 'drawer', target: 'outreach_email' },
      hasLogs: true,
      hasHelp: true,
    },
    {
      id: 'outreach_vk',
      name: 'VK-сообщество для аутрича',
      tag: 'communication',
      description: 'Личный профиль для одобренных сообщений и проверки ответов.',
      connectionType: 'oauth',
      status: vkOutreachReady ? 'connected' : vkOutreachSender ? 'action_required' : 'not_connected',
      nextAction: vkOutreachReady
        ? next.outreachReady
        : vkOutreachSender
          ? next.outreachRestore
          : next.vkOutreachConnect,
      primaryAction: { label: vkOutreachReady ? 'check' : 'setup', type: 'drawer', target: 'outreach_vk' },
      hasLogs: true,
      hasHelp: true,
    },
    {
      id: 'outreach_max',
      name: 'MAX для аутрича',
      tag: 'communication',
      description: 'Ручная отправка из личного MAX-аккаунта с черновиками и историей в LocalOS.',
      connectionType: 'manual',
      status: maxOutreachSender ? 'manual' : 'not_connected',
      nextAction: maxOutreachSender
        ? next.maxReady.replace('{value}', () => maxOutreachSender.sender_identity || 'MAX')
        : next.maxConnect,
      primaryAction: { label: maxOutreachSender ? 'check' : 'setup', type: 'drawer', target: 'outreach_max' },
      hasLogs: true,
      hasHelp: true,
    },
    {
      id: 'google_sheets',
      name: 'Google Таблицы',
      tag: 'data',
      description: 'Чтение строк и подтверждаемые изменения таблиц агентами.',
      connectionType: 'oauth',
      status: googleSheetsConnected ? 'connected' : 'not_connected',
      nextAction: googleSheetsConnected
        ? googleSheetsIdentity
          ? next.sheetsReady.replace('{value}', () => googleSheetsIdentity)
          : next.sheetsUnknown
        : next.sheetsConnect,
      primaryAction: { label: googleSheetsConnected ? 'open' : 'connect', type: 'drawer', target: 'google_sheets' },
      hasLogs: true,
      hasHelp: true,
    },
    {
      id: 'google_business',
      name: 'Google Business',
      tag: 'maps',
      description: 'Карточка Google: чтение и правки через API после подтверждения.',
      connectionType: 'oauth',
      status: googleBusinessConnected ? 'connected' : googleBusinessAccount ? 'action_required' : 'not_connected',
      nextAction: googleBusinessConnected ? next.googleReady : next.googleConnect,
      primaryAction: { label: googleBusinessConnected ? 'sync' : 'setup', type: 'drawer', target: 'google_business' },
      hasLogs: true,
      hasHelp: true,
    },
    {
      id: 'vk',
      name: 'VK',
      tag: 'publishing',
      description: 'Посты в сообщество после подтверждения.',
      connectionType: 'oauth',
      status: vkOauthConnected
        ? socialConnectionStatus(vkReadiness, 'action_required')
        : vkAccount ? 'action_required' : 'not_connected',
      nextAction: vkOauthConnected && vkReadiness?.ready
        ? next.vkReady
        : vkAccount
          ? next.vkRenew
          : next.vkConnect,
      primaryAction: { label: vkOauthConnected && vkReadiness?.ready ? 'check' : vkAccount ? 'renew' : 'connect', type: 'drawer', target: 'vk' },
      hasLogs: true,
      hasHelp: true,
    },
    {
      id: 'meta',
      name: 'Meta',
      tag: 'publishing',
      description: 'Посты в Facebook Page и Instagram Professional после подтверждения.',
      connectionType: 'oauth',
      status: metaReady ? 'connected' : metaAccount ? 'action_required' : 'not_connected',
      nextAction: metaReady
        ? next.metaReady
        : metaBound
          ? next.metaInstagram
          : metaAccount
            ? next.metaPage
            : next.metaConnect,
      primaryAction: { label: metaReady ? 'check' : metaAccount ? 'finish' : 'connect', type: 'drawer', target: 'meta' },
      hasLogs: true,
      hasHelp: true,
    },
    {
      id: 'yandex_maps',
      name: 'Яндекс Карты',
      tag: 'maps',
      description: 'Тексты для карт с ручным финальным шагом.',
      connectionType: 'manual',
      status: socialConnectionStatus(yandexReadiness, 'manual'),
      nextAction: next.manual,
      primaryAction: { label: 'details', type: 'drawer', target: 'yandex_maps' },
      hasLogs: true,
      hasHelp: true,
    },
    {
      id: '2gis',
      name: '2ГИС',
      tag: 'maps',
      description: 'Подготовка материалов для карточки 2GIS.',
      connectionType: 'manual',
      status: socialConnectionStatus(twoGisReadiness, 'manual'),
      nextAction: next.manual,
      primaryAction: { label: 'details', type: 'drawer', target: '2gis' },
      hasLogs: true,
      hasHelp: true,
    },
    {
      id: 'yclients',
      name: 'YCLIENTS',
      tag: 'crm',
      description: 'Записи, услуги и оплаты для финансов.',
      connectionType: 'credentials',
      status: crmProviderStatus(yclientsProvider),
      nextAction: crmNextAction(yclientsProvider, 'YCLIENTS', next),
      primaryAction: { label: yclientsProvider?.connection?.status === 'connected' ? 'check' : 'connect', type: 'drawer', target: 'yclients' },
      hasLogs: true,
      hasHelp: true,
    },
    {
      id: 'altegio',
      name: 'Altegio',
      tag: 'crm',
      description: 'Записи и платежи филиала Altegio.',
      connectionType: 'credentials',
      status: crmProviderStatus(altegioProvider),
      nextAction: crmNextAction(altegioProvider, 'Altegio', next),
      primaryAction: { label: altegioProvider?.connection?.status === 'connected' ? 'check' : 'connect', type: 'drawer', target: 'altegio' },
      hasLogs: true,
      hasHelp: true,
    },
    {
      id: 'maton',
      name: 'Maton.ai',
      tag: 'automation',
      description: 'API-ключ для внешних сервисов и агентов.',
      connectionType: 'api_key',
      status: matonAccount ? 'connected' : 'not_connected',
      nextAction: matonAccount ? next.matonReady : next.matonConnect,
      primaryAction: { label: matonAccount ? 'check' : 'connect', type: 'drawer', target: 'maton' },
      hasLogs: true,
      hasHelp: true,
    },
  ];
};

export type ServiceGroupKey = 'owner' | 'maps' | 'publishing' | 'data';

export const serviceGroups: ServiceGroupKey[] = ['owner', 'maps', 'publishing', 'data'];

export const serviceGroup = (serviceId: string): ServiceGroupKey => {
  if (serviceId === 'telegram') return 'owner';
  if (['google_business', 'yandex_maps', '2gis'].includes(serviceId)) return 'maps';
  if (['whatsapp', 'outreach_email', 'outreach_vk', 'outreach_max', 'vk', 'meta'].includes(serviceId)) return 'publishing';
  return 'data';
};
