import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';
import {
	BadgeCheck,
	CalendarDays,
	CircleDollarSign,
	Edit3,
	Loader2,
	MessageSquareText,
	PackageCheck,
	Plus,
	RefreshCcw,
	Save,
	Sparkles,
	TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';

import {
	DashboardCompactMetricsRow,
	DashboardEmptyState,
	DashboardPageHeader,
	DashboardSection,
} from '@/components/dashboard/DashboardPrimitives';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { averageTicketFeedbackCopy } from '@/i18n/averageTicketFeedbackCopy';
import { averageTicketDetailsCopy } from '@/i18n/averageTicketDetailsCopy';
import { averageTicketAddLinkCopy, averageTicketFormCopy } from '@/i18n/averageTicketFormCopy';
import { averageTicketDailyCopy } from '@/i18n/averageTicketDailyCopy';
import { averageTicketMatrixCopy } from '@/i18n/averageTicketMatrixCopy';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { getDemoWorkspaceCopy } from '@/i18n/demoWorkspaceCopy';
import { newAuth } from '@/lib/auth_new';
import { DemoAverageTicketPage } from './demo/DemoAverageTicketPage';

type OutletContext = {
  currentBusinessId?: string | null;
  user?: { id?: string; demo_mode?: boolean } | null;
};

type ServiceItem = {
  id: string;
  category: string;
  name: string;
  optimized_name?: string;
  price?: string;
};

type AverageTicketAddon = {
  id: string;
  service_id: string;
  service: string;
  category: string;
  price: string;
  offer_timing: string;
  priority: string;
  compatibility: string;
  reason: string;
  admin_script: string;
  master_script: string;
  expected_effect: string;
  status: string;
  main_service_id?: string;
  main_service?: string;
  main_category?: string;
};

type AverageTicketRow = {
  main_service_id: string;
  main_service: string;
  main_category: string;
  recommended_addons: AverageTicketAddon[];
};

type AverageTicketPackage = {
  id?: string;
  name?: string;
  services?: string[];
  service_ids?: string[];
  service_names?: string[];
  base_total?: number;
  package_price?: number | null;
  bonus_text?: string;
  positioning?: string;
  offer_timing?: string;
  script?: string;
  status?: string;
};

type AverageTicketMatrix = {
  business_knowledge_sources?: {id:string;label?:string;source:string;href:string}[];
  upsell_matrix?: AverageTicketRow[];
  cross_sell_pairs?: Array<{
    from_category?: string;
    to_category?: string;
    reason?: string;
    status?: string;
  }>;
  packages?: AverageTicketPackage[];
  risks?: string[];
  implementation_priorities?: string[];
  generation_mode?: string;
  generation_note?: string;
};

type LatestMatrix = {
  id: string;
  status: string;
  matrix: AverageTicketMatrix;
  generated_at?: string;
  updated_at?: string;
};

type AverageTicketStats = {
  main_services?: number;
  links?: number;
  active_links?: number;
  accepted_links?: number;
  packages?: number;
  cross_sell_pairs?: number;
};

type AverageTicketEvent = {
  id?: string;
  event_type: string;
  link_id?: string;
  package_id?: string;
  booking_id?: string;
  amount?: number | null;
};

type DailyPlanItem = {
  booking_id: string;
  time?: string | null;
  client?: string;
  service_id?: string;
  service_name?: string;
  master_id?: string;
  status?: string;
  recommendations: AverageTicketAddon[];
  events: AverageTicketEvent[];
};

type AverageTicketKpis = {
  average_ticket?: number | null;
  average_ticket_delta_30d?: number | null;
  add_on_rate?: number | null;
  upsell_conversion?: number | null;
  cross_sell_rate?: number | null;
  package_sales?: number | null;
  package_conversion?: number | null;
  upsell_revenue?: number | null;
  potential_growth?: number | null;
  average_ticket_with_upsell?: number | null;
  average_ticket_without_upsell?: number | null;
  events?: Record<string, number>;
  by_master?: Array<{ master_id: string; offered: number; bought: number; conversion?: number | null }>;
  by_category?: Array<{ category: string; offered: number; bought: number; conversion?: number | null }>;
};

type AverageTicketOverview = {
  services_count?: number;
  services?: ServiceItem[];
  latest_matrix?: LatestMatrix | null;
  stats?: AverageTicketStats;
  kpis?: AverageTicketKpis;
  daily_plan?: DailyPlanItem[];
  packages?: AverageTicketPackage[];
};

type LinkWithRow = {
  row: AverageTicketRow;
  addon: AverageTicketAddon;
};

const serviceName = (item?: ServiceItem) => item?.optimized_name || item?.name || '';

const flattenLinks = (matrix?: AverageTicketMatrix | null): LinkWithRow[] => {
  const rows = Array.isArray(matrix?.upsell_matrix) ? matrix.upsell_matrix : [];
  return rows.flatMap((row) =>
    (Array.isArray(row.recommended_addons) ? row.recommended_addons : []).map((addon) => ({
      row,
      addon,
    })),
  );
};

const emptyLinkDraft: AverageTicketAddon = {
  id: '',
  service_id: '',
  service: '',
  category: '',
  price: '',
  offer_timing: 'during_visit',
  priority: 'medium',
  compatibility: 'same_visit',
  reason: '',
  admin_script: '',
  master_script: '',
  expected_effect: 'add_on',
  status: 'draft',
};

export const AverageTicketPage = () => {
  const { currentBusinessId, user } = useOutletContext<OutletContext>();
  const { language } = useLanguage();

  if (user?.demo_mode && currentBusinessId) {
    return <DemoAverageTicketPage key={JSON.stringify([currentBusinessId, user.id, language])} />;
  }

  return <BusinessAverageTicketPage key={JSON.stringify([currentBusinessId, user?.id])} />;
};

const BusinessAverageTicketPage = () => {
  const { currentBusinessId, user } = useOutletContext<OutletContext>();
  const currentScope=useRef(currentBusinessId); currentScope.current=currentBusinessId;
  const isDemoMode = Boolean(user?.demo_mode);
  const { toast } = useToast();
  const { language, t } = useLanguage();
  const copy = getDemoWorkspaceCopy(language).averageTicket;
  const number = localizedNumberFormat(language);
  const currency = localizedNumberFormat(language, { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
  const percent = localizedNumberFormat(language, { style: 'percent', maximumFractionDigits: 2 });
  const money = (value?: number | null) => value == null ? '—' : currency.format(value);
  const pct = (value?: number | null) => value == null ? '—' : percent.format(value / 100);

  const [
    daily, matrixTitle, scripts, bundles, beforeVisit, duringVisit, checkout, nextVisit,
    sameVisit, consultation, avoid, draft, active, disabled, primary, addOn, timing,
    compatibility, status, actions, editLabel, disable, enable, noPrice,
  ] = averageTicketMatrixCopy[language];
  const [
    dailyDescription, noTime, clientLabel, noService, booking, offer, offered, bought,
    declined, booked, noBookings, noBookingsHelp, outcomeError, retryOutcome,
  ] = averageTicketDailyCopy[language];
  const [
    editLinkTitle, reasonLabel, adminScript, specialistScript, addLinkTitle, linkHelp,
    chooseService, addOnService, chooseAddOn, editBundle, newBundle, bundleHelp,
    bundleName, serviceIds, bundlePrice, bonus, positioning, salesScript, saveBundle, createBundle,
  ] = averageTicketFormCopy[language];
  const [
    sources, sourcesHelp, activePairs, scriptsHelp, receptionist, specialist, noScript,
    bundlesHelp, unnamedBundle, noPositioning, noServices, listTotal, noBundles,
    noBundlesHelp, conversionsHelp, priorities,
  ] = averageTicketDetailsCopy[language];
  const [
    fallbackTitle, generatedTitle, fallbackHelp, reviewDraft, generateError, saveLinkError,
    addLinkError, checkServices, bundleError, checkBundle, confirmLabel, confirmError,
    rejectLabel, rejectError, renewApproval,
  ] = averageTicketFeedbackCopy[language];
  const timingLabel: Record<string, string> = { before_visit: beforeVisit, during_visit: duringVisit, checkout, next_visit: nextVisit };
  const compatibilityLabel: Record<string, string> = { same_visit: sameVisit, next_visit: nextVisit, consultation_required: consultation, avoid };
  const statusLabel: Record<string, string> = { draft, active, disabled };

  const [overview, setOverview] = useState<AverageTicketOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editLink, setEditLink] = useState<LinkWithRow | null>(null);
  const [editDraft, setEditDraft] = useState<AverageTicketAddon>(emptyLinkDraft);
  const [manualLinkOpen, setManualLinkOpen] = useState(false);
  const [manualLink, setManualLink] = useState({
    main_service_id: '',
    addon_service_id: '',
    reason: '',
    admin_script: '',
    master_script: '',
    offer_timing: 'during_visit',
    compatibility: 'same_visit',
    status: 'draft',
  });
  const [policyApproval, setPolicyApproval] = useState<{ id: string; text: string; businessId: string } | null>(null);
  useEffect(() => { setPolicyApproval(null); setOverview(null); }, [currentBusinessId]);
  const [packageOpen, setPackageOpen] = useState(false);
  const [packageDraft, setPackageDraft] = useState({
    name: '',
    service_ids: '',
    package_price: '',
    bonus_text: '',
    positioning: '',
    script: '',
    status: 'draft',
  });
  const [editingPackageId, setEditingPackageId] = useState<string | null>(null);

  const matrix = overview?.latest_matrix?.matrix || null;
  const links = useMemo(() => flattenLinks(matrix), [matrix]);
  const services = Array.isArray(overview?.services) ? overview.services : [];
  const activeLinks = overview?.stats?.active_links || 0;
  const totalLinks = overview?.stats?.links || 0;
  const packages = Array.isArray(overview?.packages)
    ? overview.packages
    : Array.isArray(matrix?.packages) ? matrix.packages : [];

  const loadOverview = useCallback(async () => {
    if (!currentBusinessId) return;
    if (isDemoMode) {
      setOverview({ services: [], latest_matrix: null, stats: {}, kpis: {}, daily_plan: [], packages: [] });
      return;
    }
    setLoading(true);
    try {
      const data = await newAuth.makeRequest(`/average-ticket/overview?business_id=${encodeURIComponent(currentBusinessId)}`);
      if (currentScope.current===currentBusinessId) setOverview(data);
    } catch (error) {
      toast({
        title: copy.loadError,
        description: language === 'ru' && error instanceof Error ? error.message : copy.retry,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [copy.loadError, copy.retry, currentBusinessId, isDemoMode, language, toast]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const refreshFromResponse = (data: AverageTicketOverview) => {
    setOverview((previous) => ({
      ...(previous || {}),
      latest_matrix: data.latest_matrix ?? previous?.latest_matrix,
      stats: data.stats ?? previous?.stats,
      kpis: data.kpis ?? previous?.kpis,
      packages: data.packages ?? previous?.packages,
    }));
  };

  const generateMatrix = async () => {
    if (!currentBusinessId) return;
    setGenerating(true);
    try {
      const data = await newAuth.makeRequest('/average-ticket/generate', {
        method: 'POST',
        body: JSON.stringify({ business_id: currentBusinessId, language }),
      });
      refreshFromResponse(data);
      toast({
        title: data.generation_mode === 'fallback' ? fallbackTitle : generatedTitle,
        description: data.generation_mode === 'fallback'
          ? fallbackHelp
          : reviewDraft,
      });
      void loadOverview();
    } catch (error) {
      toast({
        title: generateError,
        description: language === 'ru' && error instanceof Error ? error.message : retryOutcome,
        variant: 'destructive',
      });
    } finally {
      setGenerating(false);
    }
  };

  const patchLink = async (payload: Record<string, string>) => {
    if (!currentBusinessId || !overview?.latest_matrix?.id) return;
    setSaving(true);
    try {
      const data = await newAuth.makeRequest(`/average-ticket/matrix/${overview.latest_matrix.id}/link?business_id=${encodeURIComponent(currentBusinessId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ ...payload, request_id: crypto.randomUUID() }),
      });
      if (data.status === 'approval_required' && data.approval?.action_id) setPolicyApproval({ id: data.approval.action_id, text: data.chat_response, businessId: currentBusinessId });
      else refreshFromResponse(data);
      setEditLink(null);
    } catch (error) {
      toast({
        title: saveLinkError,
        description: language === 'ru' && error instanceof Error ? error.message : retryOutcome,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const createManualLink = async () => {
    if (!currentBusinessId || !overview?.latest_matrix?.id) return;
    setSaving(true);
    try {
      const data = await newAuth.makeRequest(`/average-ticket/matrix/${overview.latest_matrix.id}/link?business_id=${encodeURIComponent(currentBusinessId)}`, {
        method: 'POST',
        body: JSON.stringify({ ...manualLink, request_id: crypto.randomUUID() }),
      });
      if (data.status === 'approval_required' && data.approval?.action_id) setPolicyApproval({ id: data.approval.action_id, text: data.chat_response, businessId: currentBusinessId });
      else refreshFromResponse(data);
      setManualLinkOpen(false);
    } catch (error) {
      toast({
        title: addLinkError,
        description: language === 'ru' && error instanceof Error ? error.message : checkServices,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const savePackage = async () => {
    if (!currentBusinessId) return;
    setSaving(true);
    try {
      const endpoint = editingPackageId
        ? `/average-ticket/packages/${editingPackageId}?business_id=${encodeURIComponent(currentBusinessId)}`
        : `/average-ticket/packages?business_id=${encodeURIComponent(currentBusinessId)}`;
      const data = await newAuth.makeRequest(endpoint, {
        method: editingPackageId ? 'PATCH' : 'POST',
        body: JSON.stringify({
          ...packageDraft,
          service_ids: packageDraft.service_ids.split(',').map((item) => item.trim()).filter(Boolean),
        }),
      });
      refreshFromResponse(data);
      setPackageOpen(false);
      setEditingPackageId(null);
      setPackageDraft({ name: '', service_ids: '', package_price: '', bonus_text: '', positioning: '', script: '', status: 'draft' });
    } catch (error) {
      toast({
        title: bundleError,
        description: language === 'ru' && error instanceof Error ? error.message : checkBundle,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const openPackageEditor = (item?: AverageTicketPackage) => {
    setEditingPackageId(item?.id || null);
    setPackageDraft({
      name: item?.name || '',
      service_ids: (item?.service_ids || []).join(', '),
      package_price: item?.package_price == null ? '' : String(item.package_price),
      bonus_text: item?.bonus_text || '',
      positioning: item?.positioning || '',
      script: item?.script || '',
      status: item?.status || 'draft',
    });
    setPackageOpen(true);
  };

  const recordEvent = async (eventType: string, item: DailyPlanItem, addon: AverageTicketAddon) => {
    if (!currentBusinessId) return;
    setSaving(true);
    try {
      await newAuth.makeRequest(`/average-ticket/events?business_id=${encodeURIComponent(currentBusinessId)}`, {
        method: 'POST',
        body: JSON.stringify({
          event_type: eventType,
          request_id: crypto.randomUUID(),
          matrix_id: overview?.latest_matrix?.id,
          link_id: addon.id,
          booking_id: item.booking_id,
          main_service_id: item.service_id || addon.main_service_id,
          addon_service_id: addon.service_id,
          master_id: item.master_id,
          client_name: item.client,
          amount: eventType === 'bought' ? addon.price : undefined,
        }),
      });
      await loadOverview();
    } catch (error) {
      toast({
        title: outcomeError,
        description: language === 'ru' && error instanceof Error ? error.message : retryOutcome,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (link: LinkWithRow) => {
    setEditLink(link);
    setEditDraft({
      ...emptyLinkDraft,
      ...link.addon,
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10">
      {policyApproval && policyApproval.businessId === currentBusinessId && <section className="space-y-3 rounded-xl border bg-card p-4"><p className="whitespace-pre-wrap">{policyApproval.text}</p><Button disabled={saving} onClick={async () => { setSaving(true); try { const result = await newAuth.makeRequest(`/operator/actions/${policyApproval.id}/confirm`, { method: 'POST', body: JSON.stringify({ business_id: currentBusinessId }) }); if (result.status === 'blocked' || result.operator_result?.status === 'blocked') throw new Error(result.chat_response || result.operator_result?.chat_response || renewApproval); setPolicyApproval(null); await loadOverview(); } catch (error) { toast({ title: confirmError, description: language === 'ru' && error instanceof Error ? error.message : retryOutcome, variant: 'destructive' }); } finally { setSaving(false); } }}>{confirmLabel}</Button><Button variant="outline" disabled={saving} onClick={async () => { setSaving(true); try { await newAuth.makeRequest(`/operator/actions/${policyApproval.id}/reject`, { method: 'POST', body: JSON.stringify({ business_id: currentBusinessId }) }); setPolicyApproval(null); } catch (error) { toast({ title: rejectError, description: language === 'ru' && error instanceof Error ? error.message : retryOutcome, variant: 'destructive' }); } finally { setSaving(false); } }}>{rejectLabel}</Button></section>}

      <DashboardPageHeader
        eyebrow="LocalOS"
        title={copy.title}
        description={copy.description}
        icon={CircleDollarSign}
        actions={
          <>
            <Button variant="outline" className="gap-2" onClick={() => setManualLinkOpen(true)} disabled={!matrix}>
              <Plus className="h-4 w-4" />
              {copy.link}
            </Button>
            <Button asChild variant="outline" className="gap-2">
              <Link to="/dashboard/finance">
                <TrendingUp className="h-4 w-4" />
                {copy.finance}
              </Link>
            </Button>
            <Button variant="outline" className="gap-2" onClick={loadOverview} disabled={loading || !currentBusinessId}>
              <RefreshCcw className="h-4 w-4" />
              {copy.refresh}
            </Button>
            <Button className="gap-2" onClick={generateMatrix} disabled={generating || !currentBusinessId}>
              {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {copy.generate}
            </Button>
          </>
        }
      />

      {!currentBusinessId ? (
        <DashboardEmptyState title={copy.chooseBusiness} description={copy.chooseBusinessDescription} />
      ) : (
        <>
          <DashboardCompactMetricsRow
            items={[
              { label: copy.averageTicket, value: money(overview?.kpis?.average_ticket), hint: `${copy.averageTicketHint}: ${pct(overview?.kpis?.average_ticket_delta_30d)}` },
              { label: copy.addOnRate, value: pct(overview?.kpis?.add_on_rate), hint: copy.addOnRateHint },
              { label: copy.upsellRevenue, value: money(overview?.kpis?.upsell_revenue), hint: copy.upsellRevenueHint, tone: overview?.kpis?.upsell_revenue ? 'positive' : 'default' },
              { label: copy.packages, value: number.format(overview?.kpis?.package_sales ?? 0), hint: `${copy.conversion}: ${pct(overview?.kpis?.package_conversion)}` },
              { label: copy.potential, value: money(overview?.kpis?.potential_growth), hint: copy.potentialHint },
            ]}
          />

          {loading ? (
            <DashboardSection>
              <div className="flex items-center justify-center py-12 text-sm text-slate-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                {t.common.loading}
              </div>
            </DashboardSection>
          ) : !matrix ? (
            <DashboardEmptyState
              title={copy.emptyTitle}
              description={copy.emptyDescription}
              action={<Button className="gap-2" onClick={generateMatrix} disabled={generating}><Sparkles className="h-4 w-4" />{copy.generateDraft}</Button>}
            />
          ) : (
            <Tabs defaultValue="daily" className="space-y-6">
              {!!matrix.business_knowledge_sources?.length && <details className="rounded-xl border p-4 text-sm"><summary className="cursor-pointer focus-visible:ring-2 focus-visible:ring-ring">{sources}</summary><ul className="mt-3 grid gap-2">{matrix.business_knowledge_sources.map(source=><li key={source.id}><Link className="underline" to={source.href}>{source.label||source.source}</Link></li>)}</ul><p className="mt-3 text-muted-foreground">{sourcesHelp}</p></details>}
              <TabsList aria-label={copy.title} className="grid w-full grid-cols-2 lg:w-auto lg:grid-cols-4">
                <TabsTrigger value="daily">{daily}</TabsTrigger>
                <TabsTrigger value="matrix">{matrixTitle}</TabsTrigger>
                <TabsTrigger value="scripts">{scripts}</TabsTrigger>
                <TabsTrigger value="packages">{bundles}</TabsTrigger>
              </TabsList>

              <TabsContent value="daily" className="space-y-6">
                <DashboardSection
                  title={daily}
                  description={dailyDescription}
                >
                  {(overview?.daily_plan || []).length > 0 ? (
                    <div className="grid gap-3">
                      {(overview?.daily_plan || []).map((item) => (
                        <div key={item.booking_id} className="rounded-lg border border-slate-200 p-4">
                          <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                            <div>
                              <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                                <CalendarDays className="h-4 w-4 text-slate-400" />
                                {item.time || noTime} · {item.client || clientLabel}
                              </div>
                              <div className="mt-1 text-sm text-slate-600">{item.service_name || noService}</div>
                            </div>
                            <Badge variant="outline">{item.status || booking}</Badge>
                          </div>
                          <div className="mt-4 grid gap-3">
                            {(Array.isArray(item.recommendations) ? item.recommendations : []).map((addon) => (
                              <div key={`${item.booking_id}-${addon.id}`} className="rounded-lg bg-slate-50 p-3">
                                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                                  <div className="max-w-3xl">
                                    <div className="font-medium text-slate-950">{offer.replace('{service}', () => addon.service)}</div>
                                    <div className="mt-1 text-xs text-slate-500">{timingLabel[addon.offer_timing] || addon.offer_timing} · {addon.price || noPrice}</div>
                                    <p className="mt-2 text-sm leading-6 text-slate-700">{addon.admin_script || addon.master_script || addon.reason}</p>
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    <Button size="sm" variant="outline" disabled={saving} onClick={() => recordEvent('offered', item, addon)}>{offered}</Button>
                                    <Button size="sm" disabled={saving} onClick={() => recordEvent('bought', item, addon)}>{bought}</Button>
                                    <Button size="sm" variant="ghost" disabled={saving} onClick={() => recordEvent('declined', item, addon)}>{declined}</Button>
                                    <Button size="sm" variant="outline" disabled={saving} onClick={() => recordEvent('next_visit_booked', item, addon)}>{booked}</Button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <DashboardEmptyState
                      title={noBookings}
                      description={noBookingsHelp}
                    />
                  )}
                </DashboardSection>
              </TabsContent>

              <TabsContent value="matrix" className="space-y-6">
                <DashboardSection
                  title={matrixTitle}
                  description={activePairs.replace('{count}', `${activeLinks}/${totalLinks}`)}
                >
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{primary}</TableHead>
                          <TableHead>{addOn}</TableHead>
                          <TableHead>{timing}</TableHead>
                          <TableHead>{compatibility}</TableHead>
                          <TableHead>{status}</TableHead>
                          <TableHead className="text-right">{actions}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {links.map((link) => (
                          <TableRow key={link.addon.id}>
                            <TableCell className="min-w-64 align-top">
                              <div className="font-medium text-slate-950">{link.row.main_service}</div>
                              <div className="text-xs text-slate-500">{link.row.main_category}</div>
                            </TableCell>
                            <TableCell className="min-w-72 align-top">
                              <div className="font-medium text-slate-950">{link.addon.service}</div>
                              <div className="text-xs text-slate-500">{link.addon.category} · {link.addon.price || noPrice}</div>
                              <p className="mt-2 text-sm leading-6 text-slate-600">{link.addon.reason}</p>
                            </TableCell>
                            <TableCell className="align-top">{timingLabel[link.addon.offer_timing] || link.addon.offer_timing}</TableCell>
                            <TableCell className="align-top">{compatibilityLabel[link.addon.compatibility] || link.addon.compatibility}</TableCell>
                            <TableCell className="align-top">
                              <Badge variant={link.addon.status === 'active' ? 'default' : link.addon.status === 'disabled' ? 'secondary' : 'outline'}>
                                {statusLabel[link.addon.status] || link.addon.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="align-top">
                              <div className="flex justify-end gap-2">
                                <Button size="sm" variant="outline" onClick={() => openEdit(link)}>
                                  <Edit3 className="mr-2 h-4 w-4" />
                                  {editLabel}
                                </Button>
                                <Button size="sm" variant="ghost" onClick={() => patchLink({ link_id: link.addon.id, status: link.addon.status === 'active' ? 'disabled' : 'active' })}>
                                  {link.addon.status === 'active' ? disable : enable}
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </DashboardSection>
              </TabsContent>

              <TabsContent value="scripts" className="space-y-6">
                <DashboardSection title={scripts} description={scriptsHelp}>
                  <div className="grid gap-4 lg:grid-cols-2">
                    {links.slice(0, 24).map(({ row, addon }) => (
                      <div key={`script-${addon.id}`} className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-sm font-semibold text-slate-950">{row.main_service}</div>
                            <div className="text-sm text-slate-600">→ {addon.service}</div>
                          </div>
                          <MessageSquareText className="h-5 w-5 shrink-0 text-slate-400" />
                        </div>
                        <div className="mt-4 space-y-3 text-sm leading-6 text-slate-700">
                          <p><span className="font-medium text-slate-950">{receptionist}:</span> {addon.admin_script || noScript}</p>
                          <p><span className="font-medium text-slate-950">{specialist}:</span> {addon.master_script || noScript}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </DashboardSection>
              </TabsContent>

              <TabsContent value="packages" className="space-y-6">
                <DashboardSection
                  title={bundles}
                  description={bundlesHelp}
                  actions={<Button className="gap-2" onClick={() => openPackageEditor()}><Plus className="h-4 w-4" />{newBundle}</Button>}
                >
                  {packages.length > 0 ? (
                    <div className="grid gap-4 md:grid-cols-2">
                      {packages.map((item, index) => (
                        <div key={item.id || `${item.name || 'package'}-${index}`} className="rounded-lg border border-slate-200 p-4">
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="font-semibold text-slate-950">{item.name || unnamedBundle}</h3>
                            <div className="flex items-center gap-2">
                              <Button size="sm" variant="outline" onClick={() => openPackageEditor(item)}>
                                <Edit3 className="mr-2 h-4 w-4" />
                                {editLabel}
                              </Button>
                              <PackageCheck className="h-5 w-5 shrink-0 text-slate-400" />
                            </div>
                          </div>
                          <p className="mt-2 text-sm leading-6 text-slate-600">{item.positioning || noPositioning}</p>
                          <div className="mt-3 text-sm text-slate-700">
                            {(item.service_names || item.services || []).join(' + ') || noServices}
                          </div>
                          <div className="mt-3 flex flex-wrap gap-2 text-sm">
                            <Badge variant="outline">{listTotal}: {money(item.base_total)}</Badge>
                            <Badge variant="outline">{bundlePrice}: {money(item.package_price)}</Badge>
                            <Badge variant={item.status === 'active' ? 'default' : 'secondary'}>{statusLabel[item.status || 'draft'] || item.status}</Badge>
                          </div>
                          <p className="mt-3 text-sm leading-6 text-slate-700">{item.script || item.bonus_text || noScript}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <DashboardEmptyState title={noBundles} description={noBundlesHelp} />
                  )}
                </DashboardSection>
              </TabsContent>
            </Tabs>
          )}

          {Array.isArray(overview?.kpis?.by_category) && overview.kpis.by_category.length ? (
            <DashboardSection title={copy.conversion} description={conversionsHelp}>
              <div className="grid gap-3 md:grid-cols-3">
                {overview.kpis.by_category.slice(0, 6).map((item) => (
                  <div key={item.category} className="rounded-lg bg-slate-50 p-4 text-sm ring-1 ring-slate-200">
                    <div className="font-semibold text-slate-950">{item.category}</div>
                    <div className="mt-2 text-slate-600">{offered}: {number.format(item.offered)} · {bought}: {number.format(item.bought)}</div>
                    <div className="mt-1 text-slate-600">{copy.conversion}: {pct(item.conversion)}</div>
                  </div>
                ))}
              </div>
            </DashboardSection>
          ) : null}

          {Array.isArray(matrix?.implementation_priorities) && matrix.implementation_priorities.length ? (
            <DashboardSection title={priorities}>
              <div className="grid gap-3 md:grid-cols-3">
                {matrix.implementation_priorities.map((item) => (
                  <div key={item} className="flex gap-3 rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-700 ring-1 ring-slate-200">
                    <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </DashboardSection>
          ) : null}
        </>
      )}

      <Dialog open={Boolean(editLink)} onOpenChange={(open) => !open && setEditLink(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{editLinkTitle}</DialogTitle>
            <DialogDescription>{editLink?.row.main_service} → {editLink?.addon.service}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label>{reasonLabel}</Label>
              <Textarea value={editDraft.reason} onChange={(event) => setEditDraft({ ...editDraft, reason: event.target.value })} />
            </div>
            <div className="grid gap-2 md:grid-cols-2">
              <div className="grid gap-2">
                <Label>{adminScript}</Label>
                <Textarea value={editDraft.admin_script} onChange={(event) => setEditDraft({ ...editDraft, admin_script: event.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label>{specialistScript}</Label>
                <Textarea value={editDraft.master_script} onChange={(event) => setEditDraft({ ...editDraft, master_script: event.target.value })} />
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <div className="grid gap-2">
                <Label>{timing}</Label>
                <Select value={editDraft.offer_timing} onValueChange={(value) => setEditDraft({ ...editDraft, offer_timing: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(timingLabel).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>{compatibility}</Label>
                <Select value={editDraft.compatibility} onValueChange={(value) => setEditDraft({ ...editDraft, compatibility: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(compatibilityLabel).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>{status}</Label>
                <Select value={editDraft.status} onValueChange={(value) => setEditDraft({ ...editDraft, status: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(statusLabel).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditLink(null)}>{t.common.cancel}</Button>
            <Button disabled={saving} onClick={() => patchLink({ link_id: editDraft.id, reason: editDraft.reason, admin_script: editDraft.admin_script, master_script: editDraft.master_script, offer_timing: editDraft.offer_timing, compatibility: editDraft.compatibility, status: editDraft.status })}>
              <Save className="mr-2 h-4 w-4" />
              {t.common.save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={manualLinkOpen} onOpenChange={setManualLinkOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{addLinkTitle}</DialogTitle>
            <DialogDescription>{linkHelp}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="grid gap-2">
                <Label>{primary}</Label>
                <Select value={manualLink.main_service_id} onValueChange={(value) => setManualLink({ ...manualLink, main_service_id: value })}>
                  <SelectTrigger><SelectValue placeholder={chooseService} /></SelectTrigger>
                  <SelectContent>{services.map((item) => <SelectItem key={item.id} value={item.id}>{serviceName(item)}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>{addOnService}</Label>
                <Select value={manualLink.addon_service_id} onValueChange={(value) => setManualLink({ ...manualLink, addon_service_id: value })}>
                  <SelectTrigger><SelectValue placeholder={chooseAddOn} /></SelectTrigger>
                  <SelectContent>{services.map((item) => <SelectItem key={item.id} value={item.id}>{serviceName(item)}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <Textarea placeholder={reasonLabel} value={manualLink.reason} onChange={(event) => setManualLink({ ...manualLink, reason: event.target.value })} />
            <Textarea placeholder={adminScript} value={manualLink.admin_script} onChange={(event) => setManualLink({ ...manualLink, admin_script: event.target.value })} />
            <Textarea placeholder={specialistScript} value={manualLink.master_script} onChange={(event) => setManualLink({ ...manualLink, master_script: event.target.value })} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setManualLinkOpen(false)}>{t.common.cancel}</Button>
            <Button disabled={saving || !manualLink.main_service_id || !manualLink.addon_service_id} onClick={createManualLink}>{averageTicketAddLinkCopy[language]}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={packageOpen} onOpenChange={(open) => {
        setPackageOpen(open);
        if (!open) setEditingPackageId(null);
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingPackageId ? editBundle : newBundle}</DialogTitle>
            <DialogDescription>{bundleHelp}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <Input placeholder={bundleName} value={packageDraft.name} onChange={(event) => setPackageDraft({ ...packageDraft, name: event.target.value })} />
            <Textarea placeholder={serviceIds} value={packageDraft.service_ids} onChange={(event) => setPackageDraft({ ...packageDraft, service_ids: event.target.value })} />
            <Input placeholder={bundlePrice} value={packageDraft.package_price} onChange={(event) => setPackageDraft({ ...packageDraft, package_price: event.target.value })} />
            <Input placeholder={bonus} value={packageDraft.bonus_text} onChange={(event) => setPackageDraft({ ...packageDraft, bonus_text: event.target.value })} />
            <Select value={packageDraft.status} onValueChange={(value) => setPackageDraft({ ...packageDraft, status: value })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">{draft}</SelectItem>
                <SelectItem value="active">{active}</SelectItem>
                <SelectItem value="disabled">{disabled}</SelectItem>
              </SelectContent>
            </Select>
            <Textarea placeholder={positioning} value={packageDraft.positioning} onChange={(event) => setPackageDraft({ ...packageDraft, positioning: event.target.value })} />
            <Textarea placeholder={salesScript} value={packageDraft.script} onChange={(event) => setPackageDraft({ ...packageDraft, script: event.target.value })} />
            <div className="max-h-40 overflow-auto rounded-lg border border-slate-200 p-3 text-xs text-slate-600">
              {services.slice(0, 120).map((item) => <div key={item.id}>{item.id} · {serviceName(item)} · {item.price || noPrice}</div>)}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPackageOpen(false)}>{t.common.cancel}</Button>
            <Button disabled={saving || !packageDraft.name || !packageDraft.service_ids} onClick={savePackage}>
              {editingPackageId ? saveBundle : createBundle}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AverageTicketPage;
