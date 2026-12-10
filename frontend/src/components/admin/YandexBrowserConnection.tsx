import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { voiceHeaders } from '@/components/operator/OperatorVoice.logic';

type Connection = { status: string; available: boolean; busy?: boolean; owned?: boolean; session_id?: string; expires_at?: number; verified_at?: string };
const endpoint = '/api/superadmin/yandex-browser/';
class BrowserConnectionError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}
const keys = new Set(['Enter', 'Tab', 'Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']);

async function control(operation: string, payload: Record<string, unknown> = {}) {
  const response = await fetch(endpoint + operation, {
    method: 'POST', headers: { ...voiceHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify(payload), cache: 'no-store',
  });
  if (!response.ok) {
    const data = await response.json();
    throw new BrowserConnectionError(data.error || 'Не удалось открыть подключение Яндекса.', response.status);
  }
  return response;
}

export function YandexBrowserConnection() {
  const [connection, setConnection] = useState<Connection | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [session, setSession] = useState<string | null>(null);
  const [frame, setFrame] = useState('');
  const [host, setHost] = useState('');
  const [frameError, setFrameError] = useState('');
  const [seconds, setSeconds] = useState(0);
  const active = useRef<string | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const generation = useRef(0);

  const load = useCallback(async () => {
    const current = ++generation.current;
    try {
      const response = await control('status');
      const data: Connection = await response.json();
      if (current === generation.current) { setConnection(data); setError(''); }
    } catch (caught) {
      if (current === generation.current) setError(caught instanceof Error ? caught.message : 'Не удалось проверить подключение.');
    }
  }, []);
  useEffect(() => { void load(); return () => { generation.current++; }; }, [load]);

  const close = useCallback((refresh = true) => {
    const current = active.current;
    active.current = null;
    setSession(null); setFrame(''); setFrameError('');
    if (current) { setBusy(true); void control('close', { session_id: current }).then(() => refresh ? load() : undefined).catch(() => {
      setError('Не удалось закрыть окно. Оно автоматически закроется по истечении 20 минут.');
    }).finally(() => setBusy(false)); }
  }, [load]);
  useEffect(() => () => {
    const current = active.current;
    active.current = null;
    if (current) void control('close', { session_id: current }).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    let timeout: ReturnType<typeof setTimeout>;
    let objectUrl = '';
    const update = async () => {
      try {
        const response = await control('frame', { session_id: session });
        const blob = await response.blob();
        if (cancelled || active.current !== session) return;
        const next = URL.createObjectURL(blob);
        const previous = objectUrl; objectUrl = next;
        setFrame(next); setHost(response.headers.get('X-Browser-Host') || 'Яндекс'); setFrameError('');
        if (previous) URL.revokeObjectURL(previous);
      } catch (caught) {
        if (cancelled) return;
        if (caught instanceof BrowserConnectionError && [401, 403, 409].includes(caught.status)) {
          close(false); setConnection(null); setError(caught.message); return;
        }
        setFrameError(caught instanceof Error ? caught.message : 'Не удалось обновить окно.');
      }
      if (!cancelled) timeout = setTimeout(() => void update(), 1100);
    };
    void update();
    return () => { cancelled = true; clearTimeout(timeout); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [session, close]);

  useEffect(() => {
    if (!session || !connection?.expires_at) return;
    const update = () => {
      const remaining = Math.max(0, Math.ceil((connection.expires_at || 0) - Date.now() / 1000));
      setSeconds(remaining);
      if (!remaining) { close(); setError('Время входа истекло. Начните подключение заново.'); }
    };
    update(); const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [session, connection?.expires_at, close]);

  const send = (payload: Record<string, unknown>) => {
    const current = active.current;
    if (!current) return;
    queue.current = queue.current.then(async () => {
      if (active.current !== current) return;
      try { await control('action', { ...payload, session_id: current }); }
      catch (caught) { if (active.current === current) setFrameError(caught instanceof Error ? caught.message : 'Ввод не передан.'); }
    });
  };

  const start = async () => {
    setBusy(true); setError(''); const current = ++generation.current;
    try {
      const response = await control('start');
      const data: Connection = await response.json();
      if (!data.session_id) throw new Error('Не удалось создать окно входа.');
      if (current !== generation.current) { void control('close', { session_id: data.session_id }).catch(() => undefined); return; }
      setConnection(data); active.current = data.session_id; setSession(data.session_id);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Не удалось открыть окно.'); }
    finally { setBusy(false); }
  };

  const finish = async () => {
    const current = active.current;
    if (!current) return;
    setBusy(true); setFrameError('');
    try {
      await queue.current;
      const response = await control('finish', { session_id: current });
      const data: Connection = await response.json();
      if (active.current !== current) return;
      active.current = null; setSession(null); setFrame(''); setConnection(data);
    } catch (caught) { if (active.current === current) setFrameError(caught instanceof Error ? caught.message : 'Вход не подтверждён.'); }
    finally { setBusy(false); }
  };

  return <div className="space-y-5">
    <div className="space-y-2">
      <h2 className="text-xl font-semibold">Подключение Яндекс.Бизнеса</h2>
      <p className="text-sm text-muted-foreground">Войдите под demyanovap@yandex.ru в защищённом окне. LocalOS сохранит вход на сервере для последующих проверок кабинета и подготовки постов.</p>
      <p role="status" className="text-sm font-medium">
        {connection?.status === 'session_saved' ? `Вход сохранён · подтверждён ${new Date(connection.verified_at || '').toLocaleString('ru-RU')}`
          : connection?.busy ? 'Открыто окно входа' : connection ? 'Требуется вход в Яндекс' : error ? 'Подключение недоступно' : 'Проверяю подключение…'}
      </p>
    </div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    <div className="flex flex-wrap gap-3">
      <Button onClick={() => void start()} disabled={busy || Boolean(connection?.busy && !connection?.owned)}>
        {busy ? 'Открываю…' : connection?.status === 'session_saved' ? 'Открыть вход в Яндекс' : 'Подключить Яндекс.Бизнес'}
      </Button>
      <Button variant="outline" onClick={() => void load()} disabled={busy}>Обновить статус</Button>
    </div>
    <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
      <li>Откройте окно и войдите в Яндекс. Пароль и подтверждения вводите только на странице Яндекса.</li>
      <li>Дождитесь списка организаций и нажмите «Вход выполнен, проверить».</li>
      <li>Для организаций клиентов нужны права представителя. Доступ к каждому филиалу проверяется отдельно.</li>
    </ol>
    <p className="text-sm text-muted-foreground">Окно доступно только администраторам LocalOS и закрывается через 20 минут. Сохранённый вход может потребовать повторного подтверждения Яндекса. Подключение само по себе не запускает проверки и не публикует посты.</p>
    <Dialog open={Boolean(session)} onOpenChange={open => { if (!open && !busy) close(); }}>
      <DialogContent className="max-h-[95vh] w-[96vw] max-w-6xl overflow-y-auto" onPointerDownOutside={event => event.preventDefault()} onEscapeKeyDown={event => { if (busy) event.preventDefault(); }}>
        <DialogHeader>
          <DialogTitle>Вход в Яндекс.Бизнес</DialogTitle>
          <DialogDescription>Нажимайте и вводите текст прямо в окне ниже. Поддерживаются клавиатура, вставка и прокрутка. Escape возвращает в админку.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-muted-foreground">Окно закроется через {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span>
          <div className="flex gap-2">
            <Button variant="outline" disabled={busy} onClick={() => close()}>Закрыть окно</Button>
            <Button disabled={busy || !frame} onClick={() => void finish()}>{busy ? 'Проверяю…' : 'Вход выполнен, проверить'}</Button>
          </div>
        </div>
        {host && <p className="text-sm text-muted-foreground">Страница: {host}</p>}
        {frameError && <p role="alert" className="text-sm text-destructive">{frameError}</p>}
        <div role="application" tabIndex={0} aria-label="Окно Яндекса: нажмите на поле и введите данные. Escape — закрыть окно."
          className="overflow-hidden rounded-lg border bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onKeyDown={event => {
            if (event.key === 'Escape' || event.nativeEvent.isComposing || busy || frameError) return;
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'v') return;
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') { event.preventDefault(); send({ kind: 'key', key: 'Control+A' }); }
            else if (keys.has(event.key)) { event.preventDefault(); send({ kind: 'key', key: event.key === 'Tab' && event.shiftKey ? 'Shift+Tab' : event.key }); }
            else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) { event.preventDefault(); send({ kind: 'text', text: event.key }); }
          }}
          onPaste={event => { event.preventDefault(); send({ kind: 'text', text: event.clipboardData.getData('text').slice(0, 2048) }); }}
          onCompositionEnd={event => { if (event.data) send({ kind: 'text', text: event.data }); }}
          onClick={event => {
            if (busy || frameError) return;
            const rect = event.currentTarget.getBoundingClientRect();
            event.currentTarget.focus();
            send({ kind: 'click', x: (event.clientX - rect.left) * 1100 / rect.width, y: (event.clientY - rect.top) * 760 / rect.height });
          }} onWheel={event => { if (!busy) send({ kind: 'scroll', delta: event.deltaY }); }}>
          {frame ? <img src={frame} alt="Страница Яндекса в защищённом браузере" className="block h-auto w-full" draggable={false} />
            : <p className="p-12 text-center" role="status">Открываю страницу Яндекса…</p>}
        </div>
      </DialogContent>
    </Dialog>
  </div>;
}
