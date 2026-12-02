import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { contentRequest, ContentAccessError } from './contentRequest';
import { ContentReferenceAnalysis, type EditorialReference } from './ContentReferenceAnalysis';

import type { SourceResearch } from './ContentSourceResearch';

type Reference = EditorialReference;
type Catalogue = {
  industry_label: string; items: Reference[]; settings_version: number;
  research?: SourceResearch | null;
  can_manage: boolean; can_moderate: boolean; pending: Reference[];
};

export function ContentReferences({ businessId, open, onOpenChange, language = 'ru', headers, returnFocusId }: {
  businessId: string; open: boolean; onOpenChange: (open: boolean) => void; language?: string; headers?: () => HeadersInit; returnFocusId?: string;
}) {
  const ru = language === 'ru';
  const [data, setData] = useState<Catalogue | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [confirmClose, setConfirmClose] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [technique, setTechnique] = useState('');
  const [share, setShare] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const generation = useRef(0);
  const requestId = useRef(crypto.randomUUID());
  const endpoint = `/content-voice/references?business_id=${encodeURIComponent(businessId)}`;

  useEffect(() => { requestId.current = crypto.randomUUID(); }, [title, url, technique, share]);

  useEffect(() => {
    const current = ++generation.current;
    setData(null); setError(''); setMessage(''); setBusy(false); setConfirmClose(false);
    setTitle(''); setUrl(''); setTechnique(''); setShare(false); setNotes({});
    requestId.current = crypto.randomUUID();
    if (!open || !businessId) return;
    setLoading(true);
    void contentRequest<Catalogue>(endpoint, undefined, headers).then((result) => {
      if (current === generation.current) setData(result);
    }).catch((reason: Error) => {
      if (current === generation.current) setError(reason.message);
    }).finally(() => {
      if (current === generation.current) setLoading(false);
    });
    return () => { generation.current += 1; };
  }, [open, businessId, endpoint, headers]);

  const change = async (payload: Record<string, unknown>) => {
    const current = generation.current;
    setBusy(true); setError(''); setMessage('');
    try {
      const result = await contentRequest<Catalogue>(endpoint, {
        method: 'POST', body: JSON.stringify({ ...payload, business_id: businessId }),
      }, headers);
      if (current !== generation.current) return;
      setData(result);
      setMessage(ru ? 'Изменения сохранены.' : 'Saved. Changes apply to newly prepared copy.');
      if ((payload.action === 'moderate_approve' || payload.action === 'moderate_reject') && typeof payload.id === 'string') setNotes(current => Object.fromEntries(Object.entries(current).filter(([id]) => id !== payload.id)));
      if (payload.action === 'add') {
        setTitle(''); setUrl(''); setTechnique(''); setShare(false);
        requestId.current = crypto.randomUUID();
      }
    } catch (reason) {
      if (current === generation.current) {
        setError(reason instanceof Error ? reason.message : (ru ? 'Не удалось сохранить' : 'Could not save'));
        if (reason instanceof ContentAccessError) { setData(null); setTitle(''); setUrl(''); setTechnique(''); setNotes({}); return; }
        // A conflict may mean another user changed the same selection. Refresh
        // the version while retaining the user's add form and error notice.
        try {
          const result = await contentRequest<Catalogue>(endpoint, undefined, headers);
          if (current === generation.current) setData(result);
        } catch { /* The original error remains visible with a retry action. */ }
      }
    } finally {
      if (current === generation.current) setBusy(false);
    }
  };
  const link = (item: Reference) => /^https?:\/\//i.test(item.source_url) ? (
    <a href={item.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-1 text-sm underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
      {ru ? 'Открыть источник' : 'Open source'}<ExternalLink aria-hidden="true" className="size-3.5" />
    </a>
  ) : null;

  const dirty = Boolean(title.trim() || url.trim() || technique.trim() || share || Object.values(notes).some(note => note.trim()));
  return <><Sheet open={open} onOpenChange={(value) => { if (busy) return; if (!value && dirty) setConfirmClose(true); else onOpenChange(value); }}>
    <SheetContent data-content-reference-scroll closeLabel={ru ? 'Закрыть примеры' : 'Close examples'} className={`flex w-full flex-col gap-0 overflow-y-auto text-foreground sm:max-w-2xl ${headers ? 'dark' : ''}`} onCloseAutoFocus={(event) => {
      event.preventDefault(); ((returnFocusId ? document.getElementById(returnFocusId) : null) || document.getElementById('content-references-button') || document.getElementById('content-settings-button'))?.focus();
    }}>
      <SheetHeader className="border-b pb-3 text-left">
        <SheetTitle className="pr-8 leading-snug">{ru ? 'Примеры для постов' : 'References for posts'}</SheetTitle>
        <SheetDescription>{ru ? 'Ссылки на посты, каналы и сайты. Отметьте, что хотите использовать в своих публикациях.' : 'Save links to posts, channels or sites and note what you want to use.'}</SheetDescription>
      </SheetHeader>
      {loading && <p role="status" className="flex items-center gap-2 py-6 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />{ru ? 'Загружаем примеры…' : 'Loading references…'}</p>}
      {error && <div role="alert" className="mt-4 text-sm text-destructive">{error}<Button variant="outline" className="mt-2 block" disabled={busy} onClick={() => {
        const current = generation.current;
        setLoading(true);
        void contentRequest<Catalogue>(endpoint, undefined, headers).then((result) => { if (current === generation.current) { setData(result); setError(''); } })
          .catch((reason: Error) => { if (current === generation.current) setError(reason.message); })
          .finally(() => { if (current === generation.current) setLoading(false); });
      }}>{ru ? 'Обновить список' : 'Refresh list'}</Button></div>}
      {message && <p role="status" className="mt-4 text-sm text-muted-foreground">{message}</p>}
      {data && <div className="space-y-6 py-5">
        <ContentReferenceAnalysis key={businessId} items={data.items} industryLabel={data.industry_label}
          canManage={data.can_manage} busy={busy} ru={ru} research={data.research}
          onToggle={(item) => void change({ action: item.enabled ? 'disable' : 'enable', id: item.id, expected_version: data.settings_version })}
          onRemove={(item) => void change({ action: 'remove', id: item.id, expected_version: data.settings_version })} />
        {data.can_manage && <form className="space-y-3 rounded-xl border bg-card p-4 text-card-foreground" onSubmit={(event) => {
          event.preventDefault();
          void change({ action: 'add', title, url, technique, submit_for_review: share, request_id: requestId.current });
        }}>
          <h3 className="font-medium">{ru ? 'Добавить пример' : 'Add an example'}</h3>
          <label className="block text-sm">{ru ? 'Название примера' : 'Example name'}<Input id="reference-title" required maxLength={120} minLength={2} value={title} onChange={(e) => setTitle(e.target.value)} className="mt-1" disabled={busy} /></label>
          <label className="block text-sm">{ru ? 'Ссылка на пост, канал или сайт' : 'Link to a post, channel or site'}<Input type="url" required maxLength={2000} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" className="mt-1" disabled={busy} /></label>
          <label className="block text-sm">{ru ? 'Что взять из примера' : 'What to learn from it'}<Textarea required minLength={15} maxLength={1200} value={technique} onChange={(e) => setTechnique(e.target.value)} placeholder={ru ? 'Например, дружелюбный тон, короткие абзацы или фото до и после' : 'For example: show the garment and close-ups of its details'} className="mt-1" disabled={busy} /></label>
          <label className="flex min-h-11 items-start gap-2 py-2 text-sm"><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} disabled={busy} className="mt-1" /><span>{ru ? 'Предложить коллегам по отрасли. Пример появится у них после проверки.' : 'Suggest for the shared industry set. The name, URL and guidance will become available to other companies only after moderation.'}</span></label>
          <Button type="submit" disabled={busy}>{busy ? (ru ? 'Сохраняем…' : 'Saving…') : (ru ? 'Сохранить пример' : 'Save example')}</Button>
        </form>}
        {data.can_moderate && <details className="border-t pt-4"><summary className="min-h-11 cursor-pointer py-2 font-medium">{ru ? 'Модерация предложений' : 'Review suggestions'} · {data.pending.length}</summary>
          <p className="mb-3 text-sm text-muted-foreground">{ru ? 'Одобренные примеры увидят компании вашей отрасли.' : 'Check the source and guidance. Approval shares the reference with this industry, not any posts.'}</p>
          {data.pending.map((item) => <article key={item.id} className="space-y-2 border-t py-4">
            <h4 className="font-medium">{item.source_name}</h4><p className="whitespace-pre-wrap break-words text-sm">{item.techniques.join(' · ')}</p>{link(item)}
            <label className="block text-sm">{ru ? 'Результат проверки' : 'Review note'}<Textarea minLength={5} maxLength={1000} value={notes[item.id] || ''} onChange={(e) => setNotes({ ...notes, [item.id]: e.target.value })} disabled={busy} /></label>
            <div className="flex flex-wrap gap-2"><Button disabled={busy || (notes[item.id] || '').trim().length < 5} onClick={() => void change({ action: 'moderate_approve', id: item.id, expected_version: item.version, note: notes[item.id] })}>{ru ? 'Включить в общий набор' : 'Approve for shared set'}</Button>
              <Button variant="outline" disabled={busy || (notes[item.id] || '').trim().length < 5} onClick={() => void change({ action: 'moderate_reject', id: item.id, expected_version: item.version, note: notes[item.id] })}>{ru ? 'Отклонить' : 'Reject'}</Button></div>
          </article>)}
        </details>}
      </div>}
    </SheetContent>
  </Sheet>
    <AlertDialog open={confirmClose} onOpenChange={setConfirmClose}>
      <AlertDialogContent className={headers ? 'dark text-foreground' : undefined}>
        <AlertDialogHeader><AlertDialogTitle>{ru ? 'Закрыть без сохранения?' : 'Close without saving?'}</AlertDialogTitle><AlertDialogDescription>{ru ? 'Ссылка и заметки ещё не сохранены. Можно продолжить заполнение или закрыть окно без этих изменений.' : 'Your reference and notes have not been saved. Continue editing or discard them.'}</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel>{ru ? 'Продолжить заполнение' : 'Continue editing'}</AlertDialogCancel><AlertDialogAction onClick={() => { setConfirmClose(false); onOpenChange(false); }}>{ru ? 'Не сохранять и закрыть' : 'Discard and close'}</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
}
