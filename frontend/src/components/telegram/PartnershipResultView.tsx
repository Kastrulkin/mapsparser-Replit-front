import { useLanguage } from '@/i18n/LanguageContext.logic';
import { workDiscussionCopy } from './workDiscussionCopy';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, History, Pencil, Plus, RefreshCw } from 'lucide-react';
import { ruCountLabel } from '@/lib/ruPlural';
import { Button } from '@/components/ui/button';
import { partnerResultGroups, resultDate, wasContacted, type ResultLead, type ResultLetter } from '@/lib/mobileWorkResults';

const actionClass = 'h-auto min-h-11 justify-start whitespace-normal rounded-xl px-2 py-1 text-left text-zinc-200 hover:bg-amber-300/[0.07] hover:text-amber-100 focus-visible:ring-amber-300 focus-visible:ring-offset-zinc-950';
const filterClass = 'h-auto min-h-11 whitespace-normal rounded-xl px-2 text-sm focus-visible:ring-amber-300 focus-visible:ring-offset-zinc-950';
const companyCount = (count: number) => ruCountLabel(count, 'компания', 'компании', 'компаний');
const letterCount = (count: number) => ruCountLabel(count, 'письмо', 'письма', 'писем');

const letterChannels: Record<string, string> = { email: 'Эл. почта', telegram: 'Telegram', vk: 'ВКонтакте', whatsapp: 'WhatsApp', max: 'MAX', manual: 'Канал не выбран' };

export function PartnershipResultView({ businessId, leads, letters, edit, discuss, launch, refresh, focusLeadId, preparedMessages }: { preparedMessages?: ReactNode; businessId: string; focusLeadId?: string; leads: ResultLead[]; letters: ResultLetter[]; edit: (leadId?: string, partner?: boolean) => void; discuss?: (leadId: string) => void; launch: () => void; refresh: () => void }) {
  const { language } = useLanguage();
  const [, discussPartner] = workDiscussionCopy[language];
  const groups = useMemo(() => partnerResultGroups(leads, letters), [leads, letters]);
  const storageKey = `localos:partner-result:${businessId}`;
  const [working, setWorking] = useState(() => { try { return localStorage.getItem(storageKey) || ''; } catch { return ''; } });
  const [browsing, setBrowsing] = useState('');
  const [history, setHistory] = useState(false);
  const [all, setAll] = useState(false);
  const [limit, setLimit] = useState(25);
  useEffect(() => { setBrowsing(''); setHistory(false); setAll(false); setLimit(25); try { setWorking(localStorage.getItem(storageKey) || ''); } catch { setWorking(''); } }, [businessId, storageKey]);
  const current = groups.find(group => group.id === working) || groups.find(group => group.id !== 'letters-only' && group.letters.length > 0) || groups[0];
  const group = groups.find(item => item.id === browsing) || groups.find(item => item.leads.some(lead => lead.id === focusLeadId)) || current;
  const scrolledFocus = useRef('');
  useEffect(() => {
    if (!focusLeadId || !group) return;
    const index = group.leads.findIndex(lead => lead.id === focusLeadId);
    if (index < 0) return;
    setAll(true);
    setLimit(Math.max(25, index + 1));
  }, [businessId, focusLeadId, group]);
  useEffect(() => {
    if (!focusLeadId || scrolledFocus.current === `${businessId}:${focusLeadId}`) return;
    const target = document.getElementById(`partner-result-${focusLeadId}`);
    if (!target) return;
    target.scrollIntoView?.({ block: 'center' });
    scrolledFocus.current = `${businessId}:${focusLeadId}`;
  }, [businessId, focusLeadId, group, all, limit]);
  const visible = (group?.leads || []).filter(lead => all || !wasContacted(lead));
  const choose = (id: string) => { setBrowsing(id); setHistory(false); setAll(false); setLimit(25); };
  const pin = () => { if (!group) return; setWorking(group.id); try { localStorage.setItem(storageKey, group.id); } catch { /* Selection still works for this visit. */ } };
  return <section aria-label="Подборка партнёров" className="space-y-3">
    <header className="miniapp-panel p-4">
      <h2 className="font-semibold">{group?.id !== current?.id ? 'Подборка из истории' : 'Подборка партнёров'}</h2>
      {group ? <>
        <p className="mt-1 text-sm tabular-nums text-stone-300">
          {companyCount(group.leads.length)}{group.letters.length > 0 && ` · ${letterCount(group.letters.length)}`}
        </p>
        <p className="mt-1 text-xs text-stone-400">{group.title}{group.createdAt && ` · ${resultDate(group.createdAt)}`}</p>
      </> : <p className="mt-1 text-sm text-stone-400">Подборок пока нет.</p>}
      <div className="mt-3 grid grid-cols-2 gap-1 border-t border-white/10 pt-2">
        <Button type="button" variant="ghost" className={actionClass} onClick={launch}><Plus aria-hidden="true" className="text-amber-200/75" />Новая подборка</Button>
        {group && <Button type="button" variant="ghost" className={actionClass} onClick={() => edit()}><Pencil aria-hidden="true" className="text-amber-200/75" />Изменить подборку</Button>}
        <Button type="button" variant="ghost" className={actionClass} onClick={() => setHistory(!history)} aria-expanded={history} disabled={!groups.length}><History aria-hidden="true" className="text-amber-200/75" />История подборок</Button>
        <Button type="button" variant="ghost" className={actionClass} onClick={refresh}><RefreshCw aria-hidden="true" className="text-amber-200/75" />Обновить</Button>
      </div>
      {group?.id !== current?.id && <div className="mt-2 flex flex-wrap gap-1 border-t border-white/10 pt-2">
        <Button type="button" variant="ghost" className={actionClass} onClick={pin}>Открывать эту подборку первой</Button>
        <Button type="button" variant="ghost" className={actionClass} onClick={() => choose(current?.id || '')}>Вернуться к актуальной</Button>
      </div>}
    </header>
    {history && <section aria-label="История подборок" className="miniapp-panel divide-y divide-white/10 px-2">
      {groups.map(item => <Button key={item.id} type="button" variant="ghost" className={actionClass + ' min-h-12 w-full'} onClick={() => choose(item.id)}>
        {item.title}{item.createdAt && ` · ${resultDate(item.createdAt)}`} · {companyCount(item.leads.length)}{item.letters.length > 0 && ` · ${letterCount(item.letters.length)}`}{item.id === current?.id ? ' · текущая' : ''}
      </Button>)}
    </section>}
    {preparedMessages}
    {group && <>
      <div role="group" aria-label="Фильтр компаний" className="miniapp-panel grid grid-cols-2 gap-1 p-1">
        <Button type="button" variant="ghost" className={filterClass + (!all ? ' miniapp-bronze-active text-amber-50 hover:bg-amber-900 hover:text-amber-50' : ' text-stone-300 hover:bg-white/5 hover:text-white')} aria-pressed={!all} onClick={() => { setAll(false); setLimit(25); }}>Ещё не писали</Button>
        <Button type="button" variant="ghost" className={filterClass + (all ? ' miniapp-bronze-active text-amber-50 hover:bg-amber-900 hover:text-amber-50' : ' text-stone-300 hover:bg-white/5 hover:text-white')} aria-pressed={all} onClick={() => { setAll(true); setLimit(25); }}>Вся подборка</Button>
      </div>
      {visible.length > 0 ? <div className="miniapp-panel divide-y divide-white/10 px-4">
        {visible.slice(0, limit).map(lead => {
          const drafts = group.letters.filter(letter => letter.lead_id === lead.id);
          const contact = [lead.address || lead.city, wasContacted(lead) ? 'Уже писали' : ''].filter(Boolean).join(' · ');
          return <article id={`partner-result-${lead.id}`} key={lead.id} className="min-w-0 py-3">
            <h3 className="break-words font-semibold">{lead.name || 'Компания'}</h3>
            {contact && <p className="mt-1 break-words text-sm text-stone-400">{contact}</p>}
            {drafts.map(letter => <details open={focusLeadId === lead.id ? true : undefined} key={letter.id} className="group mt-2 border-t border-white/10">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg py-2 text-sm font-medium focus-visible:outline focus-visible:outline-amber-300 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1">Прочитать письмо · {letterChannels[letter.channel || ''] || 'Канал не выбран'} · {letter.status === 'approved' ? 'Утверждено' : 'Черновик'}</span>
                <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-amber-200/75 group-open:rotate-180" />
              </summary>
              <p className="break-words text-xs text-stone-400">Кому: {letter.recipient_value || letter.learning_note_json?.recipient || 'Адресат не выбран'}</p>
              {letter.recipient_source_url && /^https?:\/\//i.test(letter.recipient_source_url) && <a className="text-xs underline" href={letter.recipient_source_url} target="_blank" rel="noopener noreferrer">Источник контакта</a>}
              {/^(?:jur|legal|privacy|dpo|abuse)@/i.test(letter.recipient_value || letter.learning_note_json?.recipient || '') && <p className="mt-2 text-xs text-amber-200">Это может быть служебная почта. Проверьте получателя перед отправкой.</p>}
              {letter.channel === 'vk' && <p className="mt-2 text-xs text-stone-400">ВКонтакте: ручная отправка.</p>}
              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-zinc-200">{letter.edited_text || letter.approved_text || letter.generated_text || 'Текст пока не сохранён.'}</p>
              <Button type="button" variant="ghost" className={actionClass + ' mt-2 text-amber-200'} onClick={() => edit(lead.id)}>Редактировать письмо</Button>
            </details>)}
            <div className="mt-1 flex flex-wrap gap-x-1">
              {discuss && <Button type="button" variant="ghost" className={actionClass + ' text-amber-200'} onClick={() => discuss(lead.id)}>{discussPartner}</Button>}
              <Button type="button" variant="ghost" className={actionClass} onClick={() => edit(lead.id, true)}>Изменить партнёра</Button>
            </div>
          </article>;
        })}
      </div> : <p role="status" className="text-sm text-stone-400">{all ? 'В подборке нет компаний.' : 'Всем в этой подборке уже писали.'}</p>}
      {visible.length > limit && <Button type="button" variant="ghost" className={actionClass} onClick={() => setLimit(limit + 25)}>Показать ещё</Button>}
    </>}
  </section>;
}
