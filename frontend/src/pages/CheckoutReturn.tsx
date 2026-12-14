import { isBranchWorkspacePilot, isJourneyShell } from '@/lib/branchWorkspacePilot';
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { safeWorkReturn } from "@/lib/workNavigation";
import { Button } from "@/components/ui/button";
import { CheckCircle2, CircleAlert, ExternalLink, Loader2, Mail } from "lucide-react";

type CheckoutStatusPayload = {
  session_id: string;
  provider: string;
  entry_point: string;
  status: string;
  tariff_id: string;
  email: string;
  telegram_id: string;
  user_id: string;
  business_id: string;
  business_name: string;
  audit_public_url: string;
  maps_url: string;
  account_created: boolean;
  business_created: boolean;
  requires_password_setup: boolean;
  paid_at?: string;
  completed_at?: string;
  provider_status?: string;
  return_to?: string;
};

const terminalStatuses = new Set(["completed", "failed", "expired", "cancelled", "canceled"]);

const CheckoutReturn = () => {
  const [searchParams] = useSearchParams();
  const sessionId = String(searchParams.get("session_id") || "").trim();
  const canceledLink = String(searchParams.get("status") || "").trim().toLowerCase() === "cancelled";
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkout, setCheckout] = useState<CheckoutStatusPayload | null>(null);

  const [attempt, setAttempt] = useState(0);
  const canceled = checkout?.status !== 'completed' && (canceledLink || checkout?.status === 'canceled' || checkout?.status === 'cancelled');
  const failed = checkout?.status === 'failed' || checkout?.status === 'expired';
  const destination = safeWorkReturn(checkout?.return_to);
  const targetId = destination && new URL(destination, window.location.origin).searchParams.get('business_id');
  const returnTo = targetId && targetId !== checkout?.business_id ? null : destination;

  useEffect(() => {
    setCheckout(null);
    setError(null);
    setLoading(true);
    if (!sessionId) {
      setLoading(false);
      setError("Не найден session_id платежа.");
      return;
    }

    let alive = true;
    let polls = 0;
    let timer: number | null = null;

    const poll = async () => {
      try {
        const response = await fetch(`/api/billing/checkout/session/status?session_id=${encodeURIComponent(sessionId)}`);
        const data = await response.json();
        if (!alive) return;
        if (!response.ok) {
          throw new Error(String(data?.error || "Не удалось получить статус оплаты"));
        }
        const nextCheckout = data?.checkout;
        if (!data.success || !nextCheckout || nextCheckout.session_id !== sessionId
            || (isJourneyShell() && !isBranchWorkspacePilot(nextCheckout.business_id))) {
          throw new Error('Не удалось подтвердить этот платёж. Проверьте статус ещё раз.');
        }
        setCheckout(nextCheckout);
        setError(null);
        const nextStatus = String(nextCheckout?.status || "").trim().toLowerCase();
        if (!terminalStatuses.has(nextStatus) && !canceledLink && ++polls < 12) {
          timer = window.setTimeout(poll, 2500);
        }
      } catch (err) {
        if (!alive) return;
        setError(err instanceof Error ? err.message : "Не удалось получить статус оплаты");
      } finally {
        if (alive) {
          setLoading(false);
        }
      }
    };

    void poll();
    return () => {
      alive = false;
      if (timer) {
        window.clearTimeout(timer);
      }
    };
  }, [sessionId, attempt, canceledLink]);

  const title = useMemo(() => {
    if (canceled) return "Оплата отменена";
    if (error) return "Не удалось завершить оплату";
    if (loading && !checkout) return "Проверяем оплату";
    if (checkout?.status === "completed") return "Оплата подтверждена";
    if (failed) return "Платёж не завершён";
    return "Завершаем оформление";
  }, [canceled, failed, error, loading, checkout]);

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12">
      <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-start gap-4">
          {checkout?.status === "completed" ? (
            <CheckCircle2 className="mt-1 h-8 w-8 text-emerald-600" />
          ) : error || canceled || checkout?.status === "failed" || checkout?.status === "expired" ? (
            <CircleAlert className="mt-1 h-8 w-8 text-rose-600" />
          ) : (
            <Loader2 className="mt-1 h-8 w-8 animate-spin text-sky-600" />
          )}
          <div className="min-w-0 flex-1">
            <h1 aria-live="polite" className="text-2xl font-normal text-foreground">{title}</h1>
            <p className="mt-2 text-sm text-slate-600">
              {checkout?.status === "completed"
                ? "Мы сохранили контекст оплаты и подготовили доступ к платным функциям."
                : canceled
                  ? "Платёж был отменён. Вы можете вернуться к тарифам и попробовать снова."
                  : error
                    ? error
                    : failed ? "Подтверждения оплаты нет. Проверьте статус перед новой попыткой."
                    : "Ждём подтверждения от платёжной системы. Не платите повторно."}
            </p>
          </div>
        </div>

        {checkout ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
            <div>Тариф: <span className="font-medium text-slate-900">{checkout.tariff_id}</span></div>
            {checkout.email ? <div className="mt-1">Email: <span className="font-medium text-slate-900">{checkout.email}</span></div> : null}
            {checkout.business_name ? <div className="mt-1">Бизнес: <span className="font-medium text-slate-900">{checkout.business_name}</span></div> : null}
          </div>
        ) : null}

        <div className="mt-8 flex flex-wrap gap-3">
          {checkout?.audit_public_url ? (
            <a href={checkout.audit_public_url} target="_blank" rel="noreferrer">
              <Button className="bg-slate-900 text-white hover:bg-slate-800">
                Открыть аудит
                <ExternalLink className="ml-2 h-4 w-4" />
              </Button>
            </a>
          ) : null}

          {checkout?.status === "completed" && checkout.requires_password_setup && checkout.email ? (
            <Link to={`/set-password?email=${encodeURIComponent(checkout.email)}`}>
              <Button variant="outline">
                <Mail className="mr-2 h-4 w-4" />
                Установить пароль
              </Button>
            </Link>
          ) : null}

          {checkout?.status === "completed" ? (
            <Button asChild><Link to={returnTo || (checkout.business_id && !checkout.requires_password_setup
              ? '/dashboard/today?business_id=' + encodeURIComponent(checkout.business_id) : '/login')}>
              {returnTo ? 'Вернуться к задаче' : checkout.business_id && !checkout.requires_password_setup ? 'Открыть «Сегодня»' : 'Войти в LocalOS'}
            </Link></Button>
          ) : sessionId && !loading && <Button variant="outline" onClick={() => setAttempt(current => current + 1)}>Проверить статус</Button>}

          {(failed || canceled) && checkout?.business_id && !checkout.requires_password_setup && (
            <Button asChild><Link to={returnTo || '/dashboard/today?business_id=' + encodeURIComponent(checkout.business_id)}>
              {returnTo ? 'Вернуться к задаче' : 'Открыть «Сегодня»'}
            </Link></Button>
          )}
          {(failed || canceled || !sessionId) && <Button variant="ghost" asChild><Link to="/about#pricing">Назад к тарифам</Link></Button>}
        </div>
      </div>
    </div>
  );
};

export default CheckoutReturn;
