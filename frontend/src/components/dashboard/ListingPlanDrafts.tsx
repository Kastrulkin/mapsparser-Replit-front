import { useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Check, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { listingHeadline } from '@/lib/listingHeadline';
import { workTitle } from './TodayWork';
import { ListingNews } from './ListingNews';

type Topic = {
  id: string; date: string; theme: string;
  primary?: boolean; text?: string; status?: 'draft_generated' | 'edited' | 'approved';
};

export type ListingPlan = {
  id: string; existing: boolean; days: number; start: string; end: string; items: Topic[];
  version?: string; remaining?: string[]; needs_rules_check?: boolean;
};

export type ReviewControls = {
  busy: boolean; message: string; quiet: boolean;
  change: (command: Record<string, unknown>) => Promise<boolean>;
};

function TopicList({ plan, date, open, ru }: {
  plan: ListingPlan; date: (day: string) => string; ru: boolean;
  open: (item: Topic, button: HTMLButtonElement) => void;
}) {
  return <ol className="divide-y divide-border">
    {plan.items.map(item => {
      const done = item.status === 'approved';
      const headline = listingHeadline(item.text, item.theme);
      const label = <><time className="shrink-0 text-muted-foreground sm:w-24" dateTime={item.date}>{date(item.date)}</time>
        <span className="min-w-0 grow basis-36 [overflow-wrap:anywhere]">{headline}</span></>;
      return <li key={item.id}>
        {item.text ? <button type="button" onClick={event => open(item, event.currentTarget)}
          className="flex min-h-11 w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-md py-2 text-left leading-5 hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring">
          {label}
          <span className="ml-auto inline-flex items-center gap-1 text-muted-foreground">
            {done && <Check aria-hidden className="size-4" />}
            {done ? (ru ? 'Согласовано' : 'Approved') : (ru ? 'Черновик' : 'Draft')}
            <ChevronRight aria-hidden className="size-4" />
          </span>
        </button> : <div className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 leading-5">
          {label}
          {!!plan.remaining?.length && !plan.remaining.includes(item.id) &&
            <span className="ml-auto text-muted-foreground">{ru ? 'Вне подборки' : 'Not included'}</span>}
        </div>}
      </li>;
    })}
  </ol>;
}

export function ListingPlanDrafts({ plan, publicationId, branch, date, ru, compact, controls, children }: {
  plan: ListingPlan; publicationId: string; branch: string; date: (day: string) => string;
  ru: boolean; compact: boolean; controls: ReviewControls; children: ReactNode;
}) {
  const { busy, quiet, change, message } = controls;
  const [selected, select] = useState<Topic>();
  const [edited, setEdited] = useState<string>();
  const [saved, setSaved] = useState(false);
  const [failed, setFailed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const primary = plan.items.find(item => item.primary);
  if (!primary?.text || !plan.version) return null;
  const approved = primary.status === 'approved';
  const remaining = plan.remaining ?? [];
  const drafts = plan.items.filter(item => item.text && item.status !== 'approved');
  const current = plan.items.find(item => item.id === selected?.id);
  const stale = selected && (current?.text !== selected.text || current?.status !== selected.status
    || current?.date !== selected.date || current?.theme !== selected.theme);
  const command = { kind: 'listing_plan', id: publicationId, version: plan.version, followup: true };
  const editing = edited !== undefined;
  const valid = edited?.trim() && edited.trim().length <= 3000;
  const count = remaining.length;
  const showList = approved || quiet;
  function open(item: Topic, button: HTMLButtonElement) {
    trigger.current = button;
    setEdited(undefined);
    setSaved(false);
    setFailed(false);
    select(item);
  }
  async function submit() {
    if (!selected || stale || (editing && !valid)) return;
    const text = edited?.trim() ?? selected.text;
    const action = editing ? 'save_draft' : 'approve_draft';
    if (!await change({ ...command, action, item_id: selected.id, text, confirmed: !editing })) {
      setFailed(true);
      return;
    }
    if (editing) {
      select({ ...selected, text, status: 'edited' });
      setEdited(undefined);
      setSaved(true);
      setFailed(false);
    } else {
      trigger.current = null;
      select(undefined);
    }
  }
  async function prepare() {
    if (await change({ ...command, action: 'prepare_remaining', confirmed: true, items: remaining })) {
      requestAnimationFrame(() => heading.current?.focus());
    }
  }
  const title = quiet ? (ru ? 'Контент-план на две недели' : 'Two-week content plan')
    : !approved ? (ru ? 'Подготовили вторую новость' : 'Your second post is ready')
    : count ? (ru ? 'Текст второй новости согласован' : 'Second post approved')
    : drafts.length ? (ru ? drafts.length === 1 ? 'Одна новость готова к проверке' : drafts.length + ' новости готовы к проверке'
      : drafts.length === 1 ? 'One draft ready for review' : drafts.length + ' drafts ready for review')
    : plan.items.every(item => item.status === 'approved') ? (ru ? 'Тексты согласованы' : 'Texts approved')
    : (ru ? 'Текст второй новости согласован' : 'Second post approved');
  const topics = <TopicList plan={plan} ru={ru} date={date} open={open} />;
  return <div className="min-w-0 space-y-3">
    <h3 ref={heading} tabIndex={-1} className={compact ? 'text-balance text-lg font-normal tracking-tight outline-none' : showList ? workTitle : 'text-sm font-normal text-muted-foreground'}>{title}</h3>
    {!showList && <>
      <p className="text-muted-foreground">{ru ? 'Яндекс Карты · По плану ' : 'Yandex Maps · Planned for '}{date(primary.date)}</p>
      <div className="relative isolate [container-type:inline-size]">
        <ListingNews preview={primary.text} ru={ru} compact={compact} inChat={compact} />
      </div>
      <Button type="button" className="min-h-11 font-normal" onClick={event => open(primary, event.currentTarget)}>
        {ru ? 'Посмотреть новость' : 'Review post'} <ArrowRight aria-hidden className="text-warning" />
      </Button>
    </>}
    {showList ? <>
      <p className="text-muted-foreground">{ru ? 'План на две недели' : 'Two-week plan'} · {date(plan.start)} – {date(plan.end)}</p>
      {topics}
      {count > 0 && !quiet ? <>
        <p className="leading-5 text-muted-foreground">{ru ? 'Напишем тексты для оставшихся тем. Без списания кредитов. Публикацию согласуем отдельно.'
          : 'We’ll draft the remaining topics at no credit cost. Publishing requires separate approval.'}</p>
        <Button type="button" className="min-h-11 h-auto whitespace-normal font-normal" disabled={busy} onClick={prepare}>
          {ru ? 'Подготовить ещё ' + (count === 1 ? '1 новость' : count + ' новости')
            : 'Draft ' + (count === 1 ? '1 post' : count + ' posts')} <ArrowRight aria-hidden className="text-warning" />
        </Button>
      </> : <p className="leading-5 text-muted-foreground">{ru ? 'Публикацию на Яндекс Картах согласуем отдельно.' : 'Publishing to Yandex Maps requires separate approval.'}</p>}
      {children}
    </> : <details>
      <summary className="min-h-11 cursor-pointer py-3 text-muted-foreground">{ru ? 'Контент-план на две недели' : 'Two-week content plan'} · {date(plan.start)} – {date(plan.end)}</summary>
      {topics}
      {children}
    </details>}
    <Dialog open={Boolean(selected)} onOpenChange={value => { if (!value && !busy) select(undefined); }}>
      {selected && <DialogContent closeLabel={ru ? 'Закрыть' : 'Close'}
        className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-xl overflow-y-auto rounded-2xl [overflow-wrap:anywhere]"
        onCloseAutoFocus={event => { event.preventDefault(); (trigger.current ?? heading.current)?.focus(); }}>
        <DialogHeader className="pr-6 text-left">
          <DialogTitle className="text-balance text-xl font-normal tracking-tight">
            {editing ? (ru ? 'Изменить новость' : 'Edit post') : selected.status === 'approved'
              ? (ru ? 'Согласованный текст' : 'Approved text') : (ru ? 'Новость для Яндекс Карт' : 'Yandex Maps post')}
          </DialogTitle>
          <DialogDescription>{branch} · {date(selected.date)}</DialogDescription>
        </DialogHeader>
        {editing ? <>
          <Textarea autoFocus aria-label={ru ? 'Текст новости' : 'Post text'} value={edited} rows={10} disabled={busy}
            className="max-h-[46dvh] resize-y text-base leading-relaxed" onChange={event => setEdited(event.target.value)} />
          <p className="text-sm tabular-nums text-muted-foreground">{edited.trim().length} / 3000</p>
        </> : <p className="whitespace-pre-wrap leading-relaxed">{selected.text}</p>}
        {failed && message && <p role="alert" className="text-sm text-destructive">{message}</p>}
        {stale ? <>
          <p role="alert" className="text-sm">{current?.status === 'approved'
            ? (ru ? 'Этот текст уже согласован в другой вкладке.' : 'This text was already approved elsewhere.')
            : (ru ? 'Новость изменилась. Проверьте свежую версию перед согласованием.' : 'The post changed. Review the latest version.')}</p>
          <Button className="min-h-11 font-normal" onClick={() => select(undefined)}>{ru ? 'Вернуться к плану' : 'Back to plan'}</Button>
        </> : selected.status !== 'approved' && <>
          {saved && !editing && <p role="status" className="text-sm text-muted-foreground">{ru ? 'Правки сохранены.' : 'Changes saved.'}</p>}
          <p className="text-sm text-muted-foreground">{ru ? 'Согласуем только текст. Ничего не опубликуем и не поставим в очередь.'
            : 'Text approval only. Nothing will be published or queued.'}</p>
          <div className="sticky -bottom-6 flex flex-wrap gap-x-2 gap-y-1 border-t border-border bg-background py-2">
            <Button type="button" className="min-h-11 font-normal" disabled={busy || (editing && !valid)} onClick={submit}>
              {editing ? (ru ? 'Сохранить правки' : 'Save changes') : (ru ? 'Согласовать текст' : 'Approve text')}
            </Button>
            <Button type="button" variant="ghost" className="min-h-11 px-2 font-normal" disabled={busy}
              onClick={() => { setEdited(editing ? undefined : selected.text); setFailed(false); }}>
              {editing ? (ru ? 'Отмена' : 'Cancel') : (ru ? 'Изменить' : 'Edit')}
            </Button>
          </div>
        </>}
      </DialogContent>}
    </Dialog>
  </div>;
}
