import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { WorkStatusPanel } from '@/components/dashboard/WorkStatusPanel';
import { branchAddressLabel, type BranchAddress } from '@/lib/registrationBranch';
import { Button } from '@/components/ui/button';
import { HttpError, newAuth } from '@/lib/auth_new';

export type RegistrationMapCheck = {
  id: string;
  business_id?: string;
  status: 'running' | 'completed' | 'failed' | 'blocked';
  updated_at: string;
  listing_url: string;
  branch?: BranchAddress;
  result?: { reviews?: number; services?: number };
};

const copy = {
  ru: {
    running: 'Проверяем карточку на Яндекс Картах', runningBody: 'Собираем данные карточки. Результат появится здесь.',
    completed: 'Собрали данные карточки на Яндекс Картах', open: 'Открыть на Яндекс Картах',
    review: 'Посмотреть разбор', maps: 'Карточка и отзывы',
    reviews: 'Отзывы на карте', services: 'Услуги в карточке',
    failed: 'Пока не удалось собрать данные карточки', failedBody: 'Можем повторить проверку по сохранённой карточке.',
    blocked: 'Яндекс пока не отдаёт данные карточки', blockedBody: 'Откройте карточку на Яндекс Картах. Если она доступна, проверьте статус на «Сегодня» позже.',
    retry: 'Повторить проверку', sending: 'Запускаем…', retryLater: 'Проверку пока нельзя повторить. Мы обновим статус.',
    unavailable: 'Не удалось запустить проверку. Попробуйте ещё раз.',
  },
  en: {
    running: 'Checking your Yandex Maps listing', runningBody: 'We’re collecting listing data. The results will appear here.',
    completed: 'We collected your Yandex Maps listing data', open: 'Open on Yandex Maps',
    review: 'View the review', maps: 'Listing and reviews',
    reviews: 'Reviews on Maps', services: 'Services on the listing',
    failed: 'We couldn’t collect your listing data yet', failedBody: 'You can retry the check using your saved listing.',
    blocked: 'Yandex hasn’t returned the listing data yet', blockedBody: 'Open the listing on Yandex Maps. If it opens, check Today again later.',
    retry: 'Retry check', sending: 'Starting…', retryLater: 'A retry is unavailable right now. We’ll refresh the status.',
    unavailable: 'Could not start the check. Try again.',
  },
};

export function TodayRegistrationMapCheck({ check, businessId, ru, workspacePilot = false, onUpdate, refresh }: {
  check: RegistrationMapCheck;
  businessId: string;
  ru: boolean;
  workspacePilot?: boolean;
  onUpdate: (check: RegistrationMapCheck | null) => void;
  refresh: () => void;
}) {
  const text = ru ? copy.ru : copy.en;
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  const endpoint = `/operator/today/registration-map-check?business_id=${encodeURIComponent(businessId)}`;

  useEffect(() => () => request.current?.abort(), []);

  async function retry() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setSubmitting(true);
    setError('');
    try {
      const result = await newAuth.makeRequest(endpoint, { method: 'POST', signal: controller.signal });
      if (!controller.signal.aborted) onUpdate(result.registration_map_check);
    } catch (caught) {
      if (controller.signal.aborted) return;
      if (caught instanceof HttpError && (caught.status === 409 || caught.status === 404 || caught.status === 401)) {
        setError(text.retryLater);
        refresh();
      } else {
        setError(text.unavailable);
      }
    } finally {
      if (!controller.signal.aborted) {
        request.current = null;
        setSubmitting(false);
      }
    }
  }

  const details = check.status === 'running' ? text.runningBody
    : check.status === 'failed' ? text.failedBody
    : check.status === 'blocked' ? text.blockedBody : [
      check.result?.reviews == null ? null : `${text.reviews} · ${check.result.reviews}`,
      check.result?.services == null ? null : `${text.services} · ${check.result.services}`,
    ].filter(Boolean).join('  /  ');
  const completed = check.status === 'completed';
  const Heading = completed || !workspacePilot ? 'h3' : 'h2';
  const content = <div className="space-y-3">
    <div role="status">
      <Heading id="today-map-check-heading" tabIndex={-1} className="text-lg font-normal tracking-tight">{text[check.status]}</Heading>
      {workspacePilot && check.branch && <p className="mt-1 text-sm text-muted-foreground">{check.branch.name} · {branchAddressLabel(check.branch)}</p>}
      {details && <p className="mt-1 text-sm leading-6 text-muted-foreground">{details}</p>}
    </div>
    {check.status === 'failed' && <Button type="button" variant="outline" className="min-h-11 font-normal" disabled={submitting} onClick={() => void retry()}>{submitting ? text.sending : text.retry}</Button>}
    {workspacePilot && completed && <div className="flex flex-wrap items-center gap-2">
      <Button asChild className="min-h-11 font-normal">
        <Link to={`/dashboard/operator?setup=1&business_id=${encodeURIComponent(businessId)}`}>{text.review}</Link>
      </Button>
      <Button asChild variant="ghost" className="min-h-11 font-normal">
        <Link to={`/dashboard/card?business_id=${encodeURIComponent(businessId)}`}>{text.maps}</Link>
      </Button>
    </div>}
    {(check.status === 'blocked' || (completed && !workspacePilot)) &&
      <Button asChild variant="outline" className="min-h-11 font-normal"><a href={check.listing_url} target="_blank" rel="noreferrer">{text.open}</a></Button>}
    {error && check.status === 'failed' && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>;
  if (!workspacePilot) return <div className="my-3 border-l-2 border-amber-600/70 pl-3">{content}</div>;
  return completed ? <div className="my-3 border-l border-border pl-3">{content}</div>
    : <WorkStatusPanel headingId="today-map-check-heading" working={check.status === 'running'}>{content}</WorkStatusPanel>;
}
