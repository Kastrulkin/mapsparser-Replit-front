import { useEffect, useState } from 'react';
import { newAuth } from '@/lib/auth_new';
import { Button } from '@/components/ui/button';
import { AnalyticsSection, AnalyticsSummaryGrid } from './ProspectingAnalyticsBlocks';

type Summary = { sent: number; contacted: number; human_replies: number; replied: number; reply_rate: number | null; converted: number; conversion_rate: number | null; confirmed: number; technical_replies: number; unverified_sends: number };
type Role = { key: string; label: string; sent: number; contacted: number; replied: number; converted: number; reply_rate: number | null };
type Report = { summary: Summary; by_role: Role[]; by_channel: Record<string, number>; by_origin: Record<string, number>; reply_types: Record<string, number>; queue: Record<string, number>; daily: { date: string; sent: number; human_replies: number }[]; can_view_all: boolean; sync: { last_success_at?: string; error_code?: string; complete: boolean; read_enabled: boolean }[] };
const roles = [['all', 'Все типы'], ['clients', 'Клиенты'], ['suppliers', 'Поставщики'], ['partners', 'Партнёры'], ['creators', 'Блогеры'], ['unknown', 'Тип не указан']];
const replyNames: Record<string, string> = { question: 'Вопрос / ответ человека', interested: 'Интерес', not_interested: 'Отказ', unsubscribe: 'Просьба не писать', complaint: 'Жалоба', human_unknown: 'Ответ человека', out_of_office: 'Автоответ', system_acknowledgement: 'Системное уведомление', permanent_delivery_failure: 'Контакт недоступен', temporary_delivery_failure: 'Временная недоставка', bounce: 'Недоставка', unknown: 'Не классифицировано' };
const queueNames: Record<string, string> = { queued: 'В очереди', scheduled: 'Запланировано', paused: 'На паузе', failed: 'Ошибка', sent: 'Отправлено', delivered: 'Доставлено', sending: 'Отправляется', cancelled: 'Отменено', draft: 'Черновик' };
const percent = (value: number | null) => value === null ? '—' : `${value}%`;
const counts = (values: Record<string, number>, labels: Record<string, string>) => Object.entries(values).map(([key, count]) => `${labels[key] || key}: ${count}`).join(' · ') || 'Пока нет данных';

export function OutreachStatistics(props: { businessId?: string; platform?: boolean }) {
  if (!props.platform && !props.businessId) return <AnalyticsSection title="Статистика аутрича"><p className="text-sm text-muted-foreground">Выберите кабинет клиента, чтобы увидеть его отправки и ответы.</p></AnalyticsSection>;
  return <StatisticsPanel key={JSON.stringify([props.businessId, props.platform])} {...props} />;
}

function StatisticsPanel({ businessId, platform = false }: { businessId?: string; platform?: boolean }) {
  const [days, setDays] = useState('30');
  const [role, setRole] = useState('all');
  const [all, setAll] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [canViewAll, setCanViewAll] = useState(false);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let current = true;
    setReport(null); setError(''); setLoading(true);
    const query = new URLSearchParams({ scope_type: platform ? 'platform' : 'business', days, role, all_scopes: String(all) });
    if (!platform) query.set('business_id', businessId || '');
    newAuth.makeRequest(`/outreach/analytics/overview?${query}`).then((data: Report) => {
      if (!data?.summary || !Array.isArray(data.by_role) || !Array.isArray(data.sync)) throw new Error('Не удалось прочитать статистику. Повторите запрос.');
      if (current) { setReport(data); setCanViewAll(data.can_view_all); }
    }).catch(reason => { if (current) setError(reason instanceof Error ? reason.message : 'Статистика недоступна'); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [businessId, platform, days, role, all, refresh]);
  const selectClass = 'min-h-10 rounded-md border border-input bg-background px-3 text-sm';
  const summary = report?.summary;
  const stale = report?.sync.some(source => source.error_code || !source.read_enabled || !source.complete || !source.last_success_at || Date.now() - new Date(source.last_success_at).getTime() > 30 * 60000);
  return <AnalyticsSection title="Статистика аутрича" description="По сохранённой переписке и подтверждениям отправки, по всем подборкам выбранного кабинета. Время — Москва. Импорт охватывает подключённые ярлыки, а не весь почтовый ящик.">
    <div className="flex flex-wrap items-end gap-3">
      <label className="grid gap-1 text-xs">Период<select className={selectClass} value={days} onChange={event => setDays(event.target.value)}><option value="7">7 дней</option><option value="30">30 дней</option><option value="90">90 дней</option><option value="365">Год</option><option value="0">Вся история</option></select></label>
      <label className="grid gap-1 text-xs">Кому пишем<select className={selectClass} value={role} onChange={event => setRole(event.target.value)}>{roles.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      {canViewAll ? <label className="grid gap-1 text-xs">Охват<select className={selectClass} value={String(all)} onChange={event => setAll(event.target.value === 'true')}><option value="false">{platform ? 'Собственный аутрич LocalOS' : 'Текущий кабинет'}</option><option value="true">Все клиенты и LocalOS</option></select></label> : null}
      <Button variant="outline" disabled={loading} onClick={() => setRefresh(value => value + 1)}>Обновить статистику</Button>
    </div>
    {loading ? <p role="status" className="text-sm text-muted-foreground">Собираем статистику…</p> : null}
    {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    {summary && report ? <>
      <AnalyticsSummaryGrid columnsClassName="sm:grid-cols-2 xl:grid-cols-3" items={[
        { key: 'sent', label: 'Отправлено сообщений', value: summary.sent, helper: 'Gmail, подтверждение провайдера или сохранённое ручное подтверждение. Отправка не гарантирует доставку.' },
        { key: 'contacted', label: 'Компаний в кабинетах', value: summary.contacted, helper: 'Получили исходящее за период. Компания в разных кабинетах считается отдельно.' },
        { key: 'replied', label: 'Ответили', value: `${summary.replied} · ${percent(summary.reply_rate)}`, helper: 'Компании с ответом человека после исходящего из выбранного периода.' },
        { key: 'converted', label: 'Конверсия по CRM', value: `${summary.converted} · ${percent(summary.conversion_rate)}`, helper: `Текущий статус «Сделка» среди этих компаний. Подтверждённых соглашений: ${summary.confirmed}.` },
        { key: 'human', label: 'Сообщения людей', value: summary.human_replies, helper: 'Все входящие сообщения людей за период, включая диалоги, начатые клиентом.' },
        { key: 'technical', label: 'Технические ответы', value: summary.technical_replies, helper: 'Автоответы, уведомления и недоставки отдельно от ответов людей.' },
      ]} />
      {!summary.sent && !summary.human_replies ? <p className="text-sm text-muted-foreground">За этот период нет сохранённых отправок и ответов. Выберите «Вся история» или проверьте синхронизацию в «Ответах».</p> : null}
      <div className="overflow-x-auto"><table className="w-full text-sm"><caption className="pb-2 text-left font-medium">По типу адресата</caption><thead><tr className="border-b text-left"><th className="p-2">Тип</th><th className="p-2">Сообщений</th><th className="p-2">Компаний</th><th className="p-2">Ответили</th><th className="p-2">Конверсия в ответ</th><th className="p-2">Сделка в CRM</th></tr></thead><tbody>{report.by_role.map(item => <tr key={item.key} className="border-b"><th className="p-2 text-left font-normal">{item.label}</th><td className="p-2">{item.sent}</td><td className="p-2">{item.contacted}</td><td className="p-2">{item.replied}</td><td className="p-2">{percent(item.reply_rate)}</td><td className="p-2">{item.converted}</td></tr>)}</tbody></table></div>
      <p className="text-xs text-muted-foreground">Тип определяется по сохранённой категории и кампании. Неразмеченные компании показаны отдельно. Конверсия считается по компаниям в кабинетах с исходящим за период; входящие без предшествующего исходящего в знаменатель не входят. Статус CRM не подтверждает заключение договора.</p>
      <div className="grid gap-3 text-sm md:grid-cols-2"><p><strong>Каналы:</strong> {counts(report.by_channel, { email: 'Почта', telegram: 'Telegram', vk: 'ВКонтакте', whatsapp: 'WhatsApp', max: 'MAX', manual: 'Ручной канал' })}<br /><strong>Источник:</strong> {counts(report.by_origin, { gmail: 'Gmail, без связанной отправки LocalOS', localos: 'LocalOS', manual: 'Подтверждено вручную' })}</p><p><strong>Входящие за период:</strong> {counts(report.reply_types, replyNames)}<br /><strong>Состояние всей очереди сейчас:</strong> {counts(report.queue, queueNames)}</p></div>
      {summary.unverified_sends ? <p role="status" className="text-sm text-destructive">В очереди есть {summary.unverified_sends} записей со статусом отправки без полного подтверждения. В фактические отправки они не включены.</p> : null}
      <details><summary className="cursor-pointer text-sm font-medium">Динамика по дням</summary><div className="max-h-72 overflow-auto"><table className="w-full text-sm"><thead><tr className="text-left"><th className="p-2">Дата</th><th className="p-2">Исходящих</th><th className="p-2">Ответов людей</th></tr></thead><tbody>{report.daily.map(item => <tr key={item.date} className="border-b"><td className="p-2">{item.date}</td><td className="p-2">{item.sent}</td><td className="p-2">{item.human_replies}</td></tr>)}</tbody></table></div></details>
      <p role="status" className={`text-xs ${stale ? 'text-destructive' : 'text-muted-foreground'}`}>{report.sync.length ? report.sync.map((source, index) => `Gmail ${index + 1}: ${source.last_success_at ? new Date(source.last_success_at).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' }) : 'нет успешной проверки'}${source.error_code ? ' · ошибка синхронизации' : !source.complete ? ' · импорт не завершён' : ''}`).join(' · ') : 'Gmail не подключён к этому кабинету.'}{stale ? ' Данные могут быть неполными; отсутствие ответа не подтверждено.' : ''}</p>
    </> : null}
  </AnalyticsSection>;
}
