import type { RegistrationMapCheck } from '@/pages/dashboard/TodayRegistrationMapCheck';
import { setupRunState } from './SetupRunProgress';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/services/api';
import type { ServiceAnalysis } from './ServiceChangeReason';
import type { ServiceProposal } from './ServiceProposals';

type Keyword = { text: string; views: number | null; source: string; dated: string };
export type PhotoReport =
  | { status: 'queued' | 'running' | 'unavailable'; note?: string }
  | { status: 'ready'; checked_at: string; library_categories: string[]; library_count: number;
      missing: { label: string; tip: string }[];
      shortlist: { key: string; label: string; source_url: string; image_url: string }[];
      review: { key: string; image_url: string; card_url: string; provider: string }[];
      sources: { url: string; provider: string; status: 'sample' | 'unavailable'; count: number }[];
      cover?: string | null; rejected: number; note?: string };
export type WebsiteAudit =
  | { status: 'queued' | 'running' | 'unavailable'; note?: string }
  | { status: 'ready'; checked_at: string; pages: {
      url: string;
      findings: { rule: string; priority: 'fix' | 'review'; title: string; fix: string }[];
    }[] };
export type Source = {
  key: string;
  url: string;
  kind: 'website' | 'map' | 'social';
  provider: string;
  status: string;
  note?: string;
  found_on?: string;
  competitor: boolean;
  service_count: number;
  website_audit?: WebsiteAudit;
};
type Finding = { key: string; text: string; url: string; accepted?: boolean; observed_at?: string };
export type Comparison = {
  url: string;
  name: string;
  platform: string;
  checked_at: string;
  our_checked_at: string;
  ours?: { rating?: string; reviews?: string };
  theirs?: { rating?: string; reviews?: string };
  our_services: string[];
  their_services: string[];
};
export type Setup = {
  business_id: string;
  revision: number;
  can_edit: boolean;
  origin: string;
  provisional: boolean;
  profile: Record<string, string | null>;
  sources: Source[];
  services: ServiceProposal[];
  seo_dirty: boolean;
  seo_prepared: boolean;
  service_ai?: ServiceAnalysis;
  draft_status?: string | null;
  draft_ready?: boolean;
  saved: boolean;
  started: boolean;
  activity_type?: string;
  category_keywords: Keyword[];
  photo_report?: PhotoReport | null;
  facts: Finding[];
  profile_choices: (Finding & { field: string })[];
  comparisons: Comparison[];
  activity: { message: string; reply: string; at: string }[];
};
type SetupResponse = { available: boolean; registration_map_check?: RegistrationMapCheck; can_edit?: boolean; setup?: Setup | null; message?: string };
export type Action = { action: string; key?: string; message?: string; name?: string; description?: string; text?: string; category?: string; source?: string; choice?: number | 'later' | 'merge' | 'keep' | 'confirm' | 'price'; amount?: string };
export type Invite = { email: string; invite_url?: string; login_path?: string; existing_account: boolean };

export const setupUrl = (id: string) => '/operator/initial-setup/' + encodeURIComponent(id);
export function visibleError(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  if (error && typeof error === 'object' && 'response' in error) {
    const response = error.response;
    if (response && typeof response === 'object' && 'data' in response) {
      const data = response.data;
      if (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string') return data.error;
    }
  }
  return 'Не удалось загрузить или сохранить настройку. Попробуйте ещё раз.';
}

export function useInitialBusinessSetup(businessId: string | null, active: boolean) {
  const [data, setData] = useState<SetupResponse | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const context = active ? businessId : null;
  const generation = useRef(0);
  const mutation = useRef(0);
  const scope = useRef<string | null>(null);
  const inFlight = useRef(false);
  scope.current = context;
  const refresh = useCallback(async (signal?: AbortSignal) => {
    if (!context) return;
    const issued = ++generation.current;
    try {
      const response = await api.get(setupUrl(context), { signal });
      if (scope.current === context && generation.current === issued && !signal?.aborted) {
        setData(response.data);
        setError('');
      }
    } catch (err) {
      if (scope.current === context && generation.current === issued && !signal?.aborted) setError(visibleError(err));
    }
  }, [context]);
  useEffect(() => {
    mutation.current += 1;
    setData(null);
    setNotice('');
    setError('');
    setBusy(false);
    inFlight.current = false;
    if (!context) return;
    const controller = new AbortController();
    setLoading(true);
    void refresh(controller.signal).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [context, refresh]);

  const state = context && data?.setup?.business_id === context ? data.setup : null;
  const registrationCheck = context && data?.registration_map_check?.business_id === context ? data.registration_map_check : undefined;
  const { reading, working } = setupRunState(state);
  const checkingServices = !state?.saved && !state?.seo_dirty && ['pending', 'queued'].includes(state?.service_ai?.state || '');
  const polling = checkingServices || working || registrationCheck?.status === 'running' || registrationCheck?.result?.details_status === 'running';
  useEffect(() => {
    if (!context || !polling || busy) return;
    const controller = new AbortController();
    const interval = window.setInterval(() => {
      if (!inFlight.current) void refresh(controller.signal);
    }, checkingServices && !working ? 10000 : 2500);
    return () => { window.clearInterval(interval); controller.abort(); };
  }, [context, polling, busy, refresh, checkingServices, working]);

  const send = async (action: Action) => {
    if (!context || inFlight.current) return false;
    inFlight.current = true;
    generation.current += 1;
    const issued = ++mutation.current;
    const isCurrent = () => scope.current === context && mutation.current === issued;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await api.post(setupUrl(context), { ...action, revision: state?.revision });
      if (!isCurrent()) return false;
      setData(current => ({ ...result.data, registration_map_check: current?.registration_map_check }));
      setNotice(result.data.message || '');
      return result.data.available;
    } catch (err) {
      if (!isCurrent()) return false;
      await refresh();
      if (isCurrent()) setError(visibleError(err));
      return false;
    } finally {
      if (isCurrent()) {
        inFlight.current = false;
        setBusy(false);
      }
    }
  };
  return { state, registrationCheck, available: data?.available, canEdit: state?.can_edit ?? data?.can_edit ?? false, error, busy, loading, notice, reading, send, refresh };
}
