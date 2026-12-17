import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/services/api';
import { setupRunState } from './setupRunProgressState';
import { networkChatRequest, type NetworkSetupRequest } from './networkChatRequest';
import type { SetupResponse, Action } from './InitialBusinessSetup';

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
  const [networkRequest, setNetworkRequest] = useState<NetworkSetupRequest | null>(null);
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
    setNetworkRequest(null);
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
  const { reading, working, searchingOpportunities } = setupRunState(state);
  const polling = working || searchingOpportunities;
  useEffect(() => {
    if (!context || !polling || busy) return;
    const controller = new AbortController();
    const interval = window.setInterval(() => {
      if (!inFlight.current) void refresh(controller.signal);
    }, 2500);
    return () => { window.clearInterval(interval); controller.abort(); };
  }, [context, polling, busy, refresh]);

  const send = async (action: Action) => {
    if (!context || inFlight.current) return false;
    if (data?.network_business_id === context && (state?.can_edit ?? data.can_edit) && action.message) {
      const request = networkChatRequest(action.message);
      if (request) {
        setNetworkRequest(request);
        return true;
      }
    }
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
      setData(result.data);
      const submittedMessage = action.action === 'message' || action.action === 'start';
      if (!submittedMessage) setNotice(result.data.message || '');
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
  return { state, available: data?.available, canEdit: state?.can_edit ?? data?.can_edit ?? false, error, busy, loading, notice, reading, send, refresh,
    networkBusinessId: data?.network_business_id === context ? context : null,
    canEnableNetwork: data?.can_enable_network === true, networkRequest };
}

