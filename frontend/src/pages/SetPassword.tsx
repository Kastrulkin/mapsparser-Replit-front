import { useLanguage } from '@/i18n/LanguageContext.logic';
import { urlWithLanguage } from '@/i18n/languagePreference';
import { loginCopyFor } from '@/i18n/loginCopy';
import { routeLoadingCopy } from '@/i18n/routeLoadingCopy';
import { setPasswordCopy } from '@/i18n/setPasswordCopy';
import { consumeMaxConnection } from "@/lib/maxAuthContinuation";
import { Button } from '@/components/ui/button';
import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { newAuth } from '../lib/auth_new';

const SetPassword: React.FC = () => {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<'invalid' | 'minimum' | 'consent' | 'failed' | null>(null);
  const [savedPassword, setSavedPassword] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const { language } = useLanguage();
  const copy = loginCopyFor(language);
  const [title, newPassword, save, minimum, invalid, failed, saved, invite] = setPasswordCopy[language];
  const errors = { invalid, minimum, consent: copy.consentRequired, failed };
  const signIn = urlWithLanguage('/login', '', '', language);
  const reset = urlWithLanguage('/login', 'tab=reset', '', language);
  const [personalDataConsent, setPersonalDataConsent] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState<string>('');
  const [token, setToken] = useState<string>('');
  const isResetFlow = location.pathname.includes('reset-password');
  const isPreparedInvite = token.startsWith('prepared.');

  // Проверяем, что пользователь пришел с подтвержденным email или пропускаем проверку
  useEffect(() => {
    const checkUser = async () => {
      // Получаем email и токен из URL параметров
      const fragment = new URLSearchParams(window.location.hash.slice(1));
      const fragmentToken = fragment.get('token');
      const privateSetup = fragmentToken?.startsWith('prepared.') || /^[A-Za-z0-9_-]{43}$/.test(fragmentToken || '');
      const urlParams = !isResetFlow && privateSetup ? fragment : new URLSearchParams(window.location.search);
      const stateEmail = location.state && typeof location.state === 'object' && 'email' in location.state
        ? String(location.state.email || '')
        : '';
      const userEmail = urlParams.get('email') || stateEmail;
      const userToken = urlParams.get('token');

      if (userEmail) {
        setEmail(userEmail);
      }

      if (userToken) {
        setToken(userToken);
      }

      if (!userEmail) {
        setError('invalid');
        return;
      }

      if (!isResetFlow && !userToken) {
        setError('invalid');
        return;
      }

      setIsAuthorized(true);
    };

    checkUser();
  }, [isResetFlow, location.state]);

  const handleSetPassword = async () => {
    if (!email) {
      setError('invalid');
      return;
    }

    if (!password) {
      setError('minimum');
      return;
    }

    if (password.length < 6) {
      setError('minimum');
      return;
    }

    if (!isResetFlow && !personalDataConsent) {
      setError('consent');
      return;
    }

    setLoading(true);
    setError(null);
    setSavedPassword(false);

    try {
      let result;

      // Если это восстановление пароля, используем reset-token
      if (isResetFlow) {
        const response = await fetch('/api/auth/confirm-reset', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: email,
            token: token,
            password: password
          })
        });

        if (response.ok) {
          setSavedPassword(true);
          setTimeout(() => {
            navigate(signIn);
          }, 2000);
          return;
        } else {
          setError('failed');
          return;
        }
      } else {
        // Обычная установка пароля
        result = await newAuth.setPassword(
          email,
          password,
          token,
          personalDataConsent,
          'localos-personal-data-v1-2026-05-11'
        );

        if (result.error) {
          setError('failed');
        } else if (result.user) {
          setSavedPassword(true);
          setTimeout(() => {
            const destination = result.initialSetup ? '/dashboard/operator?setup=1&business_id=' : '/dashboard/today?business_id=';
            navigate(result.businessId ? destination + encodeURIComponent(result.businessId) : consumeMaxConnection() ? '/dashboard/max' : '/dashboard', { replace: true });
          }, 2000);
        }
      }
    } catch {
      setError('failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleSetPassword();
  };

  // Упрощенная версия без альтернативного восстановления

  return (
    <div className="max-w-md mx-auto bg-white p-6 rounded-xl shadow-md flex flex-col gap-4 mt-12">
      <h2 className="text-2xl font-bold mb-2">
        {isResetFlow ? copy.resetTitle : title}
      </h2>

      {!isAuthorized && !error && (
        <div className="text-center py-4">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
          <p className="text-sm text-gray-600">{routeLoadingCopy[language].loading}</p>
        </div>
      )}

      {isAuthorized && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            className="border rounded px-3 py-2"
            placeholder={newPassword}
            aria-label={newPassword}
            autoComplete="new-password"
          />
          {!isResetFlow && (
            <label className="flex items-start gap-3 rounded border border-gray-200 px-3 py-3 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={personalDataConsent}
                onChange={e => setPersonalDataConsent(e.target.checked)}
                className="mt-1 h-4 w-4"
              />
              <span>
                {copy.consentText}{' '}
                <a href={urlWithLanguage("/policy", "", "", language)} target="_blank" rel="noreferrer" className="text-blue-600 underline">
                  {copy.policyLabel}
                </a>
              </span>
            </label>
          )}
          <Button
            type="submit"
            disabled={loading || (!isResetFlow && !personalDataConsent)}
            className="w-full btn-iridescent"
          >
            {loading ? copy.sendingReset : save}
          </Button>
        </form>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded p-3">
          <p role="alert" className="text-red-600 text-sm mb-3">{errors[error]}</p>
          {isPreparedInvite ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" asChild><Link to={signIn}>{copy.signIn}</Link></Button>
              <Button variant="outline" asChild>
                <a href={`mailto:info@localos.pro?subject=${encodeURIComponent(invite)}`}>{invite}</a>
              </Button>
            </div>
          ) : (
            <Button asChild variant="outline"><Link to={reset}>{copy.resetTitle}</Link></Button>
          )}
        </div>
      )}

      {savedPassword && (
        <div className="bg-green-50 border border-green-200 rounded p-3">
          <p className="text-green-600 text-sm">{saved}</p>
        </div>
      )}


    </div>
  );
};

export default SetPassword;
