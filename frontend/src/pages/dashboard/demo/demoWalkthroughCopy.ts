import { demoReviewCopy } from './demoReviewCopy';
import { demoProgressCopy } from './demoProgressCopy';
import { progressResultsCopies } from '../progressResultsCopy';
import { demoGrowthCopy } from './demoGrowthCopy';
import { demoRoomCopy } from './demoRoomCopy';
import { demoCreatorCopy } from './demoCreatorCopy';
import { demoJournalCopy } from './demoJournalCopy';
import { demoChatCopy } from './demoChatCopy';
import { demoFinanceCopy } from './demoFinanceCopy';
import { demoMapsCopy } from './demoMapsCopy';
import { demoTodayCopy } from './demoTodayCopy';
import { demoCareCopy } from './demoCareCopy';
import type { Language } from '@/i18n/LanguageContext.logic';

export const DEMO_CARE_ITEM_ID = 'demo-coat-care';
export const DEMO_CARE_ROUTE = '/dashboard/content?item_id=demo-coat-care';
export const DEMO_ROOM_ROUTE = '/demo/room';

// Sample sections without a dedicated translation use English outside Russian.
export function demoWalkthroughCopy(language: Language) {
 const ru = language === 'ru';
 const [task, taskBody, review, discuss, prepared, reason] = demoCareCopy[language];
 const [continueWork, decisions, completed, next, result, open, waiting, planned, partnerTask, past, snapshotText] = demoTodayCopy[language];
 const snapshotDate = new Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date('2026-10-12T00:00:00Z'));
 const [mapsSummary, mapsEvidence, noAudit, mapConnected] = demoMapsCopy[language];
 const [chatHint, chatUser, chatReply, author] = demoChatCopy[language];
 const [journalHint, observation, observationBody, decision, decisionBody, event, journalTitle] = demoJournalCopy[language];
 const [creatorsHint, creatorName, creatorAudience, creatorOffer, offer] = demoCreatorCopy[language];
 const [roomTitle, roomHint, roomOffer, roomDiscussion, roomComment, back, roomStatus] = demoRoomCopy[language];
 const [growthHint, focus, chosen] = demoGrowthCopy[language];
 const [contentFacts, partnerFacts, automationFacts, upsellFacts, source] = demoProgressCopy[language];
 const results = progressResultsCopies[language];
 const [reviewTitle, approve, approveNote, reviewed, preparedEvent, noData, ...reviewTexts] = demoReviewCopy[language];
 return {
  reviewTitle, approve, approveNote, reviewed, preparedEvent, noData, reviewTexts,
  growthHint, focus, chosen,
  ...demoFinanceCopy(language),
  task, taskBody, review, discuss, prepared, reason,
  summary: results.resultsIn30Days, active: results.activeAreas, attention: results.needAttention,
  areas: results.growthAreas, recent: results.recentResults,
  contentFacts, partnerFacts, automationFacts, upsellFacts, source,
  roomTitle, roomHint, roomOffer, roomDiscussion, roomComment, back, roomStatus,
  creatorsHint, creatorName, creatorAudience, creatorOffer, offer,
  chatHint, chatUser, chatReply, author,
  journalHint, observation, observationBody, decision, decisionBody, event, journalTitle,
  mapsFacts: mapsSummary.replace("{rating}", (4.6).toLocaleString(language)), mapsEvidence, noAudit, mapConnected,
  continueWork, decisions, completed, next, result, open, waiting, planned, partnerTask, past,
  snapshot: snapshotText.replace('{date}', snapshotDate),
  assistant: 'LocalOS',
  saveTitle: ru ? 'Черновик в демо-календаре' : 'Draft in the demo calendar',
  saveHint: ru ? 'Черновик сохранён локально и ожидает проверки. Он не опубликован.' : 'The draft is saved locally and awaits review. It is not published.',
  groomingTables: ru ? 'Столы для груминга' : 'Grooming tables',
 };
}
