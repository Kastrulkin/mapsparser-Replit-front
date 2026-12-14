import type {} from './promotionAnalytics';

// All public lead forms share the same server confirmation and conversion event.
export async function submitPublicLead(payload: Record<string, unknown>, errorMessage: string, signal?: AbortSignal) {
  const response = await fetch('/api/public/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });
  const result: unknown = await response.json();
  if (!response.ok || !result || typeof result !== 'object' || !('success' in result) || result.success !== true) {
    throw new Error(result && typeof result === 'object' && 'error' in result && typeof result.error === 'string' ? result.error : errorMessage);
  }

  if (window.localosMetrikaEnabled && typeof window.ym === 'function') {
    try { window.ym(105600878, 'reachGoal', 'lead_success'); }
    catch { /* Analytics must not turn a delivered lead into a failed submission. */ }
  }
}
