import { counted } from './SetupRunProgress';

export type ServiceExplanation = {
  reason?: string;
  search_query?: { text: string; views: number; dated?: string | null };
};

export function ServiceChangeReason({ item, ru = true }: { item: ServiceExplanation; ru?: boolean }) {
  const query = item.search_query;
  if (!item.reason) return null;
  return <div className="space-y-1 break-words border-l-2 border-primary/30 pl-3 text-sm font-normal leading-6">
    <p>{item.reason}</p>
    {query && query.views > 0 && <p className="text-xs leading-5 text-muted-foreground">
      {ru ? 'Данные Wordstat' : 'Wordstat'} · «{query.text}» · {ru ? counted(query.views, 'показ', 'показа', 'показов') : query.views + ' impressions'}
      {query.dated && <> · <time dateTime={query.dated}>{ru ? query.dated.split('-').reverse().join('.') : query.dated}</time></>}
    </p>}
  </div>;
}
