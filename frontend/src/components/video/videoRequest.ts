import { voiceHeaders } from '@/components/operator/OperatorVoice.logic';

export async function videoRequest(path: string, body?: unknown, signal?: AbortSignal, method?: string) {
  const response = await fetch('/api/videos' + path, {
    method: method || (body === undefined ? 'GET' : 'POST'), headers: { ...voiceHeaders(), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body), signal, cache: 'no-store',
  });
  const result = await response.json();
  signal?.throwIfAborted();
  if (!response.ok) {
    const error = new Error(result.error || result.reason || 'Не удалось выполнить действие с видео');
    error.name = response.status === 401 || response.status === 403 ? 'AccessError' : 'VideoError';
    throw error;
  }
  return result;
}
