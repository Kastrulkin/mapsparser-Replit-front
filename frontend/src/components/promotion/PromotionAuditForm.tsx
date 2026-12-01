import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { useLanguage } from '@/i18n/LanguageContext.logic';
import { publicAuditFormCopy } from '@/i18n/publicAuditFormCopy';

export function PromotionAuditForm() {
  const { language } = useLanguage();
  const [heading, intro, email, listing, submitLabel, pending, success, failure] = publicAuditFormCopy[language];
  const [status, setStatus] = useState<'idle' | 'pending' | 'success' | 'error'>('idle');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === 'pending') return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setStatus('pending');
    try {
      const response = await fetch('/api/public/request-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: fields.get('email'), url: fields.get('url') }),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) throw new Error(failure);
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
    } catch {
      setStatus('error');
    }
  };

  return <section id="audit" className="promotion-section scroll-mt-28" aria-labelledby="promotion-audit-title">
    <div className="promotion-section-heading">
      <h2 id="promotion-audit-title">{heading}</h2>
      <p>{intro}</p>
    </div>
    <form className="grid max-w-xl gap-4" onSubmit={submit}>
      <label className="grid gap-2 text-sm font-medium">{email}<Input type="email" name="email" autoComplete="email" required /></label>
      <label className="grid gap-2 text-sm font-medium">{listing}<Input type="url" name="url" required /></label>
      <Button variant="brand" className="w-fit" type="submit" disabled={status === 'pending'}>
        {status === 'pending' ? pending : submitLabel}
      </Button>
      {status === 'success' && <p role="status">{success}</p>}
      {status === 'error' && <p role="alert">{failure}</p>}
    </form>
  </section>;
}
