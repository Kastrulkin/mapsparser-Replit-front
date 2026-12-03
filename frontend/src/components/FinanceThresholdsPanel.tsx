import type { Language } from '@/i18n/LanguageContext.logic';
import { financeDesktopThresholdCopy } from '@/i18n/financeDesktopThresholdCopy';
import { financeThresholdCopy, financeThresholdMetricLabel } from '@/i18n/financeThresholdCopy';
import { getFinanceWorkspaceCopy } from '@/i18n/financeWorkspaceCopy';
import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';
import { browserBearerToken } from '@/lib/browserSessionFetch';
import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { RefreshCw, RotateCcw, Save, SlidersHorizontal } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DashboardSection } from '@/components/dashboard/DashboardPrimitives';
import { cn } from '@/lib/utils';

type ThresholdValue = number | string | null | undefined;

type FinanceThreshold = {
  metric_key?: string;
  label?: string;
  unit?: string;
  profile?: string;
  source?: string;
  green_min?: ThresholdValue;
  green_max?: ThresholdValue;
  yellow_min?: ThresholdValue;
  yellow_max?: ThresholdValue;
  red_rule?: string;
};

type FinanceThresholdsPanelProps = {
  currentBusinessId?: string | null;
  language?: Language;
  onChanged?: () => void;
};

const metricOrder = [
  'operating_margin',
  'gross_margin',
  'workplace_occupancy',
  'revenue_per_workplace_hour',
  'gross_profit_per_workplace_hour',
  'rebooking_rate',
  'no_show_rate',
  'low_margin_services_share',
  'payroll_share',
  'material_share',
];

const numOrNull = (value: string) => {
  if (value.trim() === '') return null;
  return Number(value);
};

const inputValue = (value: ThresholdValue) => {
  if (value === null || value === undefined) return '';
  return String(value);
};

const unitLabel = (unit?: string) => {
  if (unit === 'RUB') return '₽';
  return unit || '';
};

const sourceTone = (source?: string) => (
  source === 'custom'
    ? 'bg-sky-50 text-sky-700 ring-sky-200'
    : 'bg-slate-50 text-slate-600 ring-slate-200'
);

export const FinanceThresholdsPanel: React.FC<FinanceThresholdsPanelProps> = ({ currentBusinessId, language = 'ru', onChanged }) => {
  const [title, count, customized, custom, standard, greenMin, greenMax, yellowMin, yellowMax,
    , reset, savingLabel, save, saved, resetDone, loadError, saveError, resetError] = financeThresholdCopy[language];
  const [description, configure, selectBusiness, status, loadingLabel, ready, dialogHint,
    connectionError] = financeDesktopThresholdCopy[language];
  const { refresh, noData } = getFinanceWorkspaceCopy(language);
  const number = localizedNumberFormat(language);
  const [thresholds, setThresholds] = useState<Record<string, FinanceThreshold>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const orderedKeys = useMemo(() => {
    const existing = Object.keys(thresholds);
    const known = metricOrder.filter((key) => existing.includes(key));
    const extra = existing.filter((key) => !metricOrder.includes(key)).sort();
    return [...known, ...extra];
  }, [thresholds]);

  const loadThresholds = useCallback(async () => {
    if (!currentBusinessId) return;
    setLoading(true);
    setMessage(null);
    try {
      const token = browserBearerToken();
      const response = await fetch(`/api/finance/thresholds?business_id=${currentBusinessId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!data.success) {
        setMessage(language === 'ru' && data.error ? data.error : loadError);
        return;
      }
      setThresholds(data.thresholds || {});
    } catch (error) {
      setMessage(connectionError);
    } finally {
      setLoading(false);
    }
  }, [currentBusinessId, language, loadError, connectionError]);

  useEffect(() => {
    loadThresholds();
  }, [loadThresholds]);

  const updateThreshold = (metricKey: string, field: keyof FinanceThreshold, value: ThresholdValue) => {
    setThresholds((current) => ({
      ...current,
      [metricKey]: {
        ...(current[metricKey] || {}),
        metric_key: metricKey,
        [field]: value,
      },
    }));
  };

  const saveThresholds = async () => {
    if (!currentBusinessId) return;
    setSaving(true);
    setMessage(null);
    try {
      const token = browserBearerToken();
      const payload = {
        business_id: currentBusinessId,
        thresholds: orderedKeys.map((metricKey) => ({
          ...thresholds[metricKey],
          metric_key: metricKey,
        })),
      };
      const response = await fetch('/api/finance/thresholds', {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!data.success) {
        setMessage(language === 'ru' && data.error ? data.error : saveError);
        return;
      }
      setThresholds(data.thresholds || {});
      setMessage(saved);
      onChanged?.();
    } catch (error) {
      setMessage(connectionError);
    } finally {
      setSaving(false);
    }
  };

  const resetThresholds = async () => {
    if (!currentBusinessId) return;
    setSaving(true);
    setMessage(null);
    try {
      const token = browserBearerToken();
      const response = await fetch('/api/finance/thresholds/reset', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ business_id: currentBusinessId }),
      });
      const data = await response.json();
      if (!data.success) {
        setMessage(language === 'ru' && data.error ? data.error : resetError);
        return;
      }
      setThresholds(data.thresholds || {});
      setMessage(resetDone);
      onChanged?.();
    } catch (error) {
      setMessage(connectionError);
    } finally {
      setSaving(false);
    }
  };

  const customCount = orderedKeys.filter((metricKey) => thresholds[metricKey]?.source === 'custom').length;

  return (
    <>
      <DashboardSection
        title={title}
        description={description}
        actions={
          <Button onClick={() => setOpen(true)} disabled={!currentBusinessId} className="gap-2">
            <SlidersHorizontal className="h-4 w-4" />
            {configure}
          </Button>
        }
      >
        {!currentBusinessId ? (
          <div className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
            {selectBusiness}
          </div>
        ) : (
          <div className="grid gap-3 text-sm text-slate-700 md:grid-cols-3">
            <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
              <div className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">{count}</div>
              <div className="mt-2 text-2xl font-semibold text-slate-950">{orderedKeys.length ? number.format(orderedKeys.length) : noData}</div>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
              <div className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">{customized}</div>
              <div className="mt-2 text-2xl font-semibold text-slate-950">{number.format(customCount)}</div>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
              <div className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">{status}</div>
              <div className="mt-2 text-sm font-medium text-slate-950">
                {loading ? loadingLabel : ready}
              </div>
            </div>
          </div>
        )}
      </DashboardSection>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[88vh] max-w-5xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              {dialogHint}
            </DialogDescription>
          </DialogHeader>

          {message ? (
            <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700 ring-1 ring-slate-200">
              {message}
            </div>
          ) : null}

          <div className="grid gap-4 lg:grid-cols-2">
            {orderedKeys.map((metricKey) => {
              const threshold = thresholds[metricKey] || {};
              return (
                <Card key={metricKey} className="border-slate-200/80 shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-start justify-between gap-3 text-base">
                      <span className="flex items-center gap-2">
                        <SlidersHorizontal className="h-4 w-4 text-slate-500" />
                        {financeThresholdMetricLabel(language, metricKey, threshold.label)}
                      </span>
                      <span className={cn('rounded-full px-2.5 py-1 text-xs font-medium ring-1', sourceTone(threshold.source))}>
                        {threshold.source === 'custom' ? custom : standard}
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-3 md:grid-cols-2">
                      <ThresholdField
                        label={[greenMin, unitLabel(threshold.unit)].filter(Boolean).join(" · ")}
                        value={threshold.green_min}
                        onChange={(value) => updateThreshold(metricKey, 'green_min', numOrNull(value))}
                      />
                      <ThresholdField
                        label={[greenMax, unitLabel(threshold.unit)].filter(Boolean).join(" · ")}
                        value={threshold.green_max}
                        onChange={(value) => updateThreshold(metricKey, 'green_max', numOrNull(value))}
                      />
                      <ThresholdField
                        label={[yellowMin, unitLabel(threshold.unit)].filter(Boolean).join(" · ")}
                        value={threshold.yellow_min}
                        onChange={(value) => updateThreshold(metricKey, 'yellow_min', numOrNull(value))}
                      />
                      <ThresholdField
                        label={[yellowMax, unitLabel(threshold.unit)].filter(Boolean).join(" · ")}
                        value={threshold.yellow_max}
                        onChange={(value) => updateThreshold(metricKey, 'yellow_max', numOrNull(value))}
                      />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <DialogFooter className="gap-2 sm:space-x-0">
            <Button variant="outline" onClick={loadThresholds} disabled={loading || !currentBusinessId} className="gap-2">
              <RefreshCw className={cn('h-4 w-4', loading ? 'animate-spin' : '')} />
              {refresh}
            </Button>
            <Button variant="outline" onClick={resetThresholds} disabled={saving || !currentBusinessId} className="gap-2">
              <RotateCcw className="h-4 w-4" />
              {reset}
            </Button>
            <Button onClick={saveThresholds} disabled={saving || !currentBusinessId} className="gap-2">
              <Save className="h-4 w-4" />
              {saving ? savingLabel : save}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

const ThresholdField: React.FC<{
  label: string;
  value: ThresholdValue;
  onChange: (value: string) => void;
}> = ({ label, value, onChange }) => {
  const id = useId();
  return <div className="space-y-2">
    <Label htmlFor={id}>{label}</Label>
    <Input
      id={id}
      type="number"
      value={inputValue(value)}
      onChange={(event) => onChange(event.target.value)}
    />
  </div>;
};

export default FinanceThresholdsPanel;
