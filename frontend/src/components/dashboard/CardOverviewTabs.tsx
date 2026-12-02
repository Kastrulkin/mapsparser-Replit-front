import NewsGenerator from '@/components/NewsGenerator';
import ReviewReplyAssistant from '@/components/ReviewReplyAssistant';
import SEOKeywordsTab from '@/components/SEOKeywordsTab';
import { DashboardSection } from '@/components/dashboard/DashboardPrimitives';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { getDemoWorkspaceCopy } from '@/i18n/demoWorkspaceCopy';
import type { NewsPost } from '@/types/news';
import { Star, Trash2, Trophy } from 'lucide-react';

export type ManualCompetitor = {
  id: string;
  name?: string;
  url: string;
  audit_status?: string;
  report_path?: string;
};

export type Competitor = {
  name?: string;
  category?: string;
  rating?: string | number;
  reviews?: string | number;
  url?: string;
};

type CompetitorsTabProps = {
  manualCompetitorUrl: string;
  onManualCompetitorUrlChange: (value: string) => void;
  manualCompetitorName: string;
  onManualCompetitorNameChange: (value: string) => void;
  addingManualCompetitor: boolean;
  onAddManualCompetitor: () => void;
  manualCompetitors: ManualCompetitor[];
  competitors: Competitor[];
  requestingAuditId: string | null;
  deletingManualCompetitorId: string | null;
  onRequestAudit: (competitorId: string) => void;
  onDeleteManualCompetitor: (competitorId: string) => void;
};

export const CompetitorsTab = ({
  manualCompetitorUrl,
  onManualCompetitorUrlChange,
  manualCompetitorName,
  onManualCompetitorNameChange,
  addingManualCompetitor,
  onAddManualCompetitor,
  manualCompetitors,
  competitors,
  requestingAuditId,
  deletingManualCompetitorId,
  onRequestAudit,
  onDeleteManualCompetitor,
}: CompetitorsTabProps) => {
  const { language } = useLanguage();
  const copy = getDemoWorkspaceCopy(language).competitors;
  const numberFormat = new Intl.NumberFormat(language);
  const formatMetric = (value: string | number) => {
    const number = Number(value);
    return Number.isFinite(number) ? numberFormat.format(number) : value;
  };

  return <DashboardSection
    title={copy.title}
    description={copy.description}
  >
    <div className="mb-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
      <p className="mb-3 text-sm text-blue-900">{copy.addHint}</p>
      <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
        <input
          type="text"
          value={manualCompetitorUrl}
          onChange={(event) => onManualCompetitorUrlChange(event.target.value)}
          placeholder={copy.urlPlaceholder}
          className="w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={manualCompetitorName}
          onChange={(event) => onManualCompetitorNameChange(event.target.value)}
          placeholder={copy.namePlaceholder}
          className="w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm"
        />
        <Button onClick={onAddManualCompetitor} disabled={addingManualCompetitor}>
          {addingManualCompetitor ? copy.adding : copy.add}
        </Button>
      </div>
    </div>

    {manualCompetitors.length > 0 ? (
      <div className="mb-8">
        <h3 className="mb-3 text-lg font-semibold text-gray-900">{copy.manualTitle}</h3>
        <div className="grid gap-4 md:grid-cols-2">
          {manualCompetitors.map((competitor) => (
            <div key={competitor.id} className="rounded-xl border border-gray-200 bg-white p-4">
              <div className="mb-1 font-semibold text-gray-900">{competitor.name || copy.competitor}</div>
              <a href={competitor.url} target="_blank" rel="noreferrer" className="break-all text-sm text-blue-600 hover:underline">
                {competitor.url}
              </a>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="rounded bg-gray-100 px-2 py-1 text-xs text-gray-700">
                  {copy.audit}: {competitor.audit_status === 'requested' ? copy.requested : competitor.audit_status === 'ready' ? copy.ready : copy.notRequested}
                </span>
                {competitor.report_path ? (
                  <a href={competitor.report_path} target="_blank" rel="noreferrer" className="rounded bg-emerald-100 px-2 py-1 text-xs text-emerald-700 hover:bg-emerald-200">
                    {copy.openReport}
                  </a>
                ) : null}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button onClick={() => onRequestAudit(competitor.id)} disabled={requestingAuditId === competitor.id} variant="outline" className="border-amber-300 text-amber-700 hover:bg-amber-50">
                  {requestingAuditId === competitor.id ? copy.sending : copy.audit}
                </Button>
                <Button onClick={() => onDeleteManualCompetitor(competitor.id)} disabled={deletingManualCompetitorId === competitor.id} variant="outline" className="inline-flex items-center gap-2 border-red-300 text-red-700 hover:bg-red-50">
                  <Trash2 className="h-4 w-4" />
                  {deletingManualCompetitorId === competitor.id ? copy.deleting : copy.delete}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    ) : null}

    {competitors.length > 0 ? (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {competitors.map((competitor, index) => (
          <div key={`${competitor.name || 'competitor'}-${index}`} className="rounded-xl border border-gray-100 bg-white/50 p-4 transition-all hover:shadow-md">
            <div className="mb-1 text-lg font-semibold text-gray-900">{competitor.name || copy.unnamed}</div>
            <div className="mb-3 text-sm text-gray-500">{competitor.category}</div>
            <div className="flex items-center gap-4 text-sm">
              {competitor.rating ? (
                <div className="flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-amber-600">
                  <Star className="h-3 w-3 fill-amber-600" />
                  <span className="font-medium">{formatMetric(competitor.rating)}</span>
                </div>
              ) : null}
              {competitor.reviews ? <div className="text-gray-500">{formatMetric(competitor.reviews)}</div> : null}
            </div>
            {competitor.url ? (
              <a href={competitor.url} target="_blank" rel="noreferrer" className="mt-4 block w-full rounded-lg bg-blue-50 py-2 text-center text-sm font-medium text-blue-600 transition-colors hover:bg-blue-100">
                {copy.viewOnMap}
              </a>
            ) : null}
          </div>
        ))}
      </div>
    ) : (
      <div className="py-12 text-center text-gray-500">
        <Trophy className="mx-auto mb-3 h-12 w-12 text-gray-300" />
        <p>{copy.empty}</p>
      </div>
    )}
  </DashboardSection>;
};

export const AutomationLockedNotice = ({ message }: { message: string }) => (
  <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
    {message}
  </div>
);

type ReviewsTabProps = {
  automationAllowed: boolean;
  automationLockedMessage: string;
  businessName?: string;
  selectedSource: string;
  aggregateScope: 'business' | 'network';
  onOpenLocation?: (businessId: string) => void;
  initialFilter?: 'all' | 'negative' | 'needs_reply';
};

export const ReviewsTab = ({
  automationAllowed,
  automationLockedMessage,
  businessName,
  selectedSource,
  aggregateScope,
  onOpenLocation,
  initialFilter,
}: ReviewsTabProps) => (
  automationAllowed ? (
    <ReviewReplyAssistant
      businessName={businessName}
      selectedSource={selectedSource}
      aggregateScope={aggregateScope}
      onOpenLocation={onOpenLocation}
      initialFilter={initialFilter}
    />
  ) : <AutomationLockedNotice message={automationLockedMessage} />
);

type NewsTabProps = {
  automationAllowed: boolean;
  automationLockedMessage: string;
  services: Array<{ id: string; name: string }>;
  businessId?: string;
  externalPosts: NewsPost[];
  selectedSource: string;
};

export const NewsTab = ({
  automationAllowed,
  automationLockedMessage,
  services,
  businessId,
  externalPosts,
  selectedSource,
}: NewsTabProps) => (
  automationAllowed ? (
    <NewsGenerator
      services={services}
      businessId={businessId}
      externalPosts={externalPosts.filter((post) => selectedSource === 'all' || (post.source && post.source.toLowerCase().includes(selectedSource)))}
    />
  ) : <AutomationLockedNotice message={automationLockedMessage} />
);

export const KeywordsTab = ({ businessId }: { businessId?: string | null }) => (
  <SEOKeywordsTab businessId={businessId} />
);
