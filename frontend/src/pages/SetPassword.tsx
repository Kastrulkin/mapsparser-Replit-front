import { consumeMaxConnection } from "@/lib/maxAuthContinuation";
import { Button } from '@/components/ui/button';
import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { newAuth } from '../lib/auth_new';

const SetPassword: React.FC = () => {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [showAlternativeReset, setShowAlternativeReset] = useState(false);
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
        setError('Email не найден. Попробуйте войти заново.');
        return;
      }

      if (!isResetFlow && !userToken) {
        setError('Ссылка установки пароля недействительна или устарела. Запросите новое письмо.');
        return;
      }

      setIsAuthorized(true);
    };

    checkUser();
  }, [isResetFlow, location.state]);

  const handleSetPassword = async () => {
    if (!email) {
      setError('Email не найден.');
      return;
    }

    if (!password) {
      setError('Введите пароль.');
      return;
    }

    if (password.length < 6) {
      setError('Пароль должен содержать минимум 6 символов.');
      return;
    }

    if (!isResetFlow && !personalDataConsent) {
      setError('Нужно согласие на обработку персональных данных.');
      return;
    }

    setLoading(true);
    setError(null);
    setInfo(null);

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

        const data = await response.json();

        if (response.ok) {
          setInfo('Пароль успешно изменен! Выполняется вход...');
          setTimeout(() => {
            navigate('/login');
          }, 2000);
          return;
        } else {
          setError(data.error || 'Ошибка сброса пароля');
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
          setError(result.error);
        } else if (result.user) {
          setInfo('Пароль успешно установлен! Выполняется вход...');
          setTimeout(() => {
            const destination = result.initialSetup ? '/dashboard/operator?setup=1&business_id=' : '/dashboard/today?business_id=';
            navigate(result.businessId ? destination + encodeURIComponent(result.businessId) : consumeMaxConnection() ? '/dashboard/max' : '/dashboard', { replace: true });
          }, 2000);
        }
      }
    } catch (error) {
      setError('Ошибка установки пароля: ' + (error as Error).message);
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
        {isResetFlow ? 'Восстановление пароля' : 'Установите пароль для входа'}
      </h2>

      {!isAuthorized && !error && (
        <div className="text-center py-4">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
          <p className="text-sm text-gray-600">Авторизация...</p>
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
            placeholder="Новый пароль"
            aria-label="Новый пароль"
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
                Я согласен на обработку персональных данных и принимаю{' '}
                <a href="/policy" target="_blank" rel="noreferrer" className="text-blue-600 underline">
                  политику сервиса
                </a>
              </span>
            </label>
          )}
          <Button
            type="submit"
            disabled={loading || (!isResetFlow && !personalDataConsent)}
            className="w-full btn-iridescent"
          >
            {loading ? 'Сохраняем...' : 'Установить пароль'}
          </Button>
        </form>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded p-3">
          <p role="alert" className="text-red-600 text-sm mb-3">{error}</p>
          {isPreparedInvite ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" asChild><Link to="/login">Войти в LocalOS</Link></Button>
              <Button variant="outline" asChild>
                <a href="mailto:info@localos.pro?subject=Новое%20приглашение%20в%20LocalOS">Запросить новую ссылку</a>
              </Button>
            </div>
          ) : <div className="flex flex-col gap-2">
            <Button
              type="button"
              onClick={handleSetPassword}
              disabled={loading}
              className="w-full btn-iridescent"
            >
              {loading ? 'Отправляем...' : 'Восстановить пароль через email'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowAlternativeReset(true)}
              disabled={loading}
              className="w-full"
            >
              Альтернативное восстановление пароля
            </Button>
          </div>}
        </div>
      )}

      {info && (
        <div className="bg-green-50 border border-green-200 rounded p-3">
          <p className="text-green-600 text-sm">{info}</p>
        </div>
      )}

      {!error && !isAuthorized && (
        <div className="border-t pt-4">
          <p className="text-sm text-gray-600 mb-3">
            Не получается установить пароль?
          </p>
          <div className="flex flex-col gap-2">
            <button
              onClick={handleSetPassword}
              disabled={loading}
              className="w-full text-sm text-blue-600 hover:text-blue-800 underline disabled:opacity-50"
            >
              Восстановить пароль через email
            </button>
            <button
              onClick={() => setShowAlternativeReset(true)}
              disabled={loading}
              className="w-full text-sm text-green-600 hover:text-green-800 underline disabled:opacity-50"
            >
              Альтернативное восстановление пароля
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SetPassword;
