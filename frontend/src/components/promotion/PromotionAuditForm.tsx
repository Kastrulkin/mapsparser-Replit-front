import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export function PromotionAuditForm({ english }: { english: boolean }) {
  const [status, setStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle');
  const [error, setError] = useState('');
  const text = (ru: string, en: string) => english ? en : ru;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === 'pending') return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setStatus('pending');
    setError('');
    const failure = text('Не удалось запросить аудит. Попробуйте ещё раз.', 'Could not request the audit. Please try again.');
    try {
      const response = await fetch('/api/public/request-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: fields.get('email'), url: fields.get('url') }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = result && typeof result === 'object' && 'error' in result && typeof result.error === 'string'
          ? result.error : failure;
        throw new Error(message);
      }
      if (result && typeof result === 'object' && 'public_url' in result && typeof result.public_url === 'string' && result.public_url.trim()) {
        const report = new URL(result.public_url, window.location.origin);
        if (report.origin === window.location.origin) {
          window.location.assign(report.href);
          return;
        }
        throw new Error(failure);
      }
      form.reset();
      setStatus('success');
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : failure);
      setStatus('error');
    }
  };

  return <section id="audit" className="promotion-section scroll-mt-28" aria-labelledby="promotion-audit-title">
    <div className="promotion-section-heading">
      <h2 id="promotion-audit-title">{text('Начните с аудита карт', 'Start with a listings audit')}</h2>
      <p>{text('Проверим, как клиенты видят ваш бизнес и что стоит исправить в первую очередь.', 'See how customers find your business and what to improve first.')}</p>
    </div>
    <form className="grid max-w-xl gap-4" onSubmit={submit}>
      <label className="grid gap-2 text-sm font-medium">Email<Input type="email" name="email" autoComplete="email" required /></label>
      <label className="grid gap-2 text-sm font-medium">{text('Ссылка на карточку на картах', 'Link to your map listing')}<Input type="url" name="url" required /></label>
      <Button variant="brand" className="w-fit" type="submit" disabled={status === 'pending'}>
        {status === 'pending' ? text('Отправляем…', 'Sending…') : text('Получить аудит', 'Get the audit')}
      </Button>
      {status === 'success' && <p role="status">{text('Заявка принята. Формируем отчёт.', 'Request received. We are preparing your report.')}</p>}
      {status === 'error' && <p role="alert">{error}</p>}
    </form>
  </section>;
}
