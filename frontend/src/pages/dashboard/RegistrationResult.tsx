import { PriceListQuality, type PriceQuality } from '@/components/dashboard/PriceListQuality';
import { listingNextStep } from '@/components/dashboard/listingNextStep';
import { useEffect, useState } from 'react';
import { newAuth } from '@/lib/auth_new';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ServiceProposals, type ServiceProposal } from '@/components/initial-setup/ServiceProposals';
import { featureFlags } from '@/config/featureFlags';
import { ListingReplies, type ReplyItem } from '@/components/dashboard/ListingReplies';

export type RegistrationAnalysis = {
  price_quality?: PriceQuality;
  working: boolean;
  unanswered: number;
  drafts: number;
  changes: number;
  checked?: number;
  regional_checked?: number;
  related?: number;
};

type Preview = RegistrationAnalysis & {
  edits: ServiceProposal[]; replies: ReplyItem[];
  publication?: { pending_access?: string; version: string; access: boolean; requested: boolean };
};

type WelcomeScope = { businessId: string; inChat?: boolean; branch: string; id: string; ru: boolean; endpoint: string };

function notifyListing(businessId: string, change: 'services' | 'accepted') {
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel(`localos:listing:${businessId}`);
    channel.postMessage(change);
    channel.close();
  }
  window.dispatchEvent(new CustomEvent('localos:welcome-order', { detail: businessId }));
}

function DraftReply({ item, ru }: { item: ReplyItem; ru: boolean }) {
  const [copy, setCopy] = useState<'copied' | 'manual'>();
  return <article className="space-y-2 break-words rounded-xl border border-border p-3 text-sm leading-6">
    <p className="whitespace-pre-wrap text-muted-foreground">{item.rating ? `${item.rating} ★ · ` : ''}{item.text}</p>
    <p className="whitespace-pre-wrap border-l-2 border-border pl-3">{item.reply}</p>
    <Button type="button" variant="outline" className="min-h-11 font-normal" onClick={async () => {
      try { await navigator.clipboard.writeText(item.reply); setCopy('copied'); }
      catch { setCopy('manual'); }
    }}>{copy === 'copied' ? (ru ? 'Скопировано' : 'Copied') : (ru ? 'Скопировать ответ' : 'Copy reply')}</Button>
    {copy === 'manual' && <label className="block">{ru ? 'Скопируйте текст вручную' : 'Copy the text manually'}
      <textarea className="w-full rounded-md border border-border bg-background p-2" readOnly value={item.reply}
        onFocus={event => event.currentTarget.select()} />
    </label>}
  </article>;
}

function PreviewContent({ endpoint, id, ru, branch, businessId, inChat, showAllReplies, onSaved }: WelcomeScope & { showAllReplies?: boolean; onSaved: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<Preview | null>();
  const [attempt, setAttempt] = useState(0);
  const [showReplies, setShowReplies] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setPreview(undefined);
    void newAuth.makeRequest(endpoint + '&preview=' + encodeURIComponent(id), { signal: controller.signal })
      .then(response => {
        if (controller.signal.aborted) return;
        const check = response.registration_map_check;
        const value = check?.result?.analysis;
        const current = check?.id === id && (!check.business_id || check.business_id === businessId) && Array.isArray(value?.edits) && Array.isArray(value?.replies) ? value : null;
        setShowReplies(Boolean((showAllReplies || current?.publication) && current?.replies.length));
        setPreview(current);
      }).catch(() => { if (!controller.signal.aborted) setPreview(null); });
    return () => controller.abort();
  }, [endpoint, id, businessId, showAllReplies, attempt]);
  if (preview === undefined) return <p role="status">{ru ? 'Загружаем результат…' : 'Loading results…'}</p>;
  if (!preview) return <div role="alert">
    <p>{ru ? 'Не удалось открыть результат проверки.' : 'Could not load the check results.'}</p>
    <Button variant="outline" onClick={() => setAttempt(n => n + 1)}>{ru ? 'Повторить' : 'Retry'}</Button>
  </div>;
  const { replies } = preview;
  const edits = showAllReplies ? [] : preview.edits;
  if (!edits.length && !replies.length) return <p role="status">{ru ? 'Актуальных черновиков нет.' : 'No current drafts.'}</p>;
  const repliesVisible = !edits.length || (replies.length > 0 && showReplies);
  const publication = featureFlags.funnelHints && preview.publication;
  return <>
    <div className="flex flex-wrap gap-2">
      {edits.length > 0 && <Button variant={repliesVisible ? 'outline' : 'default'} aria-pressed={!repliesVisible}
        className="min-h-11 font-normal" onClick={() => setShowReplies(false)}>{ru ? 'Правки услуг' : 'Service edits'} · {edits.length}</Button>}
      {replies.length > 0 && <Button variant={repliesVisible ? 'default' : 'outline'} aria-pressed={repliesVisible}
        className="min-h-11 font-normal" onClick={() => setShowReplies(true)}>{ru ? 'Ответы' : 'Replies'} · {replies.length}</Button>}
    </div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {repliesVisible && publication ? <ListingReplies inline branch={branch} ru={ru} busy={busy}
      key={publication.version} requested={publication.requested} batch={{ ...publication, state: 'ready', items: replies }}
      onPublish={async (selected, version, confirmation) => {
        if (busy) return false;
        setBusy(true);
        setError('');
        try {
          const query = new URLSearchParams({ business_id: businessId, surface: inChat ? 'progress' : 'today' });
          await newAuth.makeRequest('/operator/funnel-hints?' + query, { method: 'POST',
            body: JSON.stringify({ action: 'request_publication', kind: 'review_replies', registration_id: id,
              selected, version, confirmation }) });
          notifyListing(businessId, 'accepted');
          onSaved();
          return true;
        } catch (e) {
          setError(ru ? 'Не удалось сохранить поручение. Сверьте актуальные ответы и повторите выбор.' : 'Check the latest drafts and try again.');
          setAttempt(n => n + 1);
          return false;
        } finally { setBusy(false); }
      }} /> : repliesVisible ? <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{ru ? 'Проверьте текст перед копированием. Сначала идут отзывы с низкой оценкой.' : 'Review drafts before copying. Low ratings appear first.'}</p>
      {replies.map(item => <DraftReply key={item.id} item={item} ru={ru} />)}
    </div> : <ServiceProposals items={edits} />}
  </>;
}

export function RegistrationPreview({ label, secondary, ...scope }: WelcomeScope & { label?: string; secondary?: boolean }) {
  const { ru, branch } = scope;
  const [open, setOpen] = useState(false);
  return <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button type="button" variant={secondary ? 'outline' : 'default'} className="min-h-11 font-normal">{label || (ru ? 'Посмотреть результат' : 'View results')}</Button></DialogTrigger>
      <DialogContent closeLabel={ru ? 'Закрыть' : 'Close'} className="flex max-h-[90dvh] w-11/12 flex-col max-w-4xl overflow-y-auto break-words rounded-2xl p-4 sm:p-6">
        <DialogHeader className="min-w-0 pr-7 text-left">
          <DialogTitle className="font-normal">{branch || (ru ? 'Разбор карточки' : 'Listing review')}</DialogTitle>
          <DialogDescription>{label ? (ru ? 'Ответы на отзывы · Яндекс Карты' : 'Review replies · Yandex Maps')
            : ru ? 'Подготовили черновики. На Яндекс Картах ничего не меняли.' : 'These are drafts. Nothing has changed on Yandex Maps.'}</DialogDescription>
        </DialogHeader>
        {open && <PreviewContent {...scope} showAllReplies={Boolean(label)} onSaved={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>;
}

export function RegistrationResult({ result, onChanged, quiet, ...scope }: WelcomeScope & {
  result: RegistrationAnalysis; onChanged: () => void; quiet?: boolean;
}) {
  const { ru } = scope;
  const priceFirst = listingNextStep({ working: result.working, quality: result.price_quality, hints: !quiet }) === 'price';
  return <div className="space-y-2 text-sm leading-6">
    <div role="status">
      <p>{ru ? 'Без ответа' : 'Unanswered'} · {result.unanswered}
        {result.drafts > 0 && <> / {ru ? 'Черновики ответов' : 'Draft replies'} · {result.drafts}</>}</p>
      {result.working ? <p className="text-muted-foreground">{ru ? 'Готовим разбор. Он появится здесь автоматически.' : 'Preparing your report. It will appear here automatically.'}</p> : <>
        {result.checked != null && <p>{ru ? 'Проверили услуги' : 'Services checked'} · {result.checked} / {ru ? 'Предложили правки' : 'Suggested edits'} · {result.changes}</p>}
        {result.regional_checked != null && <p className="text-muted-foreground">{ru ? 'Проверили региональный спрос' : 'Regional demand checked'} · {result.regional_checked}
          {Boolean(result.related) && <> / {ru ? 'Только по более широким запросам' : 'Broader phrases only'} · {result.related}</>}</p>}
      </>}
    </div>
    {!result.working && result.price_quality && <PriceListQuality business={scope.businessId} quality={result.price_quality}
      ru={ru} onChanged={() => { onChanged(); notifyListing(scope.businessId, 'services'); }} quiet={quiet} />}
    {!result.working && (result.changes > 0 || result.drafts > 0) &&
      <RegistrationPreview {...scope} secondary={priceFirst} />}
  </div>;
}
