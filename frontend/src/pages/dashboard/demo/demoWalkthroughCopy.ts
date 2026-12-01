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
 return {
  task, taskBody, review, discuss, prepared, reason,
  continueWork, decisions, completed, next, result, open, waiting, planned, partnerTask, past,
  snapshot: snapshotText.replace('{date}', snapshotDate),
  summary: ru ? 'Подтверждено этапов за 30 дней' : 'Confirmed stages in 30 days',
  active: ru ? 'Направлений в работе' : 'Areas in progress',
  attention: ru ? 'Направлений требуют внимания' : 'Areas needing attention',
  areas: ru ? 'Результаты по направлениям' : 'Results by area',
  recent: ru ? 'Последние подтверждённые этапы' : 'Latest confirmed stages',
  mapsFacts: ru ? 'Рейтинг 4,6 · 90 отзывов · 3 источника' : 'Rating 4.6 · 90 reviews · 3 sources',
  mapsEvidence: ru ? '90 отзывов — общий счётчик в учебном снимке карточек. В демонстрации показаны отдельные примеры отзывов. Это не 90 новых отзывов за 30 дней.' : '90 reviews is the total count in the sample card snapshot. The demo shows selected review samples, not 90 new reviews in 30 days.',
  noAudit: ru ? 'Свежий аудит ещё не получен.' : 'A fresh audit is not available yet.',
  contentFacts: ru ? '1 черновик · 0 публикаций' : '1 draft · 0 publications',
  partnerFacts: ru ? '1 предложение · отправка не выполнена' : '1 offer · not sent',
  automationFacts: ru ? '3 учебные задачи · требуется проверка' : '3 sample tasks · needs review',
  upsellFacts: ru ? '1 пример допродажи · эффект не измерен' : '1 upsell sample · effect not measured',
  source: ru ? 'Источник: учебный пример LocalOS' : 'Source: LocalOS sample',
  mapConnected: ru ? 'Подключены источники карточек бизнеса' : 'Business card sources connected',
  financeHint: ru ? 'Учебный пример финансовой сводки. Реальные операции и импорт здесь недоступны.' : 'Sample financial summary. Real transactions and imports are unavailable here.',
  revenue: ru ? 'Выручка за учебный день' : 'Sample-day revenue',
  sales: ru ? 'Продаж за учебный день' : 'Sample-day sales',
  ticket: ru ? 'Средний чек' : 'Average ticket',
  financeWhy: ru ? '10 продаж × 1 800 ₽ = 18 000 ₽. Расходы не указаны, поэтому прибыль не рассчитана.' : '10 sales × 1,800 ₽ = 18,000 ₽. Expenses are not provided, so profit is not calculated.',
  financeEntry: ru ? 'Как передать данные' : 'How to provide data',
  financeExample: ru ? 'Пример: «За 12 октября: выручка 18 000 ₽, 10 продаж». В своём бизнесе отправьте сводку через чат или откройте импорт. В демо данные не сохраняются.' : 'Example: “October 12: revenue 18,000 ₽, 10 sales.” For your business, use chat or import. The demo saves no financial data.',
  creatorsHint: ru ? 'Учебный список локальных авторов. Откройте предложение и проверьте его; отправка недоступна.' : 'Sample local creators. Open and review the offer; sending is unavailable.',
  creatorName: ru ? 'Анна · уход за питомцами' : 'Anna · pet care',
  creatorAudience: ru ? 'Санкт-Петербург · Telegram · учебный автор' : 'Saint Petersburg · Telegram · sample creator',
  creatorOffer: ru ? 'Предлагаем познакомить читателей с уходом за шерстью. Условия и текст согласуем до публикации. Это учебный черновик.' : 'We propose introducing readers to coat care. Terms and copy require review before publication. This is a sample draft.',
  offer: ru ? 'Посмотреть предложение' : 'View offer',
  journalHint: ru ? 'Журнал хранит события и решения. Постоянные сведения находятся в «Знаниях о бизнесе».' : 'The journal stores events and decisions. Permanent facts belong in Business knowledge.',
  observation: ru ? 'Один стол для груминга недоступен до пятницы' : 'One grooming table is unavailable until Friday',
  observationBody: ru ? 'Временное ограничение. Общая вместимость не изменилась. Перед записью проверьте грумера и время.' : 'Temporary restriction. Total capacity is unchanged. Check groomer availability and time before booking.',
  decision: ru ? 'Проверять специалиста и время перед записью' : 'Check the specialist and time before booking',
  decisionBody: ru ? 'Решение команды связано с постоянным правилом записи. Свободный стол не означает свободного специалиста.' : 'The team decision links to the permanent booking rule. A free table does not mean a free specialist.',
  event: ru ? 'Подготовлен черновик совета по уходу' : 'Care-advice draft prepared',
  chatHint: ru ? 'Посмотрите, как поручение связано с материалом. Новые сообщения доступны после подключения своего бизнеса.' : 'See how an assignment links to a material. New messages require your own business account.',
  chatUser: ru ? 'Подготовь совет по уходу за шерстью после SPA-процедур.' : 'Prepare coat-care advice after a grooming visit.',
  chatReply: ru ? 'Черновик готов. Проверьте текст и рекомендации; публикация требует отдельного подтверждения.' : 'The draft is ready. Review the advice and wording; publishing requires a separate confirmation.',
  author: ru ? 'Владелец · учебный пример' : 'Owner · sample',
  assistant: 'LocalOS',
  reviewTitle: ru ? 'Проверка учебных черновиков' : 'Review sample drafts',
  approve: ru ? 'Подтвердить проверку в демо' : 'Confirm review in demo',
  approveNote: ru ? 'Это учебное решение. Материалы не публикуются.' : 'This is a sample decision. Materials are not published.',
  reviewed: ru ? 'Проверено владельцем · только в этой вкладке' : 'Reviewed by owner · in this tab only',
  preparedEvent: ru ? 'Подготовлены черновики · подтверждение не получено' : 'Drafts prepared · not approved',
  reviewTexts: ru ? ['Спасибо за отзыв! Рады, что питомцу было комфортно во время груминга.', 'Спасибо за замечание о времени ожидания. Проверим организацию записи.', 'Благодарим за доверие. Перед следующим визитом обсудим особенности ухода.', 'Спасибо за обратную связь. Свяжитесь с салоном, чтобы обсудить ваш вопрос.'] : ['Thank you! We are glad your pet felt comfortable during grooming.', 'Thank you for feedback about waiting. We will review booking.', 'Thank you for your trust. We can discuss care needs before the next visit.', 'Thank you for the feedback. Please contact the salon to discuss your question.'],
  roomTitle: ru ? 'Учебная цифровая комната' : 'Sample digital room',
  roomHint: ru ? 'Демо · только просмотр. Здесь нельзя отправить сообщение, изменить предложение или загрузить файл.' : 'Demo · read only. Messages, edits and uploads are unavailable here.',
  roomOffer: ru ? 'Совместный клиентский день: груминг и уход за питомцами. Стороны проверяют предложение до подтверждения. Реальных обязательств в демо нет.' : 'Joint customer day: grooming and pet care. Both parties review the offer before approval. The demo creates no real commitments.',
  roomDiscussion: ru ? 'Пример обсуждения' : 'Sample discussion',
  roomComment: ru ? '«Ромашка»: давайте уточним дату и условия до запуска.' : 'Chamomile: let us clarify the date and terms before launch.',
  back: ru ? 'Вернуться к партнёрствам' : 'Return to partnerships',
  saveTitle: ru ? 'Черновик в демо-календаре' : 'Draft in the demo calendar',
  saveHint: ru ? 'Черновик сохранён локально и ожидает проверки. Он не опубликован.' : 'The draft is saved locally and awaits review. It is not published.',
  groomingTables: ru ? 'Столы для груминга' : 'Grooming tables',
  noData: ru ? 'Запустите учебный пример, чтобы увидеть историю.' : 'Run a sample to see its history.',
  growthHint: ru ? 'Выберите направление для учебного примера. Фокус не переставляет меню и не заменяет срочные задачи.' : 'Choose an area for this sample. Focus does not reorder the menu or replace urgent tasks.',
  focus: ru ? 'Выбрать фокус в демо' : 'Choose demo focus',
  chosen: ru ? 'Фокус выбран только в этом примере.' : 'Focus selected in this sample only.',
 };
}
