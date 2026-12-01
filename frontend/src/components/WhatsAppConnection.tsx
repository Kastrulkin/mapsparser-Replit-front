import { useLanguage } from '@/i18n/LanguageContext.logic';
import { whatsAppConnectionCopy } from './whatsAppConnectionCopy';
import { useToast } from '@/hooks/use-toast';
import { browserBearerToken } from '@/lib/browserSessionFetch';
import type { BusinessRecord } from '@/types/business';
import { CheckCircle2, Clock3, Loader2, MessageCircle } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Alert, AlertDescription } from './ui/alert';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';

interface WhatsAppConnectionProps {
  currentBusinessId?: string | null;
  business?: Partial<Pick<BusinessRecord, 'whatsapp_phone' | 'whatsapp_verified'>> | null;
}

const WhatsAppConnection: React.FC<WhatsAppConnectionProps> = ({ currentBusinessId, business }) => {
  const { language, t } = useLanguage();
  const copy = whatsAppConnectionCopy[language];
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [isVerified, setIsVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (business) {
      setWhatsappPhone(business.whatsapp_phone || '');
      setIsVerified(business.whatsapp_verified === 1);
    }
  }, [business]);

  const handleSave = async () => {
    if (!currentBusinessId) {
      setError(t.dashboard.settings.whatsapp.selectBusiness);
      return;
    }

    if (!whatsappPhone) {
      setError(copy.enterPhone);
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const token = browserBearerToken();
      const response = await fetch('/api/business/whatsapp/verify', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          business_id: currentBusinessId,
          whatsapp_phone: whatsappPhone
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(copy.saved);
        setIsVerified(data.verified || false);
        toast({
          title: t.common.success,
          description: copy.saved,
        });
      } else {
        setError(data.error || copy.failed);
        toast({
          title: t.common.error,
          description: data.error || copy.failed,
          variant: 'destructive',
        });
      }
    } catch {
      const errorMsg = copy.failed;
      setError(errorMsg);
      toast({
        title: t.common.error,
        description: errorMsg,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="relative overflow-hidden rounded-3xl border-slate-200/80 bg-white shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-slate-950">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                <MessageCircle className="h-4 w-4" />
              </span>
              {copy.title}
            </CardTitle>
            <CardDescription className="mt-2 leading-6">
              {copy.description}
            </CardDescription>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
            <Clock3 className="h-3.5 w-3.5" />
            {copy.soon}
          </span>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 text-sm leading-6 text-amber-900">
          {copy.availability}
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert>
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <label htmlFor="whatsapp-phone" className="text-sm font-medium">
            {copy.phone}
          </label>
          <Input
            id="whatsapp-phone"
            type="tel"
            placeholder="+1234567890"
            value={whatsappPhone}
            onChange={(e) => setWhatsappPhone(e.target.value)}
            disabled
          />
          <p className="text-xs text-slate-500">
            {copy.phoneHint}
          </p>
        </div>

        {isVerified && (
          <div className="flex items-center gap-2 text-green-600">
            <CheckCircle2 className="h-4 w-4" />
            <span className="text-sm">{copy.verified}</span>
          </div>
        )}

        <Button
          onClick={handleSave}
          disabled
          className="w-full"
        >
          {saving ? (
            <>
              <Loader2 className="me-2 h-4 w-4 animate-spin" />
              {copy.saving}
            </>
          ) : (
            copy.save
          )}
        </Button>

        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
          <h4 className="mb-2 text-sm font-semibold text-slate-900">{copy.benefits}</h4>
          <ul className="space-y-1 text-sm leading-6 text-slate-600">
            <li>{copy.leads}</li>
            <li>{copy.context}</li>
            <li>{copy.reminders}</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default WhatsAppConnection;
