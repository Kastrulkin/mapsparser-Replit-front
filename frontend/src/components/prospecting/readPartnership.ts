import { newAuth } from '@/lib/auth_new';

// Bound reads only. A timeout must never imply that a mutation did not happen.
export async function readPartnership(path: string, options: RequestInit = {}) {
  const controller = new AbortController();
  const signal = options.signal ? AbortSignal.any([controller.signal, options.signal]) : controller.signal;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('Сервер не ответил вовремя. Повторите загрузку.'));
      controller.abort();
    }, 20000);
  });
  try {
    return await Promise.race([
      newAuth.makeRequest(path, { ...options, signal }),
      timeout,
    ]);
  } finally {
    clearTimeout(timer);
  }
}
