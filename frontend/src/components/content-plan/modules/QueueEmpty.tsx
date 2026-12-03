import { contentQueueEmptyCopy } from '@/i18n/contentQueueEmptyCopy';
import type { Language } from '@/i18n/LanguageContext.logic';

export function QueueEmpty({ language, searching }: { language: Language; searching: boolean }) {
  const [, , title, searchHelp, filterHelp] = contentQueueEmptyCopy[language];
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-8 text-sm text-slate-600">
      <div className="font-semibold text-slate-950">{title}</div>
      <div className="mt-1 leading-6">{searching ? searchHelp : filterHelp}</div>
    </div>
  );
}
