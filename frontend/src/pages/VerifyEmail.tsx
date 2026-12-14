import { useLanguage } from '@/i18n/LanguageContext.logic';
import { urlWithLanguage } from '@/i18n/languagePreference';
import { verifyEmailCopy } from '@/i18n/verifyEmailCopy';
import { consumeMaxConnection } from "@/lib/maxAuthContinuation";
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clearLeadJourneyIntent, clearLeadJourneyToken, journeyActionRoute, readLeadJourneyToken, resolveStoredLeadJourney, type JourneyAction } from '@/lib/leadJourney';
import { featureFlags } from '@/config/featureFlags';

const VerifyEmail: React.FC = () => {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState<'loading' | 'invalid' | 'failed' | 'confirmed' | 'nextFailed'>('loading');
  const { language } = useLanguage();
  const [title, loading, invalid, failed, confirmed, nextFailed, signIn] = verifyEmailCopy[language];
  const messages = { loading, invalid, failed, confirmed, nextFailed };
  const navigate = useNavigate();

  useEffect(() => {
    const verify = async () => {
      const params = new URLSearchParams(window.location.search);
      const token = params.get('token') || '';

      if (!token) {
        setStatus('error');
        setMessage('invalid');
        return;
      }

      try {
        const response = await fetch('/api/auth/verify-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });
        const data = await response.json();

        if (!response.ok || !data.success) {
          setStatus('error');
          setMessage('failed');
          return;
        }

        if (data.token) {
          localStorage.setItem('auth_token', data.token);
        }

        setStatus('success');
        setMessage('confirmed');
        if (consumeMaxConnection()) {
          navigate('/dashboard/max', { replace: true });
          return;
        }
        if (data.journey_action && featureFlags.journeyPostAuthRedirect) {
          const action: JourneyAction = data.journey_action;
          clearLeadJourneyToken();
          clearLeadJourneyIntent();
          setTimeout(() => navigate(journeyActionRoute(action), { replace: true }), 1200);
          return;
        }
        if (!data.registration_map_business_id && readLeadJourneyToken() && featureFlags.journeyPostAuthRedirect) {
          try {
            const resolved = await resolveStoredLeadJourney();
            setTimeout(() => navigate(resolved?.route || '/dashboard/today', { replace: true }), 1200);
          } catch {
            setStatus('error');
            setMessage('nextFailed');
          }
          return;
        }
        const selectedTier = localStorage.getItem('selectedTier') || '';
        const selectedTierSource = localStorage.getItem('selectedTierSource') || '';
        if (typeof data.registration_map_business_id === 'string' && data.registration_map_business_id) {
          localStorage.removeItem('selectedTier');
          localStorage.removeItem('selectedTierSource');
          navigate('/dashboard/today?business_id=' + encodeURIComponent(data.registration_map_business_id), { replace: true });
          return;
        }
        const shouldStartPricingCheckout = Boolean(selectedTier && selectedTierSource === 'pricing');
        if (shouldStartPricingCheckout) {
          localStorage.removeItem('selectedTier');
          localStorage.removeItem('selectedTierSource');
          setTimeout(() => navigate(`/dashboard/profile?payment=required&source=pricing&review=1&tier=${encodeURIComponent(selectedTier)}#subscription`, { replace: true }), 1200);
          return;
        }

        if (typeof data.initial_setup_business_id === 'string' && data.initial_setup_business_id) {
          navigate('/dashboard/operator?setup=1&business_id=' + encodeURIComponent(data.initial_setup_business_id), { replace: true });
          return;
        }
        setTimeout(() => navigate('/dashboard/profile?onboarding=1', { replace: true }), 1200);
      } catch {
        setStatus('error');
        setMessage('failed');
      }
    };

    verify();
  }, [navigate]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
        <p className={`mt-3 text-sm ${status === 'error' ? 'text-red-600' : 'text-slate-600'}`}>
          {messages[message]}
        </p>
        {status === 'loading' && (
          <div className="mx-auto mt-5 h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
        )}
        {status === 'error' && (
          <button
            type="button"
            className="btn-iridescent mt-5 min-h-10 rounded-md px-4 py-2 text-sm"
            onClick={() => navigate(urlWithLanguage('/login', '', '', language))}
          >
            {signIn}
          </button>
        )}
      </div>
    </div>
  );
};

export default VerifyEmail;
