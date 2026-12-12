import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { videoRequest } from './videoRequest';

type Settings = {
  speechkit_configured: boolean; speechkit_rub_per_million: string; speechkit_price_source: string; speechkit_price_valid_until: string; budget_rub: string; test_budget_rub: string; version: number; enabled: boolean; rights_verified: boolean; key_configured: boolean; webhook_configured: boolean;
  business_ids: string[]; idempotency_hours: number; unit_eur: string; eur_rub: string; fx_source: string;
  fx_valid_until: string; extra_rub: string; markup: string; rub_per_credit: string;
  daily_limit: number; monthly_limit: number; parallel_limit: number; budget_eur: string; test_budget_eur: string;
};
type Statistics = {
  groups: { status: string; billing_status: string; count: number; estimated_rub: string; stalled: number; needs_attention: number }[];
  attention: { id: string; business_id: string; status: string; error_code: string; credits: number }[];
};
const priceFields = [
  { key: 'speechkit_rub_per_million', label: 'SpeechKit TTS v1, ₽ за миллион символов' },
  { key: 'speechkit_price_source', label: 'Источник тарифа SpeechKit' },
  { key: 'speechkit_price_valid_until', label: 'Тариф проверен до (ISO, с часовым поясом)' },
  { key: 'extra_rub', label: 'Учтённая себестоимость сборки, ₽ на заказ' },
  { key: 'rub_per_credit', label: 'Расчётный эквивалент кредита, ₽' },
];
const limitFields = [
  { key: 'daily_limit', label: 'Заказов в сутки на бизнес' }, { key: 'monthly_limit', label: 'Заказов в месяц на бизнес' },
  { key: 'parallel_limit', label: 'Одновременно на бизнес' }, { key: 'budget_rub', label: 'Общий бюджет, ₽' },
  { key: 'test_budget_rub', label: 'Отдельный бюджет тестов, ₽' },
];

export function VideoSettings() {
  const [data, setData] = useState<Settings | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [stats, setStats] = useState<Statistics | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    void videoRequest('/settings', undefined, controller.signal).then(body => { setData(body); setError(''); })
      .catch(caught => { if (!controller.signal.aborted) setError(caught.message); });
    void videoRequest('/statistics',undefined,controller.signal).then(setStats)
      .catch(caught => { if (!controller.signal.aborted) setError(caught.message); });
    return () => controller.abort();
  }, [reload]);
  const initial: Record<string, string | number | boolean | string[]> = data ? { ...data } : {};
  return <main className="mx-auto max-w-3xl space-y-5 pb-10">
    <Link to="/dashboard/settings" className="underline">Все настройки</Link>
    <h1 className="text-2xl font-semibold">Видеогенерация</h1>
    <p className="text-muted-foreground">Настройки администратора LocalOS. Сохранение не запускает генерацию. Платный доступ дополнительно закрыт серверным переключателем.</p>
    {error && <div role="alert"><p className="text-destructive">{error}</p><Button variant="outline" onClick={() => setReload(v => v + 1)}>Обновить настройки</Button></div>}
    {message && <p role="status">{message}</p>}
    {data && <form key={data.version} className="space-y-5" onSubmit={async event => {
      event.preventDefault(); const fields = new FormData(event.currentTarget);
      const payload = {
        version: data.version, enabled: fields.has('enabled'), rights_verified: fields.has('rights_verified'),
        business_ids: String(fields.get('business_ids') || '').split(',').map(v => v.trim()).filter(Boolean),
        ...Object.fromEntries(priceFields.map(f => [f.key, String(fields.get(f.key) || '')])),
        ...Object.fromEntries(limitFields.map(f => [f.key, f.key.endsWith('limit') ? Number(fields.get(f.key)) : String(fields.get(f.key) || '')])),
      };
      setBusy(true); setError(''); setMessage('');
      try { setData(await videoRequest('/settings', payload, undefined, 'PUT')); setMessage('Настройки сохранены. Генерация не запускалась.'); }
      catch (caught) { setError(caught instanceof Error ? caught.message : 'Не удалось сохранить настройки'); }
      finally { setBusy(false); }
    }}>
      <fieldset className="space-y-3 rounded-lg border bg-card p-4"><legend className="font-semibold">Доступ и фотографии</legend>
        <label className="flex gap-2"><input type="checkbox" name="enabled" defaultChecked={data.enabled} />Разрешить новые заказы для кабинетов пилота</label>
        <label className="flex gap-2"><input type="checkbox" name="rights_verified" defaultChecked={data.rights_verified} />Проверены права использования фотографий в роликах</label>
        <label className="block">ID кабинетов пилота через запятую<Input name="business_ids" defaultValue={data.business_ids.join(', ')} /></label>
        <p className="text-sm">SpeechKit: {data.speechkit_configured ? 'серверный ключ настроен' : 'серверный ключ не настроен'}. Используется существующее подключение Оператора. Неизвестный результат TTS не повторяется автоматически.</p>
      </fieldset>
      <fieldset className="space-y-3 rounded-lg border bg-card p-4"><legend className="font-semibold">Расчёт стоимости · наценка ×10 один раз</legend>
        {priceFields.map(f => <label key={f.key} className="block">{f.label}<Input name={f.key} defaultValue={String(initial[f.key] ?? '')} /></label>)}
      </fieldset>
      <fieldset className="space-y-3 rounded-lg border bg-card p-4"><legend className="font-semibold">Лимиты</legend>
        {limitFields.map(f => <label key={f.key} className="block">{f.label}<Input name={f.key} defaultValue={String(initial[f.key] ?? '')} /></label>)}
        <p className="text-sm text-muted-foreground">Бюджет учитывает оценку SpeechKit и сборки для подтверждённых заказов. Клиентские и тестовые заказы учитываются отдельно; Vaideo не вызывается.</p>
      </fieldset>
      <p className="text-sm text-muted-foreground">Текст сцен задаёт пользователь. Правила и источники фиксируются в заказе; предпромпты не переписывают утверждённую озвучку.</p>
      <Button type="submit" disabled={busy}>{busy ? 'Сохраняем…' : 'Сохранить настройки'}</Button>
    </form>}
    {stats && <section className="space-y-3 rounded-lg border bg-card p-4">
      <h2 className="font-semibold">Расходы и незавершённые заказы</h2>
      <p className="text-sm text-muted-foreground">Оценки внешних расходов включают подтверждённые заказы. Расходы SpeechKit проверяются по числу символов и детализации аккаунта.</p>
      {stats.groups.map(group => <p key={`${group.status}:${group.billing_status}`} className="break-words text-sm">
        {group.status} · {group.billing_status}: {group.count} · оценка {group.estimated_rub} ₽ · более 30 минут: {group.stalled} · более суток: {group.needs_attention}
      </p>)}
      {!stats.attention.length && <p>Зависших заказов нет.</p>}
      {stats.attention.map(order => <form key={order.id} className="space-y-3 border-t pt-3" onSubmit={async event => {
        event.preventDefault(); const values = new FormData(event.currentTarget);
        setBusy(true); setError('');
        try {
          await videoRequest(`/${order.id}/resolve-failure`, { business_id: order.business_id, confirm_no_deliverable: values.has('checked'), reason: String(values.get('reason') || '') });
          setReload(v => v + 1); setMessage('Заказ закрыт с освобождением резерва. Новая генерация не запускалась.');
        } catch (caught) { setError(caught instanceof Error ? caught.message : 'Не удалось закрыть заказ'); }
        finally { setBusy(false); }
      }}>
        <p className="break-all text-sm">Заказ {order.id} · бизнес {order.business_id} · {order.credits} кредитов · {order.error_code}</p>
        <p className="text-sm text-muted-foreground">Сначала проверьте внешний заказ и доступность результата. Закрытие останавливает повторы и освобождает клиентский резерв.</p>
        <label className="flex gap-2"><input name="checked" type="checkbox" required />Подтверждаю, что доставляемого результата нет</label>
        <label className="block">Причина решения<Input name="reason" required maxLength={200} /></label>
        <Button type="submit" variant="outline" disabled={busy}>Закрыть как неуспешный и освободить резерв</Button>
      </form>)}
    </section>}
  </main>;
}
