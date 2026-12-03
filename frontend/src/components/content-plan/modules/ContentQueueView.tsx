import { contentQueueEmptyCopy } from '@/i18n/contentQueueEmptyCopy';
import { QueueHeader } from './QueueHeader';
import { PlanDownload } from '../PlanDownload';
import { QueueSummary } from './QueueSummary';
import { SocialFilterHeader } from './SocialFilterHeader';
import { SocialNextStepPanel } from './SocialNextStepPanel';
import { SocialStatusPanels } from './SocialStatusPanels';
import { SocialRecommendationPanel } from './SocialRecommendationPanel';
import { SelectedQueueActions } from './SelectedQueueActions';
import { QueueItems } from './QueueItems';
import { QueueEmpty } from './QueueEmpty';

export const ContentQueueView = ({ scope }) => {
  const { activeZone, currentPlan, loading, isRu, language } = scope;
  const queueLanguage = language ?? (isRu ? 'ru' : 'en');
  const [loadingLabel, noPlanLabel] = contentQueueEmptyCopy[queueLanguage];
  return (
    <div className={activeZone === 'queue' ? 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm' : 'hidden'}>
      <QueueHeader scope={scope} />
      {currentPlan?.id ? <PlanDownload key={currentPlan.id} planId={currentPlan.id} dirty={Boolean(scope.editorItemId) || Object.keys(scope.draftEdits || {}).length > 0 || Object.keys(scope.themeEdits || {}).length > 0 || Object.keys(scope.dateEdits || {}).length > 0} /> : null}
      {currentPlan?.items && currentPlan.items.length > 0 ? (
        <div className="mt-6 space-y-4">
          <QueueSummary scope={scope} />
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4">
            <SocialFilterHeader scope={scope} />
            <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
              <SocialNextStepPanel scope={scope} />
              <SocialStatusPanels scope={scope} />
              <SocialRecommendationPanel scope={scope} />
            </div>
            <SelectedQueueActions scope={scope} />
          </div>
          <QueueItems scope={scope} />
          {scope.visibleItems.length === 0 && <QueueEmpty language={queueLanguage} searching={Boolean(scope.queueSearch.trim())} />}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 py-10 text-center text-sm text-slate-600">
          {loading ? loadingLabel : noPlanLabel}
        </div>
      )}
    </div>
  );
};
