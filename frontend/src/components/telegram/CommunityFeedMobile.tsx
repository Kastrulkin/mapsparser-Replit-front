import { openMiniAppLink } from "@/lib/miniAppPlatform";
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, BarChart3, CircleAlert, Loader2, MessageSquareText, Plus, Radio, RefreshCw, Send } from 'lucide-react';
import { useCallback, useContext, useEffect, useMemo, useState } from 'react';

import {
	communityFeedTimeLabel,
	type CommunityFeedItem,
	type CommunityFeedPayload
} from '@/lib/communityFeed';
import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { communityFeedCopy } from '@/i18n/communityFeedCopy';
import { communityFeedMobileCopy } from '@/i18n/communityFeedMobileCopy';
import { mobileAuthHeaders, mobileScopeQuery, readMobileJson } from '@/lib/mobileDataClient';
import type { MobileScope } from './ScopeProvider.logic';

export type { CommunityFeedItem, CommunityFeedPayload, CommunityFeedTopic, CommunityFeedTrend } from '@/lib/communityFeed';

const previewPayload: CommunityFeedPayload = {
  topics: [
    {
      id: 'topic-prices',
      eyebrow: 'Главная тема',
      title: 'Растут цены на красители',
      description: 'Владельцы салонов сравнивают поставщиков и обсуждают, как сохранить маржу.',
      message_count: 21,
      sources_count: 3,
      source_name: 'Beauty Business Club',
      source_url: 'https://t.me/beauty_business/101',
      last_discussed_at: new Date().toISOString(),
    },
    {
      id: 'topic-marking',
      eyebrow: 'Обсуждали',
      title: 'Новые правила маркировки',
      description: 'Предприниматели делятся первыми результатами внедрения.',
      source_name: 'Салоны России',
      source_url: 'https://t.me/salons/204',
      last_discussed_at: new Date().toISOString(),
    },
  ],
  topic_trends: [
    { key: 'month', label: 'Месяц', period_days: 30, message_count: 124, sample_size: 124, topics: [{ key: 'topic-1', title: 'Работа с пустыми окнами', message_count: 34, percent: 27 }, { key: 'topic-2', title: 'Продвижение через короткие видео', message_count: 26, percent: 21 }, { key: 'topic-3', title: 'Повышение цен на услуги', message_count: 19, percent: 15 }, { key: 'topic-4', title: 'Скрипты для администраторов', message_count: 14, percent: 11 }, { key: 'topic-5', title: 'Новые процедуры и материалы', message_count: 12, percent: 10 }] },
    { key: 'quarter', label: 'Квартал', period_days: 90, message_count: 356, sample_size: 356, topics: [{ key: 'topic-1', title: 'Работа с пустыми окнами', message_count: 82, percent: 23 }, { key: 'topic-2', title: 'Продвижение через короткие видео', message_count: 68, percent: 19 }, { key: 'topic-3', title: 'Повышение цен на услуги', message_count: 57, percent: 16 }, { key: 'topic-4', title: 'Скрипты для администраторов', message_count: 43, percent: 12 }, { key: 'topic-5', title: 'Новые процедуры и материалы', message_count: 36, percent: 10 }] },
    { key: 'year', label: 'Год', period_days: 365, message_count: 1084, sample_size: 900, topics: [{ key: 'topic-1', title: 'Продвижение через короткие видео', message_count: 180, percent: 20 }, { key: 'topic-2', title: 'Работа с пустыми окнами', message_count: 162, percent: 18 }, { key: 'topic-3', title: 'Повышение цен на услуги', message_count: 126, percent: 14 }, { key: 'topic-4', title: 'Скрипты для администраторов', message_count: 99, percent: 11 }, { key: 'topic-5', title: 'Новые процедуры и материалы', message_count: 90, percent: 10 }] },
  ],
  items: [
    { id: 'message-1', platform: 'telegram', source_name: 'Beauty Business Club', text: 'Собрали сравнение цен поставщиков на август и разобрали, как изменения влияют на себестоимость услуг.', published_at: new Date().toISOString(), url: 'https://t.me/beauty_business/101' },
    { id: 'message-2', platform: 'telegram', source_name: 'Салоны России', text: 'Коллеги, кто уже перешёл на новую схему маркировки? Делимся ошибками и решениями.', published_at: new Date(Date.now() - 3600000).toISOString(), url: 'https://t.me/salons/204' },
  ],
  inbound_items: [{ id: 'reply-1', channel: 'telegram', classification: 'interested', sender_name: 'Анна про Петербург', text: 'Да, интересно обсудить бартер.', received_at: new Date().toISOString(), flow_type: 'influencer', target: { screen: 'influencers', item_id: 'reply-1' } }],
  cursor: null,
  as_of: new Date().toISOString(),
  freshness: { status: 'live', updated_at: new Date().toISOString() },
  available_actions: ['community_sources.manage'],
};

const spring = { type: 'spring', duration: 0.3, bounce: 0 };

const openExternal = (url?: string | null) => {
  if (!url) return;
  openMiniAppLink(url);
};

const FeedSkeleton = ({ label }: { label: string }) => <div aria-label={label} className="space-y-3 px-4">
  <div className="h-[430px] animate-pulse rounded-[26px] bg-white/[0.04] motion-reduce:animate-none" />
  <div className="h-28 animate-pulse rounded-[22px] bg-white/[0.04] motion-reduce:animate-none" />
  <div className="h-28 animate-pulse rounded-[22px] bg-white/[0.04] motion-reduce:animate-none" />
</div>;

type CommunityFeedMobileProps = {
  scope?: MobileScope;
  preview?: boolean;
  openSources?: () => void;
  openTarget?: (target: string) => void;
};

export const CommunityFeedMobile = ({ scope, preview = false, openSources, openTarget }: CommunityFeedMobileProps) => {
  const context = useContext(LanguageContext);
  const language = context?.language ?? 'ru';
  const [
    , feedTitle, , description, loadingLabel, replies, repliesHelp, , trendsTitle, trendsHelp,
    periodLabel, , todayHelp, updated, topicLabel, sourceLabel, , messages, , empty, emptyHelp,
    , more, loadError, timeMissing, , month, quarter, year,
  ] = communityFeedCopy[language];
  const [
    sources, noTrends, messageCount, sample, dailyTitle, topicsPending, topicsPendingHelp,
    addSource, newMessages, openMessage,
  ] = communityFeedMobileCopy[language];
  const trendLabels: Record<string, string> = { month, quarter, year };
  const timeLabel = useCallback((value?: string) => communityFeedTimeLabel(value, language, timeMissing), [language, timeMissing]);
  const numbers = new Intl.NumberFormat(language);
  const percentages = new Intl.NumberFormat(language, { style: 'percent', maximumFractionDigits: 2 });
  const [payload, setPayload] = useState<CommunityFeedPayload | null>(preview ? previewPayload : null);
  const [pending, setPending] = useState<CommunityFeedItem[]>([]);
  const [loading, setLoading] = useState(!preview);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [trendPeriod, setTrendPeriod] = useState('month');

  const scopeParams = mobileScopeQuery(scope).toString();
  const feedItems = payload?.items;
  const fetchFeed = useCallback(async (cursor = '') => {
    if (preview) return previewPayload;
    const params = new URLSearchParams(scopeParams);
    params.set('limit', '20');
    if (cursor) params.set('cursor', cursor);
    return fetch(`/api/operator/mobile/feed?${params.toString()}`, { headers: mobileAuthHeaders() }).then(readMobileJson<CommunityFeedPayload>);
  }, [preview, scopeParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setPending([]);
    setError('');
    void fetchFeed().then((result) => { if (active) setPayload(result); }).catch((reason) => {
      if (active) setError(language === 'ru' && reason instanceof Error ? reason.message : loadError);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [fetchFeed, language, loadError]);

  useEffect(() => {
    if (preview || !feedItems) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      void fetchFeed().then((result) => {
        const known = new Set(feedItems.map((item) => item.id));
        const next = (result.items || []).filter((item) => !known.has(item.id));
        setPending(next);
        setPayload((current) => current ? { ...current, topics: result.topics, topic_trends: result.topic_trends, as_of: result.as_of, freshness: result.freshness } : result);
      }).catch(() => undefined);
    }, 30000);
    return () => window.clearInterval(timer);
  }, [fetchFeed, feedItems, preview]);

  const topics = payload?.topics || [];
  const topicTrends = payload?.topic_trends || [];
  const activeTrend = topicTrends.find((item) => item.key === trendPeriod) || topicTrends[0];
  const items = payload?.items || [];
  const inboundItems = payload?.inbound_items || [];
  const canManageSources = Boolean(openSources && (payload?.available_actions || []).includes('community_sources.manage'));
  const updatedLabel = useMemo(() => timeLabel(payload?.as_of), [timeLabel, payload?.as_of]);

  const revealNew = () => {
    if (!pending.length) return;
    setPayload((current) => current ? { ...current, items: [...pending, ...(current.items || [])] } : current);
    setPending([]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const loadMore = async () => {
    if (!payload?.cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const result = await fetchFeed(payload.cursor);
      setPayload((current) => current ? { ...current, items: [...(current.items || []), ...(result.items || [])], cursor: result.cursor } : result);
      setError('');
    } catch (reason) {
      setError(language === 'ru' && reason instanceof Error ? reason.message : loadError);
    } finally { setLoadingMore(false); }
  };

  if (loading && !payload) return <FeedSkeleton label={loadingLabel} />;

  return <section className="px-4">
    <div className="mb-5 flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <h1 className="text-balance text-2xl font-semibold tracking-[-0.04em]">{feedTitle}</h1>
        <p className="mt-1 text-pretty text-sm leading-6 text-zinc-500">{description}</p>
      </div>
      {canManageSources ? <button type="button" onClick={openSources} aria-label={sources} className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-white/[0.05] text-zinc-400 shadow-[0_0_0_1px_rgba(255,255,255,0.07)] transition-[background-color,transform] active:scale-[0.96]"><Plus className="h-5 w-5" /></button> : null}
    </div>

    {error ? <div role="alert" className="mb-4 flex gap-3 rounded-[18px] bg-rose-400/10 p-4 text-xs leading-5 text-rose-100 shadow-[0_0_0_1px_rgba(251,113,133,0.2)]"><CircleAlert className="h-4 w-4 shrink-0" />{error}</div> : null}

    {inboundItems.length ? <section aria-labelledby="feed-inbound-mobile-title" className="mb-4 rounded-[26px] bg-primary/[0.09] p-5 shadow-[0_0_0_1px_rgba(255,92,51,0.18)]"><div className="flex items-start gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-[15px] bg-primary/15 text-primary"><MessageSquareText className="h-5 w-5" /></span><div><h2 id="feed-inbound-mobile-title" className="text-balance text-lg font-semibold">{replies}</h2><p className="mt-1 text-pretty text-xs leading-5 text-zinc-500">{repliesHelp}</p></div></div><div className="mt-4 divide-y divide-white/[0.07]">{inboundItems.map((item) => <button key={item.id} type="button" onClick={() => openTarget?.(item.flow_type === 'influencer' ? 'influencers' : 'partnerships')} className="min-h-[84px] w-full py-4 text-start transition-transform active:scale-[0.96]"><span className="flex items-center gap-2 text-[10px] text-zinc-600"><strong className="text-zinc-300">{item.sender_name}</strong><span>·</span><span>{item.channel}</span><span>·</span><time className="tabular-nums" dateTime={item.received_at}>{timeLabel(item.received_at)}</time></span><span className="mt-2 line-clamp-3 block text-pretty text-sm leading-6 text-zinc-400">{item.text}</span></button>)}</div></section> : null}

    {topicTrends.length ? <section aria-labelledby="feed-trends-title" className="rounded-[26px] bg-gradient-to-b from-zinc-900 to-zinc-900/70 p-5 shadow-[0_22px_70px_rgba(0,0,0,0.28),0_0_0_1px_rgba(255,255,255,0.08)]">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[15px] bg-primary/15 text-primary"><BarChart3 className="h-5 w-5" /></span>
        <div className="min-w-0"><h2 id="feed-trends-title" className="mt-1 text-balance text-lg font-semibold">{trendsTitle}</h2><p className="mt-1 text-pretty text-[11px] leading-5 text-zinc-600">{trendsHelp}</p></div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-1 rounded-[15px] bg-black/20 p-1" role="tablist" aria-label={periodLabel}>
        {topicTrends.map((period) => <button key={period.key} type="button" role="tab" aria-selected={activeTrend?.key === period.key} onClick={() => setTrendPeriod(period.key)} className={`min-h-10 rounded-[11px] px-2 text-[11px] font-semibold transition-[background-color,color,transform] active:scale-[0.96] ${activeTrend?.key === period.key ? 'bg-white/[0.09] text-zinc-100 shadow-[0_6px_18px_rgba(0,0,0,0.18)]' : 'text-zinc-600'}`}>{trendLabels[period.key] || period.label}</button>)}
      </div>
      <AnimatePresence initial={false} mode="wait">
        {activeTrend ? <motion.div key={activeTrend.key} role="tabpanel" initial={{ opacity: 0, y: 5, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -4 }} transition={spring} className="mt-4 space-y-4">
          {activeTrend.topics.length ? activeTrend.topics.slice(0, 5).map((topic, index) => <div key={topic.key}>
            <div className="flex items-baseline justify-between gap-3 text-xs"><span className="flex min-w-0 items-baseline gap-2 text-pretty text-zinc-400"><span className="shrink-0 font-mono text-[10px] tabular-nums text-zinc-700">0{index + 1}</span><span>{topic.title}</span></span><b className="shrink-0 tabular-nums text-zinc-200">{percentages.format(topic.percent / 100)}</b></div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.05]" role="progressbar" aria-label={topic.title} aria-valuenow={topic.percent} aria-valuemin={0} aria-valuemax={100}><span className="block h-full rounded-full bg-primary/75 transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${Math.min(100, topic.percent)}%` }} /></div>
          </div>) : <p className="text-pretty text-xs leading-5 text-zinc-600">{noTrends}</p>}
          {activeTrend.message_count ? <p className="text-[10px] tabular-nums text-zinc-700">{messageCount.replace('{n}', numbers.format(activeTrend.message_count))}{activeTrend.sample_size && activeTrend.sample_size < activeTrend.message_count ? ` · ${sample.replace('{n}', numbers.format(activeTrend.sample_size))}` : ''}</p> : null}
        </motion.div> : null}
      </AnimatePresence>
    </section> : null}

    <section aria-labelledby="feed-topics-title" className="mt-4 rounded-[26px] bg-gradient-to-b from-zinc-900 to-zinc-900/70 p-5 shadow-[0_22px_70px_rgba(0,0,0,0.28),0_0_0_1px_rgba(255,255,255,0.08)]">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[15px] bg-primary/15 text-primary"><Radio className="h-5 w-5" /></span>
        <div><h2 id="feed-topics-title" className="mt-1 text-balance text-lg font-semibold">{dailyTitle}</h2><p className="mt-1 text-xs text-zinc-500">{todayHelp}</p></div>
      </div>
      {topics.length ? <div className="mt-5 divide-y divide-white/[0.06]">
        {topics.slice(0, 3).map((topic, index) => <button key={topic.id} type="button" disabled={!topic.source_url} onClick={() => openExternal(topic.source_url)} className="flex min-h-[84px] w-full items-start gap-3 py-4 text-start transition-[opacity,transform] active:scale-[0.96] disabled:active:scale-100">
          <span className="mt-1 font-mono text-xs tabular-nums text-primary/70">0{index + 1}</span>
          <span className="min-w-0 flex-1"><b className="block text-balance text-sm leading-5">{topic.title || topicLabel}</b><span className="mt-1 block text-pretty text-xs leading-5 text-zinc-500">{topic.description}</span><small className="mt-2 flex flex-wrap items-center gap-x-2 text-[10px] text-zinc-600"><span>{topic.source_name || sourceLabel}</span>{topic.message_count ? <span className="tabular-nums">{messageCount.replace('{n}', numbers.format(topic.message_count))}</span> : null}<span>{timeLabel(topic.last_discussed_at)}</span></small></span>
          {topic.source_url ? <ArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-zinc-600" /> : null}
        </button>)}
      </div> : <div className="mt-5 rounded-[18px] bg-black/15 px-4 py-5 text-sm leading-6 text-zinc-500"><b className="block text-zinc-300">{topicsPending}</b><span className="mt-1 block text-pretty">{topicsPendingHelp}</span>{canManageSources ? <button type="button" onClick={openSources} className="mt-3 min-h-11 rounded-[14px] bg-white/[0.05] px-4 text-xs font-semibold text-zinc-300 transition-[background-color,transform] active:scale-[0.96]">{addSource}</button> : null}</div>}

    </section>

    <div className="mb-2 mt-7 flex min-h-11 items-center justify-between gap-3 px-1">
      <div><h2 className="text-balance text-lg font-semibold">{messages}</h2><p className="mt-1 text-xs text-zinc-600">{updated.replace('{time}', updatedLabel)}</p></div>
      <span className="flex min-h-9 items-center gap-2 rounded-full bg-sky-400/10 px-3 text-[10px] font-semibold text-sky-300"><Send className="h-3.5 w-3.5" />Telegram</span>
    </div>

    <AnimatePresence initial={false}>
      {pending.length ? <motion.button type="button" initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -5 }} transition={spring} onClick={revealNew} className="sticky top-3 z-10 mb-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-[15px] bg-primary px-4 text-xs font-semibold text-white shadow-[0_12px_32px_rgba(255,92,51,0.28)] transition-transform active:scale-[0.96]"><RefreshCw className="h-4 w-4" /><span className="tabular-nums">{newMessages.replace('{n}', numbers.format(pending.length))}</span></motion.button> : null}
    </AnimatePresence>

    {items.length ? <div className="divide-y divide-white/[0.06]">
      {items.map((item) => <article key={item.id} className="py-5">
        <button type="button" onClick={() => openExternal(item.url)} className="w-full text-start transition-[opacity,transform] active:scale-[0.96]">
          <span className="flex items-center gap-2 text-[11px] text-zinc-600"><span className="font-semibold text-zinc-400">{item.source_name || sourceLabel}</span><span>·</span><time dateTime={item.published_at}>{timeLabel(item.published_at)}</time></span>
          {item.title ? <h3 className="mt-2 text-balance text-[15px] font-semibold leading-5">{item.title}</h3> : null}
          <p className="mt-2 line-clamp-6 whitespace-pre-line text-pretty text-sm leading-6 text-zinc-400">{item.text}</p>
          <span className="mt-3 inline-flex min-h-10 items-center gap-2 text-xs font-semibold text-primary">{openMessage} <ArrowUpRight className="h-4 w-4" /></span>
        </button>
      </article>)}
    </div> : <div className="mt-3 rounded-[24px] bg-white/[0.025] px-6 py-10 text-center shadow-[0_0_0_1px_rgba(255,255,255,0.06)]"><MessageSquareText className="mx-auto h-7 w-7 text-zinc-700" /><h3 className="mt-3 font-semibold">{empty}</h3><p className="mx-auto mt-2 max-w-xs text-pretty text-sm leading-6 text-zinc-600">{emptyHelp}</p>{canManageSources ? <button type="button" onClick={openSources} className="mt-4 min-h-11 rounded-[14px] bg-primary px-4 text-xs font-semibold text-white transition-transform active:scale-[0.96]">{addSource}</button> : null}</div>}

    {payload?.cursor ? <button type="button" onClick={() => void loadMore()} disabled={loadingMore} className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white/[0.05] text-sm font-semibold text-zinc-300 shadow-[0_0_0_1px_rgba(255,255,255,0.07)] transition-[background-color,transform] active:scale-[0.96] disabled:opacity-50">{loadingMore ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : null}{loadingMore ? (context?.t.common.loading ?? loadingLabel) : more}</button> : null}
  </section>;
};

export default CommunityFeedMobile;
