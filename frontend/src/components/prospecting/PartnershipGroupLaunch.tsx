import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { partnershipLaunchScheduleCopy, partnershipLaunchConfirmCopy, partnershipLaunchPreviewCopy, preparedPartnershipCardCopy, preparedPartnershipReviewCopy } from '@/i18n/preparedPartnershipCopy';
import { useContext, useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { newAuth } from '@/lib/auth_new';
import { mobileJsonHeaders, readMobileJson } from '@/lib/mobileDataClient';

type Schedule = { telegram_start: string; email_start: string; interval_minutes: number; first_touch_only?: boolean };
type Touch = { id: string; channel: string; recipient: string; sender_label: string; subject?: string; generated_text: string; scheduled_at: string; contact_source?: string };
type Item = { campaign_id: string; name: string; address?: string; touches: Touch[] };
type Preview = { digest: string; counts: { telegram: number; email: number }; company_count: number; touch_count: number; schedule: Schedule; runtime_ready: boolean; valid_until?: string; warning?: string; items: Item[] };
type Response = { preview?: Preview; launch?: { batch_id: string; company_count: number; touch_count: number } };
const inputValue = (value: string) => {
  const parts = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(value));
  return parts.replace(' ', 'T');
};
export function PartnershipGroupLaunch({ businessId, collectionId, mobile = false, onLaunched }: { businessId: string; collectionId: string; mobile?: boolean; onLaunched?: () => void }) {
  const language = useContext(LanguageContext)?.language ?? 'ru';
  const [region, title, intro, firstOnlyLabel, checkLabel, checking, scheduleTitle, telegramStart, emailStart,
    intervalLabel, scheduleHint, refreshCheck, retryCheck] = partnershipLaunchScheduleCopy[language];
  const [receiptLabel, receiptTitle, receiptCounts, deliveryHint, finalReview, confirmTitle, confirmDescription,
    recipients, email, total, firstOnlyHint, followupHint, reviewedLabel, consent, queue, back] = partnershipLaunchConfirmCopy[language];
  const [emptyRecipients, previewCounts, expires, unavailable, contactSource, previewFailed, confirmationFailed] = partnershipLaunchPreviewCopy[language];
  const [, , , sender] = preparedPartnershipCardCopy[language];
  const [, , recipient, firstMessage, followup, , , subject] = preparedPartnershipReviewCopy[language];
  const formatCount = (value: number) => value.toLocaleString(language);
  const moment = (value: string) => new Date(value).toLocaleString(language, {
    timeZone: 'Europe/Moscow', dateStyle: 'short', timeStyle: 'short',
  });
  const minutes = new Intl.NumberFormat(language, { style: 'unit', unit: 'minute', unitDisplay: 'short' });
  const [opened, setOpened] = useState(false), [preview, setPreview] = useState<Preview | null>(null), [schedule, setSchedule] = useState<Schedule | null>(null);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [confirmation, setConfirmation] = useState(false);
  const [reviewed, setReviewed] = useState(false), [confirmed, setConfirmed] = useState(false), [receipt, setReceipt] = useState<Response['launch']>(undefined);
  const [firstOnly, setFirstOnly] = useState(true);
  const epoch = useRef(0);
  const invalidate = useCallback(() => { epoch.current++; }, []);
  useEffect(() => { epoch.current++; setOpened(false); setPreview(null); setSchedule(null); setError(''); setBusy(false); setConfirmation(false); setReviewed(false); setConfirmed(false); setReceipt(undefined); return invalidate; }, [businessId, collectionId, mobile, invalidate]);
  const request = (data: object) => {
    const path = `/partnership/collections/${encodeURIComponent(collectionId)}/launch`;
    const options = { method: 'POST', body: JSON.stringify({ business_id: businessId, ...data }) };
    return mobile ? fetch(`/api${path}`, { ...options, headers: mobileJsonHeaders() }).then(readMobileJson<Response>) : newAuth.makeRequest(path, options);
  };
  const check = async () => {
    const version = ++epoch.current; setOpened(true); setBusy(true); setError(''); setPreview(null); setReviewed(false); setConfirmed(false);
    try { const result: Response = await request({ action: 'preview', schedule: { ...schedule, first_touch_only: firstOnly } }); if (epoch.current !== version) return; if (!result.preview) throw new Error('Проверка не завершена. Повторите загрузку.'); setPreview(result.preview); setSchedule(result.preview.schedule); }
    catch (issue) { if (epoch.current === version) setError(language === 'ru' && issue instanceof Error ? issue.message : previewFailed); }
    finally { if (epoch.current === version) setBusy(false); }
  };
  const change = (value: Schedule) => { epoch.current++; setSchedule(value); setPreview(null); setError(''); setReviewed(false); setConfirmed(false); setConfirmation(false); setBusy(false); };
  const approve = async () => {
    if (!preview || !reviewed || !confirmed || busy || !preview.runtime_ready) return;
    const version = epoch.current; setBusy(true); setError('');
    try { const result: Response = await request({ action: 'confirm', schedule, digest: preview.digest, reviewed, confirmed }); if (epoch.current !== version) return; if (!result.launch) throw new Error('Статус не подтверждён. Обновите группу перед повтором.'); setReceipt(result.launch); setConfirmation(false); onLaunched?.(); }
    catch (issue) { if (epoch.current === version) { setError(language === 'ru' && issue instanceof Error ? issue.message : confirmationFailed); setConfirmation(false); setReviewed(false); setConfirmed(false); setPreview(null); } }
    finally { if (epoch.current === version) setBusy(false); }
  };
  const senderLabels = (channel: string) => Array.from(new Set((preview?.items || []).filter(item => item.touches[0].channel === channel).map(item => item.touches[0].sender_label))).join(', ') || emptyRecipients;
  const firstRange = (channel: string) => { const dates = (preview?.items || []).filter(item => item.touches[0].channel === channel).map(item => item.touches[0].scheduled_at).sort(); return dates.length ? `${moment(dates[0])} — ${moment(dates[dates.length - 1])} (UTC+3)` : emptyRecipients; };
  if (receipt) return <section aria-label={receiptLabel} className="space-y-2 rounded-xl border border-border p-4"><h2 className="text-xl font-semibold">{receiptTitle}</h2><p>{receiptCounts.replace('{companies}', formatCount(receipt.company_count)).replace('{messages}', formatCount(receipt.touch_count))} {deliveryHint}</p></section>;
  return <section aria-label={region} className="space-y-4 rounded-xl border border-border bg-card p-4 text-card-foreground">
    <h2 className="text-xl font-semibold">{title}</h2>
    <p className="text-sm text-muted-foreground">{intro}</p>
    <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={firstOnly} disabled={busy || confirmation} onChange={event => { setFirstOnly(event.target.checked); epoch.current++; setPreview(null); setReviewed(false); setConfirmed(false); }} />{firstOnlyLabel}</label>
    {!opened ? <Button onClick={() => void check()}>{checkLabel}</Button> : <>
      {busy && <p role="status">{checking}</p>}
      {error && <p role="alert">{error}</p>}
      {schedule && <fieldset disabled={busy} className="space-y-3"><legend className="font-semibold">{scheduleTitle}</legend>
        <label className="block text-sm">{telegramStart}<input type="datetime-local" className="mt-1 min-h-11 w-full rounded-md border border-border bg-background p-2" value={inputValue(schedule.telegram_start)} onChange={event => { if (event.target.value) change({ ...schedule, telegram_start: event.target.value + ':00+03:00' }); }} /></label>
        <label className="block text-sm">{emailStart}<input type="datetime-local" className="mt-1 min-h-11 w-full rounded-md border border-border bg-background p-2" value={inputValue(schedule.email_start)} onChange={event => { if (event.target.value) change({ ...schedule, email_start: event.target.value + ':00+03:00' }); }} /></label>
        <label className="block text-sm">{intervalLabel}<select className="mt-1 min-h-11 w-full rounded-md border border-border bg-background p-2" value={schedule.interval_minutes} onChange={event => { const interval = [3,5,10,15,30,60].find(value => String(value) === event.target.value); if (interval) change({ ...schedule, interval_minutes: interval }); }}>{[3, 5, 10, 15, 30, 60].map(value => <option key={value} value={value}>{minutes.format(value)}</option>)}</select></label>
        <p className="text-xs text-muted-foreground">{scheduleHint}</p>
      </fieldset>}
      {!busy && <Button variant="outline" onClick={() => void check()}>{schedule ? refreshCheck : retryCheck}</Button>}
      {preview && <>
        <p className="font-semibold">1. Telegram — {formatCount(preview.counts.telegram)} · 2. {email} — {formatCount(preview.counts.email)}</p>
        <p className="text-sm">Telegram: {senderLabels('telegram')} · {firstRange('telegram')}</p><p className="text-sm">{email}: {senderLabels('email')} · {firstRange('email')}</p>
        <p className="text-sm">{previewCounts.replace('{messages}', formatCount(preview.touch_count)).replace('{companies}', formatCount(preview.company_count))}</p>
        {preview.valid_until && <p className="text-xs text-muted-foreground">{expires.replace('{date}', moment(preview.valid_until) + ' (UTC+3)')}</p>}
        {preview.warning && <p role="alert">{preview.runtime_ready || language === 'ru' ? preview.warning : unavailable}</p>}
        <div className="space-y-2">{preview.items.map(item => <details key={item.campaign_id} className="rounded-lg border border-border p-3"><summary className="min-h-11 cursor-pointer text-sm font-medium">{item.name} · {item.touches[0].channel === 'telegram' ? 'Telegram' : email} · {moment(item.touches[0].scheduled_at)}</summary><p className="text-sm text-muted-foreground">{item.address}</p><p className="mt-2 break-words text-sm">{recipient}: {item.touches[0].recipient}</p><p className="text-sm">{sender}: {item.touches[0].sender_label}</p>{item.touches[0].contact_source && <a className="text-sm underline" href={item.touches[0].contact_source} target="_blank" rel="noopener noreferrer">{contactSource}</a>}{item.touches.map((touch,index) => <div key={touch.id} className="mt-3 space-y-2 border-t border-border pt-3"><h3 className="font-semibold">{index === 0 ? firstMessage : followup.replace('{number}', formatCount(index))}</h3><p className="text-sm">{moment(touch.scheduled_at)} (UTC+3)</p>{touch.subject && <p className="text-sm">{subject}: {touch.subject}</p>}<p className="whitespace-pre-wrap break-words text-sm">{touch.generated_text}</p></div>)}</details>)}</div>
        <Button disabled={!preview.runtime_ready || busy} onClick={() => { setReviewed(false); setConfirmed(false); setConfirmation(true); }}>{finalReview}</Button>
      </>}
    </>}
    <Dialog open={confirmation} onOpenChange={open => { if (!busy) setConfirmation(open); }}><DialogContent className="max-h-[85dvh] overflow-y-auto"><DialogHeader><DialogTitle>{confirmTitle}</DialogTitle><DialogDescription>{confirmDescription}</DialogDescription></DialogHeader>{preview && <div className="space-y-3"><div className="space-y-1 rounded-md border border-border p-3"><h3 className="font-semibold">1. Telegram · {recipients}: {formatCount(preview.counts.telegram)}</h3><p className="text-sm">{senderLabels('telegram')}</p><p className="text-sm">{firstRange('telegram')}</p></div><div className="space-y-1 rounded-md border border-border p-3"><h3 className="font-semibold">2. {email} · {recipients}: {formatCount(preview.counts.email)}</h3><p className="text-sm">{senderLabels('email')}</p><p className="text-sm">{firstRange('email')}</p></div><p>{total.replace('{companies}', formatCount(preview.company_count)).replace('{messages}', formatCount(preview.touch_count))} {firstOnly ? firstOnlyHint : followupHint}</p><label className="flex min-h-11 gap-2 text-sm"><input type="checkbox" checked={reviewed} onChange={event => setReviewed(event.target.checked)} disabled={busy} />{reviewedLabel}</label><label className="flex min-h-11 gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} disabled={busy} />{consent.replace('{messages}', formatCount(preview.touch_count))}</label><Button disabled={!reviewed || !confirmed || busy} onClick={() => void approve()}>{queue}</Button><Button variant="outline" disabled={busy} onClick={() => setConfirmation(false)}>{back}</Button></div>}</DialogContent></Dialog>
  </section>;
}
