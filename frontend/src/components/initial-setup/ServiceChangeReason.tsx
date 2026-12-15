import { counted } from './SetupRunProgress';

export type ServiceExplanation = {
  reason?: string;
  ai_edit?: 'written' | 'selected' | 'site';
  search_query?: { text: string; views: number; dated?: string | null; region?: string };
};

export function ServiceChangeReason({ item, ru = true }: { item: ServiceExplanation; ru?: boolean }) {
  const query = item.search_query;
  if (!item.reason) return null;
  return <div className="space-y-1 break-words border-l-2 border-primary/30 pl-3 text-sm font-normal leading-6">
    <p>{item.reason}</p>
    {item.ai_edit && <p className="text-xs text-muted-foreground">
      {item.ai_edit === 'selected' ? (ru ? 'Вариант отобрал ИИ' : 'Selected by AI')
        : item.ai_edit === 'site' ? (ru ? 'Источник · сайт компании' : 'Source · business website')
        : (ru ? 'Черновик подготовил ИИ' : 'Drafted by AI')}
    </p>}
    {query && query.views > 0 && <p className="text-xs leading-5 text-muted-foreground">
      Wordstat · {query.region || (ru ? 'регион не указан' : 'region unspecified')} · «{query.text}» · {ru ? counted(query.views, 'показ', 'показа', 'показов') : query.views + ' impressions'}
      {query.dated && <> · <time dateTime={query.dated}>{ru ? query.dated.split('-').reverse().join('.') : query.dated}</time></>}
    </p>}
  </div>;
}


export type ServiceAnalysis = {
  state: string;
  reviews?: number;
  assessed?: number;
  sites?: number;
  city?: string;
  regional?: number;
};

export function ServiceAnalysisNote({ analysis, ru = true }: { analysis?: ServiceAnalysis; ru?: boolean }) {
  if (!analysis || analysis.state === 'unchanged') return null;
  if (analysis.state === 'pending' || analysis.state === 'queued') {
    return <p className="text-sm text-muted-foreground" role="status">
      {ru ? 'Дополнительно сверяем услуги с поиском и данными филиала. Результат появится здесь.' : 'Checking search data and branch details. Results will appear here.'}
    </p>;
  }
  if (analysis.state !== 'ready' || !analysis.assessed) return <p className="text-sm text-muted-foreground">
    {ru ? 'Проверка ИИ не завершена. Доступен разбор по каталогу.' : 'AI review is incomplete. Catalog checks are available.'}
  </p>;
  return <details className="text-sm text-muted-foreground">
    <summary className="min-h-11 cursor-pointer py-2 underline decoration-border underline-offset-4">
      {ru ? 'Что учли при проверке услуг' : 'Sources for this review'}
    </summary>
    <ul className="space-y-1 border-l-2 border-border pl-3">
      <li>{ru ? 'ИИ проверил ' + counted(analysis.assessed, 'услугу', 'услуги', 'услуг') + '.' : 'Services reviewed by AI · ' + analysis.assessed}</li>
      <li>{analysis.city && analysis.regional
        ? 'Wordstat · ' + analysis.city + ' · ' + (ru ? counted(analysis.regional, 'услуга', 'услуги', 'услуг') : analysis.regional)
        : (ru ? 'Спрос по городу не подтверждён.' : 'Local demand unavailable.')}</li>
      <li>{analysis.reviews
        ? (ru ? 'Проверили, что упоминают клиенты в отзывах филиала. Всего отзывов — ' : 'Branch reviews checked · ') + analysis.reviews
        : (ru ? 'Нет отзывов с текстом для этой точки.' : 'No written branch reviews available.')}</li>
      <li>{analysis.sites ? (ru ? 'Сверили услуги с сайтом компании.' : 'Checked against the business website.')
        : (ru ? 'Подтверждённых данных с сайта нет.' : 'No verified website information.')}</li>
    </ul>
  </details>;
}
