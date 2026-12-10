import { DashboardPageHeader } from '@/components/dashboard/DashboardPrimitives';
import { Link, useOutletContext } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { contentCopy } from '@/content/contentCopy';
import { workCoherenceCopy } from '@/i18n/workCoherenceCopy';
import { workNavigationCopy } from '@/lib/workNavigation';
import { featureFlags } from '@/config/featureFlags';
import { Route, MessageSquare, Radar, BarChart3, ArrowRight, BookOpen, ClipboardList } from 'lucide-react';

export const MorePage = () => {
 const { language } = useLanguage(); const copy = workNavigationCopy(language); const extra = workCoherenceCopy(language);
 const { currentBusiness } = useOutletContext<{ currentBusiness?: { web_tracking_available?: boolean } | null }>();
 const items = [
  { path: '/dashboard/growth-paths', icon: Route, tour: 'nav-growth-paths', label: extra.utilities[0] },
  { path: '/dashboard/work-journal', icon: MessageSquare, tour: 'nav-work-journal', label: extra.utilities[1] },
  { path: '/dashboard/chats', icon: MessageSquare, tour: 'nav-chats', label: extra.utilities[2] },
  { path: '/dashboard/telegram-radar', icon: Radar, tour: 'nav-telegram-radar', label: extra.utilities[3] },
  ...(featureFlags.webTracking && currentBusiness?.web_tracking_available ? [{ path: '/dashboard/web-analytics', icon: BarChart3, tour: 'nav-web-analytics', label: extra.utilities[4] }] : []),
  { path: '/articles', icon: BookOpen, tour: undefined, label: contentCopy[language].navigation.articles.name },
  { path: '/dashboard/activity', icon: ClipboardList, tour: undefined, label: language === 'ru' ? 'Журнал выполнения' : 'Activity history' },
 ];
 return <div className="space-y-6 pb-10"><DashboardPageHeader title={copy.label('more')} /><nav aria-label={copy.label('more')} className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card text-card-foreground">{items.map((item) => <Link key={item.path} to={item.path === "/articles" && language !== "ru" ? `/articles?lang=${language}` : item.path} reloadDocument={item.path === "/articles"} data-tour-target={item.tour} className="flex min-h-16 items-center gap-4 rounded-lg p-4 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"><item.icon className="h-5 w-5 shrink-0" aria-hidden="true" /><span className="min-w-0 flex-1 text-sm font-medium">{item.label}</span><ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" /></Link>)}</nav></div>;
};
