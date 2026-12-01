import { urlWithLanguage } from '@/i18n/languagePreference';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { CircleCheck, Loader2, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { publicLeadCopy } from '@/i18n/publicLeadCopy';
import { publicMenuDetails } from '@/i18n/publicMenuCopy';
import { promotionGoal } from '@/lib/promotionAnalytics';
import { promotionAttribution, type PromotionPage } from '@/content/promotionContent';


export function PromotionLeadDialog({ page, label, className }: {
  page: PromotionPage; label?: string; className?: string;
}) {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [consent, setConsent] = useState(false);
  const [validation, setValidation] = useState(false);
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const lock = useRef(false);
  const attribution = useRef<Record<string, string>>({});
  const { language } = useLanguage();
  const [trigger, title, intro, received, next, back, service, choose, nameLabel, phoneLabel,
    consentLabel, privacy, invalid, failed, contact, sending, submitLabel, free, close] = publicLeadCopy[language];
  const [maps, bloggers, partners] = publicMenuDetails[language];
  const serviceLabel = { home: choose, maps, bloggers, partners }[page.key];

  useEffect(() => {
    const current = promotionAttribution(location.search);
    try {
      const stored: unknown = JSON.parse(sessionStorage.getItem('localos-promotion-source') || '{}');
      const safe: Record<string, string> = {};
      if (stored && typeof stored === 'object') {
        for (const [key, value] of Object.entries(stored)) {
          if (key.startsWith('utm_') && typeof value === 'string') safe[key] = value.slice(0, 160);
        }
      }
      attribution.current = Object.keys(current).length ? current : safe;
      if (Object.keys(current).length) sessionStorage.setItem('localos-promotion-source', JSON.stringify(current));
    } catch { attribution.current = current; }
  }, [location.search]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (lock.current || !consent) return;
    const digits = phone.replace(/\D/g, '').length;
    if (!name.trim() || !/^[+0-9() .−-]+$/.test(phone.trim()) || digits < 7 || digits > 15) {
      setValidation(true);
      return;
    }
    setValidation(false);
    lock.current = true;
    setStatus('sending');
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch('/api/public/contact', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify({ request_kind: 'promotion', name: name.trim(), phone: phone.trim(), direction: page.key, page: page.path, attribution: attribution.current, personal_data_consent: true }),
      });
      const result: unknown = await response.json();
      if (!response.ok || !result || typeof result !== 'object' || !('success' in result) || result.success !== true) throw new Error('delivery_failed');
      setStatus('success');
      promotionGoal('promotion_request_accepted', page.key);
    } catch { setStatus('error'); promotionGoal('promotion_request_error', page.key); }
    finally { window.clearTimeout(timeout); lock.current = false; }
  };

  return <Dialog open={open} onOpenChange={(next) => {
    if (lock.current) return;
    setOpen(next);
    if (next) promotionGoal('promotion_form_open', page.key);
    if (next && status === 'success') { setStatus('idle'); setName(''); setPhone(''); setConsent(false); }
  }}>
    <DialogTrigger asChild><Button variant="brand" size="lg" className={className} data-localos-cta={`promotion-${page.key}`}>{label || trigger}</Button></DialogTrigger>
    <DialogContent closeLabel={close} lang={language} dir={language === "ar" ? "rtl" : "ltr"} className="promotion-dialog max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl bg-card p-6 sm:p-8">
      <DialogHeader>
        <span className="mb-3 inline-flex size-11 items-center justify-center rounded-xl bg-secondary text-primary"><Phone size={20} aria-hidden="true" /></span>
        <DialogTitle className="text-2xl">{status === 'success' ? received : title}</DialogTitle>
        <DialogDescription className="pt-2 leading-relaxed">{status === 'success' ? next : intro}</DialogDescription>
      </DialogHeader>
      {status === 'success' ? <div role="status" className="space-y-5"><CircleCheck className="size-10 text-success" aria-hidden="true" /><Button className="w-full" variant="outline" onClick={() => setOpen(false)}>{back}</Button></div> : <form name={`promotion-${page.key}`} onSubmit={submit} className="space-y-5">
        <p className="text-sm text-muted-foreground">{service}: <strong className="font-medium text-foreground">{serviceLabel}</strong></p>
        <label className="block text-sm font-medium">{nameLabel}<Input className="mt-2 h-12 bg-card" name="name" autoComplete="name" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} disabled={status === 'sending'} /></label>
        <label className="block text-sm font-medium">{phoneLabel}<Input className="mt-2 h-12 bg-card" name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" required minLength={7} maxLength={32} value={phone} onChange={(e) => setPhone(e.target.value)} disabled={status === 'sending'} /></label>
        <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-muted-foreground"><input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} disabled={status === 'sending'} className="mt-0.5 size-4 shrink-0 accent-primary" /><span>{consentLabel} <a className="underline underline-offset-2" href={urlWithLanguage("/policy", "", "", language)} target="_blank" rel="noreferrer">{privacy}</a></span></label>
        {validation && <p role="alert" className="text-sm text-destructive">{invalid}</p>}
        {status === 'error' && <p role="alert" className="text-sm text-destructive">{failed} <a href="/contact" className="underline">{contact}</a></p>}
        <Button variant="brand" size="lg" type="submit" disabled={status === 'sending'} className="w-full">{status === 'sending' && <Loader2 className="mr-2 size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}{status === 'sending' ? sending : submitLabel}</Button>
        <p className="text-center text-xs text-muted-foreground">{free}</p>
      </form>}
    </DialogContent>
  </Dialog>;
}
