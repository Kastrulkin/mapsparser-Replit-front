import type { Language } from '@/i18n/LanguageContext.logic';
import { browserBearerToken } from '@/lib/browserSessionFetch';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FileSpreadsheet, History, Upload } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DashboardSection } from '@/components/dashboard/DashboardPrimitives';
import { cn } from '@/lib/utils';

type FinanceImportPanelProps = {
  currentBusinessId?: string | null;
  language?: Language;
  onImported?: () => void;
};

type ImportPreview = {
  rows_total: number;
  valid_rows: number;
  failed_rows: number;
  mapping: Record<string, string>;
  mapping_details?: MappingDetail[];
  needs_mapping_confirmation?: boolean;
  unmapped_headers?: string[];
  source_headers?: string[];
  preview: Array<Record<string, unknown>>;
  errors: Array<{ row: number; errors: string[] }>;
};

type MappingDetail = {
  target: string;
  source: string;
  confidence: number;
  method: 'header' | 'values' | 'manual' | string;
};

type ImportTemplateInfo = {
  label: string;
  description: string;
};

type ImportBatch = {
  id: string;
  status: string;
  file_name: string;
  rows_total: number;
  rows_imported: number;
  rows_skipped: number;
  rows_failed: number;
  created_at: string;
};

export const FinanceImportPanel: React.FC<FinanceImportPanelProps> = ({ currentBusinessId, language = 'ru', onImported }) => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [templates, setTemplates] = useState<Record<string, ImportTemplateInfo>>({});
  const [templateProfile, setTemplateProfile] = useState('manual');
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [mappingDirty, setMappingDirty] = useState(false);
  const [mappingConfirmed, setMappingConfirmed] = useState(false);
  const [imports, setImports] = useState<ImportBatch[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scopeVersionRef = useRef(0);

  const token = browserBearerToken();

  const loadImports = useCallback(async () => {
    const businessId = currentBusinessId;
    const scopeVersion = scopeVersionRef.current;
    if (!businessId) return;
    try {
      const response = await fetch(`/api/finance/imports?business_id=${businessId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (scopeVersion === scopeVersionRef.current && data.success) setImports(data.imports || []);
    } catch (error) {
      if (scopeVersion === scopeVersionRef.current) setMessage('Не удалось загрузить историю импорта');
    }
  }, [currentBusinessId, token]);

  const loadTemplates = useCallback(async () => {
    try {
      const response = await fetch('/api/finance/import-templates');
      const data = await response.json();
      if (data.success) setTemplates(data.templates || {});
    } catch (error) {
      setMessage('Не удалось загрузить шаблоны импорта');
    }
  }, []);

  useEffect(() => {
    scopeVersionRef.current += 1;
    if (fileInputRef.current) fileInputRef.current.value = '';
    setFile(null);
    setPreview(null);
    setMapping({});
    setMappingDirty(false);
    setMappingConfirmed(false);
    setImports([]);
    setLoading(false);
    setMessage(null);
  }, [currentBusinessId]);

  useEffect(() => {
    loadImports();
    loadTemplates();
  }, [loadImports, loadTemplates]);

  const buildFormData = (selectedFile = file, businessId = currentBusinessId, selectedMapping = mapping) => {
    const formData = new FormData();
    if (selectedFile) formData.append('file', selectedFile);
    if (businessId) formData.append('business_id', businessId);
    formData.append('mapping', JSON.stringify(selectedMapping));
    return formData;
  };

  const runPreview = async () => {
    if (!file || !currentBusinessId) return;
    const selectedFile = file;
    const businessId = currentBusinessId;
    const selectedMapping = mapping;
    const scopeVersion = scopeVersionRef.current;
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/finance/import-preview?business_id=${businessId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: buildFormData(selectedFile, businessId, selectedMapping),
      });
      const data = await response.json();
      if (scopeVersion !== scopeVersionRef.current) return;
      if (!data.success) {
        setMessage(data.error || 'Не удалось прочитать файл');
        return;
      }
      setPreview(data);
      setMapping(data.mapping || {});
      setMappingDirty(false);
      setMappingConfirmed(!data.needs_mapping_confirmation);
      const recognizedCount = Object.keys(data.mapping || {}).length;
      setMessage(`LocalOS распознал ${recognizedCount} колонок. Готово к импорту: ${data.valid_rows}. Ошибок: ${data.failed_rows}.`);
    } catch (error) {
      if (scopeVersion === scopeVersionRef.current) setMessage('Ошибка соединения с сервером');
    } finally {
      if (scopeVersion === scopeVersionRef.current) setLoading(false);
    }
  };

  const runImport = async () => {
    if (!file || !currentBusinessId) return;
    if (!preview) {
      setMessage('Сначала проверьте файл: LocalOS покажет preview, ошибки и дубли.');
      return;
    }
    if (mappingDirty) {
      setMessage('Вы изменили сопоставление колонок. Сначала снова нажмите «Проверить файл».');
      return;
    }
    if (!mappingConfirmed) {
      setMessage('Проверьте неоднозначные колонки и подтвердите сопоставление.');
      return;
    }
    if (preview.valid_rows <= 0) {
      setMessage('В файле нет строк, готовых к импорту. Исправьте ошибки и проверьте файл ещё раз.');
      return;
    }
    const selectedFile = file;
    const businessId = currentBusinessId;
    const selectedMapping = mapping;
    const scopeVersion = scopeVersionRef.current;
    setLoading(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/finance/import-file?business_id=${businessId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: buildFormData(selectedFile, businessId, selectedMapping),
      });
      const data = await response.json();
      if (scopeVersion !== scopeVersionRef.current) return;
      if (!data.success) {
        setMessage(data.error || 'Не удалось импортировать файл');
        return;
      }
      setMessage(`Импортировано: ${data.rows_imported}. Пропущено дублей: ${data.rows_skipped}. Ошибок: ${data.rows_failed}.`);
      setPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFile(null);
      setMappingDirty(false);
      setMappingConfirmed(false);
      await loadImports();
      if (scopeVersion === scopeVersionRef.current && onImported) onImported();
    } catch (error) {
      if (scopeVersion === scopeVersionRef.current) setMessage('Ошибка соединения с сервером');
    } finally {
      if (scopeVersion === scopeVersionRef.current) setLoading(false);
    }
  };

  return (
    <DashboardSection
      title="Импорт финансовых данных"
      description="Загрузите выгрузку из любой CRM. LocalOS попробует распознать структуру файла и попросит подтвердить только неоднозначные колонки."
      actions={
        <Button variant="outline" className="gap-2" onClick={() => window.open(`/api/finance/import-template?${new URLSearchParams({ profile: templateProfile, lang: language })}`, '_blank')}>
          <Download className="h-4 w-4" />
          Скачать шаблон
        </Button>
      }
    >
      <div className="grid min-w-0 gap-5 xl:grid-cols-[1fr_0.9fr]">
        <Card className="min-w-0 border-slate-200/80 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileSpreadsheet className="h-4 w-4 text-slate-500" />
              Файл
            </CardTitle>
          </CardHeader>
          <CardContent className="min-w-0 space-y-4">
            <div className="space-y-2">
              <Label>Тип шаблона</Label>
              <Select value={templateProfile} onValueChange={setTemplateProfile}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(templates).map(([key, value]) => (
                    <SelectItem key={key} value={key}>{value.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {templates[templateProfile]?.description ? (
                <div className="text-sm text-slate-500">{templates[templateProfile].description}</div>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label>CSV, TSV или XLSX</Label>
              <Input
                ref={fileInputRef}
                type="file"
                aria-label="Файл из CRM"
                className="min-w-0 w-full"
                accept=".csv,.tsv,.txt,.xlsx,.xls,text/csv,text/tab-separated-values,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={(event) => {
                  const selected = event.target.files && event.target.files.length > 0 ? event.target.files[0] : null;
                  setFile(selected);
                  setPreview(null);
                  setMapping({});
                  setMappingDirty(false);
                  setMappingConfirmed(false);
                  setMessage(null);
                }}
              />
              {file ? (
                <div className="text-sm text-slate-500">
                  Выбран файл: {file.name} · {Math.max(Math.round(file.size / 1024), 1)} КБ
                </div>
              ) : (
                <div className="text-sm text-slate-500">
                  Если названия колонок незнакомы, после проверки файла их можно сопоставить вручную.
                </div>
              )}
            </div>

            <div className="grid gap-2 text-sm sm:grid-cols-3">
              <ImportStep active={Boolean(file)} label="1. Файл выбран" />
              <ImportStep active={Boolean(preview) && !mappingDirty} label="2. Preview проверен" />
              <ImportStep active={Boolean(preview) && !mappingDirty && mappingConfirmed && preview.valid_rows > 0} label="3. Можно импортировать" />
            </div>

            {message ? (
              <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700 ring-1 ring-slate-200">
                {message}
              </div>
            ) : null}

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Button variant="outline" onClick={runPreview} disabled={!file || loading || !currentBusinessId} className="min-h-11 w-full gap-2 transition-transform active:scale-[0.96] sm:w-auto">
                <FileSpreadsheet className="h-4 w-4" />
                Проверить файл
              </Button>
              <Button
                onClick={runImport}
                disabled={!file || loading || !currentBusinessId || !preview || mappingDirty || !mappingConfirmed || preview.valid_rows <= 0}
                className="min-h-11 w-full gap-2 transition-transform active:scale-[0.96] sm:w-auto"
              >
                <Upload className="h-4 w-4" />
                Импортировать проверенные строки
              </Button>
            </div>

            {preview ? (
              <div className="space-y-4">
                <div className="grid gap-2 sm:grid-cols-3">
                  <MiniStat label="Строк" value={preview.rows_total} />
                  <MiniStat label="Готово" value={preview.valid_rows} tone="green" />
                  <MiniStat label="Ошибки" value={preview.failed_rows} tone={preview.failed_rows > 0 ? 'red' : 'default'} />
                </div>
                {mappingDirty ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    Сопоставление изменено. Повторно проверьте файл перед импортом, чтобы не записать строки не в те поля.
                  </div>
                ) : null}
                {preview.needs_mapping_confirmation && !mappingConfirmed && !mappingDirty ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                    <div className="font-semibold">Нужна быстрая проверка</div>
                    <p className="mt-1 text-pretty leading-6 text-amber-900">
                      Некоторые колонки определены по значениям, а не по названию. Проверьте их ниже или поправьте.
                    </p>
                    <Button type="button" variant="outline" className="mt-3 min-h-11" onClick={() => setMappingConfirmed(true)}>
                      Всё верно, подтвердить
                    </Button>
                  </div>
                ) : null}
                <MappingEditor
                  mapping={mapping}
                  details={preview.mapping_details || []}
                  unmappedHeaders={preview.unmapped_headers || []}
                  onChange={(nextMapping) => {
                    setMapping(nextMapping);
                    setMappingDirty(true);
                    setMappingConfirmed(false);
                  }}
                />
                <PreviewTable rows={preview.preview} />
                {preview.errors.length > 0 ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    <div className="font-semibold">Первые ошибки</div>
                    <div className="mt-2 space-y-1">
                      {preview.errors.slice(0, 5).map((item) => (
                        <div key={item.row}>Строка {item.row}: {(item.errors || []).join(', ')}</div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="min-w-0 border-slate-200/80 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <History className="h-4 w-4 text-slate-500" />
              История импортов
            </CardTitle>
          </CardHeader>
          <CardContent>
            {imports.length > 0 ? (
              <div className="space-y-3">
                {imports.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-slate-200 p-4 text-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium text-slate-950">{item.file_name || 'Файл'}</div>
                        <div className="mt-1 text-slate-500">{item.created_at || ''}</div>
                      </div>
                      <span className={cn('rounded-full px-2.5 py-1 text-xs font-medium', item.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')}>
                        {item.status}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-slate-600">
                      <div>Всего: {item.rows_total}</div>
                      <div>ОК: {item.rows_imported}</div>
                      <div>Дубли: {item.rows_skipped}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                Истории импорта пока нет.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardSection>
  );
};

const MiniStat: React.FC<{ label: string; value: number; tone?: 'default' | 'green' | 'red' }> = ({ label, value, tone = 'default' }) => (
  <div className={cn('rounded-2xl border px-4 py-3', tone === 'green' ? 'border-emerald-200 bg-emerald-50' : tone === 'red' ? 'border-rose-200 bg-rose-50' : 'border-slate-200 bg-white')}>
    <div className="text-xs uppercase tracking-[0.12em] text-slate-500">{label}</div>
    <div className="mt-1 text-xl font-semibold text-slate-950">{value}</div>
  </div>
);

const ImportStep: React.FC<{ active: boolean; label: string }> = ({ active, label }) => (
  <div className={cn(
    'rounded-xl border px-3 py-2',
    active ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-slate-50 text-slate-500',
  )}>
    <span className={cn('mr-2 inline-block h-2 w-2 rounded-full', active ? 'bg-emerald-500' : 'bg-slate-300')} />
    {label}
  </div>
);

const mappingLabels: Record<string, string> = {
  record_type: 'Тип строки',
  date: 'Дата',
  type: 'Доход/расход',
  category: 'Категория',
  amount: 'Сумма',
  service_name: 'Услуга',
  staff_name: 'Мастер',
  workplace_name: 'Рабочее место',
  revenue: 'Выручка',
  visits_count: 'Визиты',
  avg_price: 'Средняя цена',
  duration_minutes: 'Длительность',
  material_cost: 'Материалы',
  staff_payout: 'Выплата мастеру',
  booked_hours: 'Занято часов',
  available_hours: 'Доступно часов',
  no_show_count: 'No-show',
  rebooking_count: 'Повторная запись',
  gross_profit: 'Валовая прибыль',
  external_id: 'Внешний ID',
};

const MappingEditor: React.FC<{
  mapping: Record<string, string>;
  details: MappingDetail[];
  unmappedHeaders: string[];
  onChange: (mapping: Record<string, string>) => void;
}> = ({ mapping, details, unmappedHeaders, onChange }) => {
  const entries = Object.entries(mapping);
  if (entries.length === 0) return null;
  const detailByTarget = new Map(details.map((detail) => [detail.target, detail]));
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="font-semibold text-slate-950">Сопоставление колонок</div>
      <div className="mt-1 text-sm text-slate-500">
        Если LocalOS неверно понял колонку, поправьте название вручную и снова проверьте файл.
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {entries.map(([field, source]) => (
          <div key={field} className="space-y-2">
            <div className="flex min-h-6 items-center justify-between gap-2">
              <Label>{mappingLabels[field] || field}</Label>
              {detailByTarget.get(field)?.confidence !== undefined ? (
                <span className={cn(
                  'rounded-full px-2 py-1 text-[10px] font-medium tabular-nums',
                  (detailByTarget.get(field)?.confidence || 0) >= 0.85
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-800',
                )}>
                  {(detailByTarget.get(field)?.confidence || 0) >= 0.85 ? 'Уверенно' : 'Проверьте'}
                </span>
              ) : null}
            </div>
            <Input
              value={source}
              onChange={(event) => onChange({ ...mapping, [field]: event.target.value })}
            />
          </div>
        ))}
      </div>
      {unmappedHeaders.length > 0 ? (
        <div className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">
          <span className="font-medium text-slate-800">Не используются:</span> {unmappedHeaders.join(', ')}. Это нормально, если эти колонки не нужны для финансового отчёта.
        </div>
      ) : null}
    </div>
  );
};

const PreviewTable: React.FC<{ rows: Array<Record<string, unknown>> }> = ({ rows }) => {
  if (rows.length === 0) return null;
  const columns = Object.keys(rows[0]).slice(0, 7);
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200">
      <table className="w-full text-xs">
        <thead className="bg-slate-50 text-left text-slate-500">
          <tr>
            {columns.map((column) => <th key={column} className="px-3 py-2 font-medium">{column}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.slice(0, 5).map((row, index) => (
            <tr key={index}>
              {columns.map((column) => (
                <td key={column} className="px-3 py-2 text-slate-700">{String(row[column] ?? '')}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default FinanceImportPanel;
