import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { useLatestCallback } from '@/hooks/useLatestCallback';
import { clientAgentActionsCopy } from '@/i18n/clientAgentActionsCopy';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { newAuth } from '@/lib/auth_new';
import { browserAuthenticationAvailable } from '@/lib/browserSessionFetch';
import { errorMessage } from '@/lib/errorMessage';
import { getAutomationAccessForBusiness } from '@/lib/subscriptionAccess';
import { cn } from '@/lib/utils';
import type { BusinessRecord } from '@/types/business';
import { Bot, ChevronDown, ChevronUp, Circle, Loader2, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AIAgentsManagement } from './AIAgentsManagement';

interface AIAgentSettingsProps {
  onSaved?: (config: string) => void;
  businessId: string | null;
  business: Partial<Pick<BusinessRecord, 'ai_agents_config' | 'ai_agent_enabled' | 'ai_agent_type' | 'ai_agent_restrictions' | 'ai_agent_id' | 'ai_agent_tone' | 'ai_agent_language' | 'subscription_access' | 'subscription_tier' | 'subscription_status' | 'subscription_ends_at'>> | null;
}

interface AgentConfig {
  enabled: boolean;
  agent_id: string | null;
  tone: string;
  language: string;
  variables: Record<string, string>;
}

const DEFAULT_AGENT_VALUE = '__default__';
const EMPTY_AGENT_FORM = {
  id: '',
  name: '',
  type: 'booking',
  description: '',
  personality: '',
  workflow: '',
  task: '',
  identity: '',
  speech_style: '',
  is_active: true,
};

export const AIAgentSettings = ({ businessId, business, onSaved }: AIAgentSettingsProps) => {
  const { language: interfaceLanguage, t } = useLanguage();
  const [required, signIn, saveFailed, updated, created, confirmDelete, deleteFailed, deleted] = clientAgentActionsCopy[interfaceLanguage];
  const automationAccess = getAutomationAccessForBusiness(business);
  const [agentsConfig, setAgentsConfig] = useState<Record<string, AgentConfig>>({});
  const [expandedAgents, setExpandedAgents] = useState<Set<string>>(new Set());
  const [availableAgents, setAvailableAgents] = useState<Array<typeof EMPTY_AGENT_FORM>>([]);
  const [editingAgentForm, setEditingAgentForm] = useState<typeof EMPTY_AGENT_FORM | null>(null);
  const [showAgentForm, setShowAgentForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingAgentForm, setSavingAgentForm] = useState(false);
  const { toast } = useToast();

  // ... (rest of constants)
  const TONE_OPTIONS = [
    { value: 'professional', label: t.dashboard.settings.ai.tones.professional },
    { value: 'friendly', label: t.dashboard.settings.ai.tones.friendly },
    { value: 'casual', label: t.dashboard.settings.ai.tones.casual },
    { value: 'formal', label: t.dashboard.settings.ai.tones.formal },
  ];

  const AGENT_TYPES = [
    {
      key: 'booking_agent',
      label: t.dashboard.settings.ai.types.booking,
      icon: Bot,
      description: t.dashboard.settings.ai.types.bookingDesc,
    },
    {
      key: 'marketing_agent',
      label: t.dashboard.settings.ai.types.marketing,
      icon: Zap,
      description: t.dashboard.settings.ai.types.marketingDesc,
    },
  ];

  const LANGUAGE_OPTIONS = [
    { value: 'ru', label: 'Русский' },
    { value: 'en', label: 'English' },
    { value: 'es', label: 'Español' },
    { value: 'de', label: 'Deutsch' },
    { value: 'fr', label: 'Français' },
    { value: 'tr', label: 'Türkçe' },
    { value: 'hy', label: 'Հայերեն' },
    { value: 'kk', label: 'Қазақша' },
  ];



  const loadAgentConfigs = useLatestCallback((businessData: NonNullable<AIAgentSettingsProps['business']>) => {
    const newConfigs: Record<string, AgentConfig> = {};

    // Try loading from new ai_agents_config field
    if (businessData.ai_agents_config) {
      try {
        const parsed = typeof businessData.ai_agents_config === 'string'
          ? JSON.parse(businessData.ai_agents_config)
          : businessData.ai_agents_config;
        Object.assign(newConfigs, parsed);
      } catch (e) {
        console.error('Error parsing ai_agents_config:', e);
      }
    }

    // Fallback to old schema for backwards compatibility
    if (Object.keys(newConfigs).length === 0 && businessData.ai_agent_enabled) {
      const agentType = businessData.ai_agent_type || 'booking';
      const restrictions = businessData.ai_agent_restrictions;
      let variables = {};
      try {
        variables = restrictions ? JSON.parse(restrictions) : {};
      } catch {
        // Malformed legacy restrictions fall back to an empty variable set.
      }

      newConfigs[`${agentType}_agent`] = {
        enabled: true,
        agent_id: businessData.ai_agent_id || null,
        tone: businessData.ai_agent_tone || 'professional',
        language: businessData.ai_agent_language || interfaceLanguage,
        variables,
      };
    }

    // Initialize missing agents with defaults
    AGENT_TYPES.forEach(({ key }) => {
      if (!newConfigs[key]) {
        newConfigs[key] = {
          enabled: false,
          agent_id: null,
          tone: 'professional',
          language: interfaceLanguage,
          variables: {},
        };
      }
    });

    setAgentsConfig(newConfigs);

    // Auto-expand enabled agents
    const enabled = new Set(
      Object.entries(newConfigs)
        .filter(([_, config]) => config.enabled)
        .map(([key]) => key)
    );
    setExpandedAgents(enabled);
  });

  const loadAvailableAgents = useLatestCallback(async () => {
    try {
      const token = await newAuth.getToken();
      if (!browserAuthenticationAvailable(token)) return;

      const url = businessId
        ? `/api/business/${businessId}/ai-agents/manage`
        : '/api/admin/ai-agents';
      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setAvailableAgents(Array.isArray(data.agents) ? data.agents : []);
      }
    } catch (error) {
      console.error('Error loading agents:', error);
    }
  });

  useEffect(() => {
    loadAvailableAgents();
    if (business) {
      loadAgentConfigs(business);
    }
  }, [business, interfaceLanguage, loadAgentConfigs, loadAvailableAgents]);

  const resetAgentForm = () => {
    setEditingAgentForm({ ...EMPTY_AGENT_FORM });
  };

  const openCreateAgentForm = () => {
    resetAgentForm();
    setShowAgentForm(true);
  };

  const openEditAgentForm = (agent: typeof EMPTY_AGENT_FORM) => {
    setEditingAgentForm({
      id: agent.id,
      name: agent.name || '',
      type: agent.type || 'booking',
      description: agent.description || '',
      personality: agent.personality || '',
      workflow: agent.workflow || '',
      task: agent.task || '',
      identity: agent.identity || '',
      speech_style: agent.speech_style || '',
      is_active: agent.is_active !== false,
    });
    setShowAgentForm(true);
  };

  const saveAgentForm = async () => {
    if (!businessId) {
      toast({ title: t.common.error, description: t.dashboard.settings.telegram.selectBusiness, variant: 'destructive' });
      return;
    }
    if (!editingAgentForm?.name?.trim() || !editingAgentForm?.type?.trim()) {
      toast({ title: t.common.error, description: required, variant: 'destructive' });
      return;
    }
    setSavingAgentForm(true);
    try {
      const token = await newAuth.getToken();
      if (!browserAuthenticationAvailable(token)) throw new Error(signIn);
      const isEdit = Boolean(editingAgentForm.id);
      const url = isEdit
        ? `/api/business/${businessId}/ai-agents/manage/${editingAgentForm.id}`
        : `/api/business/${businessId}/ai-agents/manage`;
      const response = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(editingAgentForm),
      });
      const data = await response.json();
      if (!response.ok || data?.success === false) {
        throw new Error(data?.error || saveFailed);
      }
      toast({ title: t.common.success, description: isEdit ? updated : created });
      setShowAgentForm(false);
      resetAgentForm();
      await loadAvailableAgents();
    } catch (e: unknown) {
      toast({ title: t.common.error, description: errorMessage(e) || saveFailed, variant: 'destructive' });
    } finally {
      setSavingAgentForm(false);
    }
  };

  const deleteOwnAgent = async (agentId: string) => {
    if (!businessId) return;
    const ok = window.confirm(confirmDelete);
    if (!ok) return;
    try {
      const token = await newAuth.getToken();
      if (!browserAuthenticationAvailable(token)) throw new Error(signIn);
      const response = await fetch(`/api/business/${businessId}/ai-agents/manage/${agentId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok || data?.success === false) {
        throw new Error(data?.error || deleteFailed);
      }
      toast({ title: t.common.success, description: deleted });
      await loadAvailableAgents();
    } catch (e: unknown) {
      toast({ title: t.common.error, description: errorMessage(e) || deleteFailed, variant: 'destructive' });
    }
  };

  const toggleAgent = (agentKey: string) => {
    setAgentsConfig(prev => ({
      ...prev,
      [agentKey]: {
        ...prev[agentKey],
        enabled: !prev[agentKey]?.enabled,
      },
    }));

    // Auto-expand when enabling
    if (!agentsConfig[agentKey]?.enabled) {
      setExpandedAgents(prev => new Set(prev).add(agentKey));
    }
  };

  const toggleExpand = (agentKey: string) => {
    setExpandedAgents(prev => {
      const next = new Set(prev);
      if (next.has(agentKey)) {
        next.delete(agentKey);
      } else {
        next.add(agentKey);
      }
      return next;
    });
  };

  const updateAgentConfig = (agentKey: string, updates: Partial<AgentConfig>) => {
    setAgentsConfig(prev => ({
      ...prev,
      [agentKey]: {
        ...prev[agentKey],
        ...updates,
      },
    }));
  };

  const handleSave = async () => {
    if (!businessId) {
      toast({
        title: t.common.error,
        description: t.dashboard.settings.telegram.selectBusiness,
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    try {
      const token = await newAuth.getToken();
      if (!browserAuthenticationAvailable(token)) {
        toast({ title: t.common.error, description: t.common.error, variant: 'destructive' });
        return;
      }

      const response = await fetch('/api/business/profile', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          business_id: businessId,
          ai_agents_config: JSON.stringify(agentsConfig),
        }),
      });

      const data = await response.json();

      if (response.ok) {
        onSaved?.(JSON.stringify(agentsConfig));
        toast({ title: t.common.success, description: t.dashboard.settings.ai.saved });
      } else {
        toast({ title: t.common.error, description: data.error || t.common.error, variant: 'destructive' });
      }
    } catch (error) {
      toast({ title: t.common.error, description: t.common.error, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const activeCount = Object.values(agentsConfig).filter(c => c.enabled).length;

  if (!automationAccess.automationAllowed) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900">
        {automationAccess.message || 'Автоматизация доступна только после оплаты тарифа.'}
      </div>
    );
  }

  return (
    <div className="space-y-5 p-5">
      <div className={cn(
        "rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
      )}>
        <div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-slate-950">
                {t.dashboard.settings.ai.title}
              </h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {t.dashboard.settings.ai.subtitle}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-right">
              <div className="text-2xl font-semibold text-slate-950">{activeCount}/{AGENT_TYPES.length}</div>
              <div className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{t.dashboard.settings.ai.active}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Agent Cards Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {AGENT_TYPES.map(({ key, label, icon: Icon, description }) => {
          const config: AgentConfig = agentsConfig[key] || {
            enabled: false,
            agent_id: null,
            tone: 'professional',
            language: interfaceLanguage,
            variables: {},
          };
          const isExpanded = expandedAgents.has(key);
          const agentTypeKey = key.replace('_agent', '');

          return (
            <div
              key={key}
              className={`group relative overflow-hidden rounded-3xl border transition-all duration-300 ${config.enabled
                ? 'border-emerald-200 bg-emerald-50/50 shadow-sm'
                : 'border-slate-200 bg-white shadow-sm hover:border-slate-300'
                }`}
            >
              {config.enabled && (
                <div className="absolute inset-0 bg-emerald-50/60"></div>
              )}

              <div className="relative z-10 bg-white/85 p-5">
                {/* Card Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-slate-700">
                      <Icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="mb-1 text-lg font-semibold text-slate-950">{label}</h3>
                      <p className="text-sm leading-6 text-slate-600">{description}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Switch
                      checked={config.enabled}
                      onCheckedChange={() => toggleAgent(key)}
                      className="data-[state=checked]:bg-emerald-600"
                    />
                    <div className="flex items-center gap-2">
                      <Circle className={`w-2 h-2 ${config.enabled ? 'fill-emerald-500 text-emerald-500' : 'fill-slate-300 text-slate-300'}`} />
                      <span className={`text-xs font-semibold uppercase tracking-wide ${config.enabled ? 'text-emerald-700' : 'text-slate-500'}`}>
                        {config.enabled ? t.dashboard.settings.ai.status.active : t.dashboard.settings.ai.status.disabled}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Draft settings remain editable while automatic replies are disabled. */}
                {(
                  <>
                    <button
                      onClick={() => toggleExpand(key)}
                      className="mb-4 flex w-full items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-left transition-colors hover:bg-slate-100"
                    >
                      <span className="font-semibold text-slate-700">{t.dashboard.settings.ai.agentSettings}</span>
                      {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </button>

                    {isExpanded && (
                      <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 animate-in slide-in-from-top duration-300">
                        {/* Tone Selection */}
                        <div className="space-y-2">
                          <Label className="text-sm font-semibold text-slate-700">{t.dashboard.settings.ai.tone}</Label>
                          <Select
                            value={config.tone}
                            onValueChange={(value) => updateAgentConfig(key, { tone: value })}
                          >
                            <SelectTrigger className="border-slate-200 bg-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {TONE_OPTIONS.map(opt => (
                                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Language Selection */}
                        <div className="space-y-2">
                          <Label className="text-sm font-semibold text-slate-700">{t.dashboard.settings.ai.language}</Label>
                          <Select
                            value={config.language}
                            onValueChange={(value) => updateAgentConfig(key, { language: value })}
                          >
                            <SelectTrigger className="border-slate-200 bg-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {LANGUAGE_OPTIONS.map(opt => (
                                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Agent Selection */}
                        <div className="space-y-2">
                          <Label className="text-sm font-semibold text-slate-700">{t.dashboard.settings.ai.selectAgent}</Label>
                          <Select
                            value={config.agent_id || DEFAULT_AGENT_VALUE}
                            onValueChange={(value) =>
                              updateAgentConfig(key, { agent_id: value === DEFAULT_AGENT_VALUE ? null : value })
                            }
                          >
                            <SelectTrigger className="border-slate-200 bg-white">
                              <SelectValue placeholder={t.dashboard.settings.ai.defaultAgent} />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={DEFAULT_AGENT_VALUE}>{t.dashboard.settings.ai.defaultAgent}</SelectItem>
                              {availableAgents
                                .filter(a => a && a.type === agentTypeKey && a.is_active)
                                .map(agent => (
                                  <SelectItem key={agent.id} value={agent.id}>
                                    {agent.name}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Variables (Future Enhancement) */}
                        {Object.keys(config.variables || {}).length > 0 && (
                          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                            <Label className="text-sm font-semibold text-amber-900 mb-2 block">{t.dashboard.settings.ai.variables}</Label>
                            <div className="space-y-2">
                              {Object.entries(config.variables).map(([varKey, varValue]) => (
                                <div key={varKey} className="flex items-center gap-2">
                                  <Label className="text-xs text-amber-800 flex-1">{varKey}:</Label>
                                  <Input
                                    value={String(varValue || '')}
                                    onChange={(e) =>
                                      updateAgentConfig(key, {
                                        variables: { ...config.variables, [varKey]: e.target.value },
                                      })
                                    }
                                    className="flex-[2] text-sm"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Save Button */}
      <div className="flex justify-end border-t border-slate-100 pt-5">
        <Button
          onClick={handleSave}
          disabled={saving}
          size="lg"
          className="bg-slate-900 px-8 font-semibold text-white shadow-sm hover:bg-slate-800"
        >
          {saving ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              {t.dashboard.settings.ai.saving}
            </>
          ) : (
            t.dashboard.settings.ai.save
          )}
        </Button>
      </div>

      <AIAgentsManagement mode="business" businessId={businessId} />
    </div>
  );
};
