import { rememberMaxConnection, consumeMaxConnection } from "@/lib/maxAuthContinuation";
import { featureFlags } from '@/config/featureFlags';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { countryOptionsFor, loginCopyFor, registrationLookupCopyFor } from '@/i18n/loginCopy';
import { clearLeadJourneyIntent, clearLeadJourneyToken, getLeadJourneyDirection, isLeadJourneyKey, resolveStoredLeadJourney, saveLeadJourneyIntent, saveLeadJourneyToken } from "@/lib/leadJourney";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Footer from "../components/Footer";
import { Button } from "../components/ui/button";
import { newAuth } from "../lib/auth_new";

import { isExistingBranchRegistration } from '@/lib/branchWorkspacePilot';
import { branchAddressLabel, type RegistrationBranch } from '@/lib/registrationBranch';

const Login = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { language } = useLanguage();
  const copy = loginCopyFor(language);
  const lookupCopy = registrationLookupCopyFor(language);
  const countryOptions = countryOptionsFor(language);

  const [tab, setTab] = useState<'login' | 'register' | 'reset'>('login');
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    business_name: '',
    business_address: '',
    business_city: '',
    business_country: countryOptions[0],
    personal_data_consent: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [registrationReceipt, setRegistrationReceipt] = useState<{
    email: string;
    businessName: string;
    emailSent: boolean;
    pending: boolean;
    mapCheck: boolean;
  } | null>(null);
  const [branch, setBranch] = useState<RegistrationBranch | null>(null);
  const [branchResults, setBranchResults] = useState<RegistrationBranch[]>([]);
  const [lookupStatus, setLookupStatus] = useState<'idle' | 'loading' | 'empty' | 'unavailable' | 'invalid'>('idle');
  const [manualAddress, setManualAddress] = useState(false);
  const [cityFilter, setCityFilter] = useState(false);
  const [lookupCity, setLookupCity] = useState('');
  const lookupRequest = useRef<AbortController | null>(null);
  const businessNameInput = useRef<HTMLInputElement>(null);
  const hasAudit = Boolean(searchParams.get('audit_slug'));
  const registrationPilot = searchParams.get('registration_pilot') || '';
  const resumeId = isExistingBranchRegistration(searchParams) ? searchParams.get('business_id') : null;
  const resumePath = '/operator/today/branch?business_id=' + encodeURIComponent(resumeId || '');
  const submitting = useRef(false);
  const lookupAllowed = Boolean(resumeId) || Boolean(registrationPilot) || !import.meta.env.PROD || import.meta.env.VITE_REGISTRATION_BRANCH_SEARCH === 'true';
  const showManualAddress = manualAddress || hasAudit || !lookupAllowed;
  const [unavailableJourney, setUnavailableJourney] = useState(false);
  const [skipJourney, setSkipJourney] = useState(false);
  const [resendingVerification, setResendingVerification] = useState(false);
  const [loginVerificationEmail, setLoginVerificationEmail] = useState('');
  const errorRef = useRef<HTMLDivElement>(null);
  const receiptRef = useRef<HTMLElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const target = error ? errorRef.current : registrationReceipt ? receiptRef.current : null;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView?.({ block: 'start' });
  }, [error, registrationReceipt]);
  const journeyParam = searchParams.get('journey');
  const journeyTokenParam = searchParams.get('journey_token') || '';
  const journey = getLeadJourneyDirection(isLeadJourneyKey(journeyParam) ? journeyParam : null);
  const tabButtonClass = "min-h-10 min-w-0 flex-1 rounded-md px-2 py-2 text-xs sm:px-4 sm:text-sm font-medium transition-[background-color,color,box-shadow,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2 active:scale-[0.96] motion-reduce:transition-none motion-reduce:active:scale-100";

  const looksLikeUrl = (value: string) => {
    const text = value.trim().toLowerCase();
    if (!text) return false;
    return (
      text.includes('://') ||
      text.startsWith('www.') ||
      text.includes('maps.app.goo.gl') ||
      text.includes('yandex.') ||
      text.includes('2gis.') ||
      text.includes('google.com/maps') ||
      text.includes('maps.apple.com')
    );
  };

  // Инициализация вкладки и запоминание выбранного тарифа из URL
  useEffect(() => {
    const initialTab = searchParams.get('tab');
    const tierFromUrl = searchParams.get('tier');
    const source = searchParams.get('source');

    if (initialTab === 'register') {
      setTab('register');
    }

    if (searchParams.get('return_to') === '/dashboard/max') rememberMaxConnection();
    if (isLeadJourneyKey(journeyParam)) {
      saveLeadJourneyIntent(journeyParam);
    }
    if (journeyTokenParam) saveLeadJourneyToken(journeyTokenParam);

    if (tierFromUrl) {
      // Запоминаем выбранный тариф для последующего редиректа на оплату
      localStorage.setItem('selectedTier', tierFromUrl);
      if (source === 'pricing') {
        localStorage.setItem('selectedTierSource', 'pricing');
      }
    }

    if (source === 'public_audit' || source === 'lead_journey') {
      const nextBusinessName = searchParams.get('business_name') || '';
      const nextBusinessAddress = searchParams.get('business_address') || '';
      const nextBusinessCity = searchParams.get('business_city') || '';
      const nextBusinessCountry = searchParams.get('business_country') || '';
      if (!resumeId && nextBusinessAddress && nextBusinessCity) setManualAddress(true);
      setRegisterForm((current) => ({
        ...current,
        business_name: nextBusinessName || current.business_name,
        business_address: nextBusinessAddress || current.business_address,
        business_city: nextBusinessCity || current.business_city,
        business_country: nextBusinessCountry || current.business_country,
      }));
    }
  }, [journeyParam, journeyTokenParam, searchParams]);

  useEffect(() => () => lookupRequest.current?.abort(), []);

  const clearBranchResults = () => {
    lookupRequest.current?.abort();
    lookupRequest.current = null;
    setBranchResults([]);
    setLookupStatus('idle');
  };

  const findBranches = async () => {
    clearBranchResults();
    const name = registerForm.business_name.trim();
    if (name.length < 2) {
      setLookupStatus('invalid');
      businessNameInput.current?.focus();
      return;
    }
    const controller = new AbortController();
    lookupRequest.current = controller;
    setLookupStatus('loading');
    try {
      if (resumeId) {
        const result = await newAuth.makeRequest(resumePath, {
          method: 'POST', signal: controller.signal,
          body: JSON.stringify({ action: 'search', name, city: lookupCity.trim() }),
        });
        if (controller.signal.aborted) return;
        setBranchResults(result.branches);
        setLookupStatus(result.branches.length ? 'idle' : 'empty');
        if (!result.branches.length) setCityFilter(true);
        return;
      }
      const response = await fetch('/api/auth/registration-businesses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, city: lookupCity.trim(), registration_pilot: registrationPilot || undefined }),
        signal: controller.signal,
      });
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) {
        setLookupStatus(data.code === 'invalid_search_input' ? 'invalid' : 'unavailable');
        return;
      }
      setBranchResults(data.branches);
      setLookupStatus(data.branches.length ? 'idle' : 'empty');
      if (!data.branches.length) setCityFilter(true);
    } catch {
      if (!controller.signal.aborted) setLookupStatus('unavailable');
    }
  };

  const chooseBranch = (selected: RegistrationBranch) => {
    clearBranchResults();
    setBranch(selected);
    setRegisterForm((current) => ({
      ...current,
      business_name: selected.name,
      business_address: selected.address,
      business_city: selected.city,
      business_country: selected.country || '',
    }));
    requestAnimationFrame(() => document.getElementById(resumeId ? 'confirm-branch' : 'register-email')?.focus());
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);
    setLoginVerificationEmail('');
    // A plain sign-in must not resume a different visit's saved offer.
    if (!journeyTokenParam) {
      clearLeadJourneyToken();
      if (!journey) clearLeadJourneyIntent();
    }

    try {
      const { user, error } = await newAuth.signIn(loginForm.email, loginForm.password);

      if (error) {
        if (error.includes('NEED_PASSWORD')) {
          // Пользователь существует, но не установил пароль
          navigate('/set-password', { state: { email: loginForm.email } });
        } else if (error.includes('EMAIL_NOT_VERIFIED')) {
          setLoginVerificationEmail(loginForm.email);
          setError(language === 'ru' ? 'Email не подтверждён. Проверьте почту или запросите письмо ещё раз.' : language === 'es' ? 'El email no está confirmado. Revisa tu bandeja o solicita otro mensaje.' : 'Email is not verified. Check your inbox or request another email.');
        } else {
          setError(error);
        }
      } else if (user) {
        const tierFromUrl = searchParams.get('tier');
        const source = searchParams.get('source');

        if (consumeMaxConnection() || searchParams.get("return_to") === "/dashboard/max") {
          navigate('/dashboard/max');
        } else if (journeyTokenParam && featureFlags.journeyPostAuthRedirect) {
          try {
            const resolved = await resolveStoredLeadJourney();
            navigate(resolved?.route || '/dashboard/today');
          } catch (journeyError) {
            setError(language === 'ru' ? `Вход выполнен, но выбранное направление пока не открылось: ${journeyError instanceof Error ? journeyError.message : 'повторите попытку'}` : language === 'es' ? 'Has iniciado sesión, pero la dirección elegida no se ha podido abrir. Inténtalo de nuevo.' : 'Signed in, but the chosen direction could not be opened yet. Please retry.');
          }
        } else if (tierFromUrl && source === 'pricing') {
          localStorage.setItem('selectedTier', tierFromUrl);
          localStorage.setItem('selectedTierSource', 'pricing');
          navigate(`/dashboard/profile?payment=required&source=pricing&review=1&tier=${tierFromUrl}#subscription`);
        } else {
          navigate('/dashboard');
        }
      }
    } catch (error) {
      setError(copy.loginError + (error instanceof Error ? error.message : String(error)));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || registrationReceipt || submitting.current) return;
    if (resumeId) {
      if (!branch) return;
      submitting.current = true;
      setLoading(true);
      setError(null);
      try {
        const reply = await newAuth.makeRequest(resumePath, {
          method: 'POST', body: JSON.stringify({ action: 'select', token: branch.token }),
        });
        if (!reply.registration_map_check) throw new Error('No check');
        navigate('/dashboard/today?business_id=' + encodeURIComponent(resumeId), { replace: true });
      } catch {
        setError('Не удалось подтвердить филиал. Проверьте, что вы вошли в свой кабинет, и выберите адрес ещё раз.');
      } finally {
        submitting.current = false;
        setLoading(false);
      }
      return;
    }
    setUnavailableJourney(false);
    const registrationJourneyToken = skipJourney ? '' : journeyTokenParam;
    // Only the current URL may opt registration into a personal offer. History
    // from localStorage must never block plain registration or email confirmation.
    if (!registrationJourneyToken) {
      clearLeadJourneyToken();
      if (!journey) clearLeadJourneyIntent();
    }
    setLoading(true);
    setError(null);
    setInfo(null);

    // Валидация
    if (!registerForm.email || !registerForm.password) {
      setError(copy.registerRequired);
      setLoading(false);
      return;
    }

    if (!registerForm.business_name || !registerForm.business_address || !registerForm.business_city) {
      setError(copy.businessRequired);
      setLoading(false);
      return;
    }
    if (!registerForm.personal_data_consent) {
      setError(copy.consentRequired);
      setLoading(false);
      return;
    }
    if (looksLikeUrl(registerForm.business_address)) {
      setError(copy.mapLinkAddressError);
      setLoading(false);
      return;
    }
    if (looksLikeUrl(registerForm.business_city)) {
      setError(copy.mapLinkCityError);
      setLoading(false);
      return;
    }

    try {
      // Используем новый endpoint для регистрации с бизнесом
      const response = await fetch('/api/auth/register-with-business', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: registerForm.name,
          email: registerForm.email,
          phone: registerForm.phone,
          password: registerForm.password,
          business_name: registerForm.business_name,
          business_address: registerForm.business_address,
          business_city: registerForm.business_city,
          business_country: registerForm.business_country,
          business_branch_token: !showManualAddress ? branch?.token : undefined,
          registration_pilot: registrationPilot || undefined,
          personal_data_consent: registerForm.personal_data_consent,
          consent_version: 'localos-personal-data-v1-2026-05-11',
          source: searchParams.get('source') || undefined,
          audit_slug: searchParams.get('audit_slug') || undefined,
          audit_public_url: searchParams.get('audit_slug')
            ? `${window.location.origin}/${searchParams.get('audit_slug') || ''}`
            : undefined,
          journey_token: registrationJourneyToken || undefined,
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setRegistrationReceipt({
          email: data.user?.email || registerForm.email.trim(),
          businessName: data.business?.name || registerForm.business_name.trim(),
          emailSent: data.email_sent === true,
          pending: data.business?.moderation_status === 'pending',
          mapCheck: data.map_check_awaiting_email === true,
        });
        setRegisterForm((current) => ({ ...current, password: '' }));
      } else {
        if (data.code === 'registration_branch_stale') {
          setBranch(null);
          setRegisterForm((current) => ({ ...current, business_address: '', business_city: '' }));
          setError(lookupCopy.stale);
        } else {
          setError(data.error || copy.registrationFailed);
        }
        setUnavailableJourney(['journey_expired', 'journey_revoked', 'journey_not_found'].includes(data.code));
      }
    } catch (error) {
      setError(copy.registerError + (error instanceof Error ? error.message : String(error)));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setInfo(null);

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: registerForm.email
        })
      });

      const data = await response.json();

      if (response.ok) {
        setInfo(copy.resetSent);
      } else {
        setError(data.error || copy.resetFailed);
      }
    } catch (error) {
      setError(copy.resetError + (error instanceof Error ? error.message : String(error)));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async (email?: string) => {
    if (!email || resendingVerification) {
      return;
    }

    setResendingVerification(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setRegistrationReceipt((current) => current?.email === email ? { ...current, emailSent: true } : current);
        setInfo(tab === 'login' && typeof data.message === 'string' ? data.message : copy.resendVerificationDone);
      } else {
        setError(data.error || copy.resendVerificationFailed);
      }
    } catch (error) {
      setError(copy.resendVerificationFailed);
    } finally {
      setResendingVerification(false);
    }
  };

  const changeTab = (next: 'login' | 'register' | 'reset') => {
    if (loading || resendingVerification) return;
    if (next !== 'register' && lookupRequest.current) clearBranchResults();
    setError(null);
    setInfo(null);
    setUnavailableJourney(false);
    setTab(next);
  };

  const continueWithoutJourney = () => {
    clearLeadJourneyToken();
    clearLeadJourneyIntent();
    setSkipJourney(true);
    setUnavailableJourney(false);
    setError(null);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('journey_token');
    nextParams.delete('journey');
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen items-center justify-center px-4 py-6 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-4 text-center text-2xl font-normal tracking-tight text-foreground">
            {resumeId && tab === 'register' ? 'Регистрация филиала' : journey && tab === 'register' ? copy.journeyTitle : tab === 'register' ? copy.registerTitle : tab === 'reset' ? copy.resetTitle : copy.loginTitle}
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600">
            {resumeId && tab === 'register'
              ? 'Кабинет уже создан. Подтвердите адрес, и мы проверим карточку на Яндекс Картах.'
              : journey && tab === 'register' ? copy.journeyResultText
              : tab === 'register' && !registrationReceipt && !showManualAddress && language === 'ru'
                ? branch ? 'После подтверждения почты проверим карточку и покажем результат в разделе «Сегодня».'
                  : 'Введите название и выберите свой филиал. Мы сами найдём карточку на Яндекс Картах.'
                : copy.loginSubtitle}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card px-4 py-6 shadow-sm sm:px-8">
          {/* Табы */}
          <div className="flex space-x-1 mb-6">
            <button
              type="button"
              aria-pressed={tab === 'login'}
              disabled={loading || resendingVerification}
              onClick={() => changeTab('login')}
              className={`${tabButtonClass} ${tab === 'login'
                  ? 'bg-slate-950 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                }`}
            >
              {copy.loginTab}
            </button>
            <button
              type="button"
              aria-pressed={tab === 'register'}
              disabled={loading || resendingVerification}
              onClick={() => changeTab('register')}
              className={`${tabButtonClass} ${tab === 'register'
                  ? 'bg-slate-950 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                }`}
            >
              {copy.registerTab}
            </button>
            <button
              type="button"
              aria-pressed={tab === 'reset'}
              disabled={loading || resendingVerification}
              onClick={() => changeTab('reset')}
              className={`${tabButtonClass} ${tab === 'reset'
                  ? 'bg-slate-950 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
                }`}
            >
              {copy.resetTab}
            </button>
          </div>

          {error && (
            <div ref={errorRef} role="alert" tabIndex={-1} className="mb-4 scroll-mt-24 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
              <p>{error}</p>
              {unavailableJourney && tab === 'register' && (
                <div className="mt-3 space-y-3">
                  <p>{copy.journeyUnavailableHint}</p>
                  <Button type="button" variant="outline" className="h-auto min-h-10 whitespace-normal text-left" onClick={continueWithoutJourney}>
                    {copy.continueWithoutJourney}
                  </Button>
                </div>
              )}
            </div>
          )}

          {info && (
            <div role="status" className="mb-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
              {info}
            </div>
          )}

          {/* Форма входа */}
          {tab === 'login' && (
            <form className="space-y-6" onSubmit={handleLogin}>
              <div>
                <label htmlFor="login-email" className="block text-sm font-medium text-gray-700">
                  {copy.email}
                </label>
                <input
                  id="login-email"
                      autoComplete="username"
                  type="email"
                  required
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-ring focus:border-ring"
                />
              </div>
              <div>
                <label htmlFor="login-password" className="block text-sm font-medium text-gray-700">
                  {copy.password}
                </label>
                <input
                  id="login-password"
                      autoComplete="current-password"
                  type="password"
                  required
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-ring focus:border-ring"
                />
              </div>
              <Button
                type="submit"
                className="w-full btn-iridescent font-normal"
                disabled={loading || resendingVerification}
              >
                {loading ? copy.signingIn : copy.signIn}
              </Button>
              {loginVerificationEmail && loginVerificationEmail === loginForm.email && (
                <Button type="button" variant="outline" className="w-full" disabled={resendingVerification}
                  onClick={() => void handleResendVerification(loginVerificationEmail)}>
                  {resendingVerification ? copy.sendingReset : copy.resendVerification}
                </Button>
              )}
            </form>
          )}

          {tab === 'register' && registrationReceipt && (
            <section ref={receiptRef} tabIndex={-1} aria-labelledby="registration-complete-title" className="scroll-mt-24 space-y-4">
              <h3 id="registration-complete-title" className="text-lg font-semibold text-gray-900">
                {copy.accountCreated}
              </h3>
              <dl className="space-y-2 break-words text-sm text-gray-700">
                <div><dt className="font-medium">{copy.email}</dt><dd>{registrationReceipt.email}</dd></div>
                <div><dt className="font-medium">{copy.businessData}</dt><dd>{registrationReceipt.businessName}</dd></div>
              </dl>
              {registrationReceipt.emailSent ? (
                <div role="status" className="space-y-2 text-sm text-gray-700">
                  <p>{registrationReceipt.pending ? copy.registerPending : copy.registerSuccess}</p>
                  <p>{copy.checkEmailHint}</p>
                  {registrationReceipt.mapCheck && <p>{lookupCopy.afterEmail}</p>}
                </div>
              ) : (
                <p role="alert" className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  {copy.emailDeliveryFailed}
                </p>
              )}
              <Button type="button" variant="outline" className="w-full" disabled={resendingVerification} onClick={() => void handleResendVerification(registrationReceipt.email)}>
                {resendingVerification ? copy.sendingReset : copy.resendVerification}
              </Button>
            </section>
          )}

          {/* Форма регистрации */}
          {tab === 'register' && !registrationReceipt && (
            <form className="space-y-4" onSubmit={handleRegister}>
              {journey ? (
                <div className="rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-slate-700">
                  <strong className="block text-slate-950">{copy.journeyResultTitle}</strong>
                  <span className="mt-1 block leading-5">{copy.journeyResultText}</span>
                </div>
              ) : null}
              <div className="border-b border-gray-200 pb-4">
                <h3 className="text-sm font-medium text-gray-700 mb-3">{copy.businessData}</h3>
                <div className="space-y-4">
                  <div>
                    <label htmlFor="register-business-name" className="block text-sm font-medium text-gray-700">
                      {copy.businessName}
                    </label>
                    <input
                      id="register-business-name"
                      ref={businessNameInput}
                      type="text"
                      required
                      value={registerForm.business_name}
                      readOnly={Boolean(branch && !showManualAddress)}
                      onChange={(e) => {
                        clearBranchResults();
                        setRegisterForm({ ...registerForm, business_name: e.target.value });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !showManualAddress && !branch) {
                          e.preventDefault();
                          if (!e.nativeEvent.isComposing && lookupStatus !== 'loading') void findBranches();
                        }
                      }}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-ring focus:border-ring"
                    />
                  </div>
                  {!showManualAddress && (
                    branch ? (
                      <div className="space-y-2 rounded-md border border-orange-200 bg-orange-50/50 px-3 py-2 text-sm text-slate-700">
                        <p role="status">{branchAddressLabel(branch)}</p>
                        <Button type="button" variant="link" className="h-auto p-0 text-slate-700" onClick={() => {
                          setBranch(null);
                          setRegisterForm((current) => ({ ...current, business_address: '', business_city: '' }));
                          businessNameInput.current?.focus();
                        }}>
                          {lookupCopy.change}
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {cityFilter && (
                          <div>
                            <label htmlFor="registration-lookup-city" className="block text-sm text-gray-700">{lookupCopy.city}</label>
                            <input
                              id="registration-lookup-city"
                              autoComplete="address-level2"
                              value={lookupCity}
                              onChange={(e) => { clearBranchResults(); setLookupCity(e.target.value); }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  if (!e.nativeEvent.isComposing && lookupStatus !== 'loading') void findBranches();
                                }
                              }}
                              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:outline-none focus:ring-ring focus:border-ring"
                            />
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                          <Button type="button" className="min-h-11 font-normal" disabled={lookupStatus === 'loading'} onClick={() => void findBranches()}>
                            {lookupStatus === 'loading' && language === 'ru' ? 'Ищем филиалы…' : lookupCopy.find}
                          </Button>
                          {!resumeId && <Button type="button" variant="link" className="h-auto p-0 text-slate-700" onClick={() => {
                            clearBranchResults();
                            setManualAddress(true);
                            if (lookupCity.trim()) setRegisterForm((current) => ({ ...current, business_city: lookupCity.trim() }));
                          }}>
                            {lookupCopy.manual}
                          </Button>}
                        </div>
                        <div role="status" className="text-sm text-slate-600">
                          {lookupStatus !== 'idle' ? lookupCopy[lookupStatus === 'loading' ? 'searching' : lookupStatus] : null}
                          {branchResults.length > 0 && lookupCopy.title}
                        </div>
                        {branchResults.length > 0 && (
                          <ul className="space-y-2" aria-label={lookupCopy.title}>
                            {branchResults.map((candidate) => (
                              <li key={candidate.token}>
                                <button
                                  type="button"
                                  className="w-full rounded-md border border-slate-200 px-3 py-2 text-left text-sm text-slate-900 transition-colors hover:border-orange-300 hover:bg-orange-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
                                  onClick={() => chooseBranch(candidate)}
                                >
                                  <span className="block">{candidate.name}</span>
                                  <span className="block text-slate-600">{branchAddressLabel(candidate)}</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                        {branchResults.length > 0 && !cityFilter && (
                          <Button type="button" variant="link" className="h-auto p-0 text-slate-700" onClick={() => setCityFilter(true)}>
                            {lookupCopy.refine}
                          </Button>
                        )}
                      </div>
                    )
                  )}
                  {showManualAddress && <>
                    <div>
                      <label htmlFor="register-business-address" className="block text-sm font-medium text-gray-700">
                        {copy.address}
                      </label>
                      <input
                        id="register-business-address"
                        autoComplete="street-address"
                        type="text"
                        required
                        value={registerForm.business_address}
                        onChange={(e) => setRegisterForm({ ...registerForm, business_address: e.target.value })}
                        placeholder={copy.addressPlaceholder}
                        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-ring focus:border-ring"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="register-business-city" className="block text-sm font-medium text-gray-700">
                          {copy.city}
                        </label>
                        <input
                          id="register-business-city"
                        autoComplete="address-level2"
                          type="text"
                          required
                          value={registerForm.business_city}
                          onChange={(e) => setRegisterForm({ ...registerForm, business_city: e.target.value })}
                          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-ring focus:border-ring"
                        />
                      </div>
                      <div>
                        <label htmlFor="register-business-country" className="block text-sm font-medium text-gray-700">
                          {copy.country}
                        </label>
                        <input
                          id="register-business-country"
                        autoComplete="country-name"
                          list="business-country-options"
                          value={registerForm.business_country}
                          onChange={(e) =>
                            setRegisterForm({ ...registerForm, business_country: e.target.value })
                          }
                          placeholder={copy.countryPlaceholder}
                          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-ring focus:border-ring"
                        />
                        <datalist id="business-country-options">
                          {countryOptions.map((country) => (
                            <option key={country} value={country} />
                          ))}
                        </datalist>
                        <p className="mt-1 text-xs text-gray-500">
                          {copy.countryHint}
                        </p>
                      </div>
                    </div>
                    {lookupAllowed && !hasAudit && (
                      <Button type="button" variant="link" className="h-auto p-0 text-slate-700" onClick={() => {
                        setManualAddress(false);
                        setRegisterForm((current) => ({ ...current, business_address: '', business_city: '' }));
                        businessNameInput.current?.focus();
                      }}>
                        {lookupCopy.backToSearch}
                      </Button>
                    )}
                  </>}
                </div>
              </div>

              {resumeId && branch && <Button type="submit" id="confirm-branch" disabled={loading} className="min-h-11 w-full font-normal">
                {loading ? 'Начинаем проверку…' : 'Подтвердить филиал и начать проверку'}
              </Button>}
              {!resumeId && (branch || showManualAddress) && <>
              <div className="border-b border-gray-200 pb-4">
                <h3 className="text-sm font-medium text-gray-700 mb-3">{copy.personalData}</h3>
                <div className="space-y-4">
                  <div>
                    <label htmlFor="register-name" className="block text-sm font-medium text-gray-700">
                      {copy.name}
                    </label>
                    <input
                      id="register-name"
                      autoComplete="name"
                      type="text"
                      value={registerForm.name}
                      onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-ring focus:border-ring"
                    />
                  </div>
                  <div>
                    <label htmlFor="register-email" className="block text-sm font-medium text-gray-700">
                      {copy.email} *
                    </label>
                    <input
                      id="register-email"
                      autoComplete="email"
                      type="email"
                      required
                      value={registerForm.email}
                      onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-ring focus:border-ring"
                    />
                  </div>
                  <div>
                    <label htmlFor="register-password" className="block text-sm font-medium text-gray-700">
                      {copy.password} *
                    </label>
                    <input
                      id="register-password"
                      autoComplete="new-password"
                      type="password"
                      required
                      value={registerForm.password}
                      onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-ring focus:border-ring"
                    />
                  </div>
                  <div>
                    <label htmlFor="register-phone" className="block text-sm font-medium text-gray-700">
                      {copy.phone}
                    </label>
                    <input
                      id="register-phone"
                      autoComplete="tel"
                      type="tel"
                      value={registerForm.phone}
                      onChange={(e) => setRegisterForm({ ...registerForm, phone: e.target.value })}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-ring focus:border-ring"
                    />
                  </div>
                </div>
              </div>

              <label className="flex items-start gap-3 rounded-md border border-gray-200 bg-white px-3 py-3 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={registerForm.personal_data_consent}
                  onChange={(e) => setRegisterForm({ ...registerForm, personal_data_consent: e.target.checked })}
                  className="mt-1 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>
                  {copy.consentText}{' '}
                  <a className="font-medium text-indigo-600 hover:text-indigo-700" href="/policy" target="_blank" rel="noreferrer">
                    {copy.policyLabel}
                  </a>
                </span>
              </label>

              <Button
                type="submit"
                className="w-full btn-iridescent font-normal"
                disabled={loading || !registerForm.personal_data_consent || (!showManualAddress && !branch)}
              >
                {loading ? copy.signingUp : copy.signUp}
              </Button>
              <p className="text-xs text-gray-500 text-center">
                {showManualAddress ? copy.postRegisterHint : lookupCopy.afterEmail}
              </p>
              </>}
            </form>
          )}

          {/* Форма восстановления пароля */}
          {tab === 'reset' && (
            <form className="space-y-6" onSubmit={handleResetPassword}>
              <div>
                <label htmlFor="reset-email" className="block text-sm font-medium text-gray-700">
                  {copy.email}
                </label>
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={registerForm.email}
                  onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-ring focus:border-ring"
                />
              </div>
              <Button
                type="submit"
                className="w-full btn-iridescent font-normal"
                disabled={loading}
              >
                {loading ? copy.sendingReset : copy.sendReset}
              </Button>
            </form>
          )}
        </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Login;
