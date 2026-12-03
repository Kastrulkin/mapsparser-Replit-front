import { financeImportRowErrors } from '@/i18n/financeImportRowErrors';
import { financeDesktopImportCopy } from '@/i18n/financeDesktopImportCopy';
import { financeImportDisplay } from '@/i18n/miniAppFinanceImportFields';
import { financeImportPreviewCopy, financeImportResultCopy, financeImportSectionsCopy, miniAppFinanceImportCopy } from '@/i18n/miniAppFinanceImportCopy';
import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';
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
  const display = financeImportDisplay(language);
  const number = localizedNumberFormat(language, { maximumFractionDigits: 2 });
  const date = new Intl.DateTimeFormat(language, { dateStyle: 'medium', calendar: 'gregory', timeZone: 'UTC' });
  const [, , , title, fileIntro, templateType, download] = miniAppFinanceImportCopy[language];
  const [inspect, , , rowsTotal, rowsValid, rowsErrors] = financeImportPreviewCopy[language];
  const [historyError, previewError, importError, , totals] = financeImportResultCopy[language];
  const [, , , history, unnamedImport] = financeImportSectionsCopy[language];
  const [description, fileLabel, crmFile, selectedFileLabel, mappingHint, stepFile, stepPreview,
    stepReady, importRows, mappingChanged, confirmTitle, confirmHint, confirm, firstErrors, rowLabel,
    noHistory, templatesError, networkError, checkFirst, confirmFirst, noValidRows, recognized] = financeDesktopImportCopy[language];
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
      if (scopeVersion === scopeVersionRef.current) setMessage(historyError);
    }
  }, [currentBusinessId, token, historyError]);

  const loadTemplates = useCallback(async () => {
    try {
      const response = await fetch('/api/finance/import-templates');
      const data = await response.json();
      if (data.success) setTemplates(data.templates || {});
    } catch (error) {
      setMessage(templatesError);
    }
  }, [templatesError]);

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
        setMessage(language === 'ru' && data.error ? data.error : previewError);
        return;
      }
      setPreview(data);
      setMapping(data.mapping || {});
      setMappingDirty(false);
      setMappingConfirmed(!data.needs_mapping_confirmation);
      const recognizedCount = Object.keys(data.mapping || {}).length;
      setMessage(recognized.replace('{columns}', number.format(recognizedCount)).replace('{valid}', number.format(data.valid_rows)).replace('{failed}', number.format(data.failed_rows)));
    } catch (error) {
      if (scopeVersion === scopeVersionRef.current) setMessage(networkError);
    } finally {
      if (scopeVersion === scopeVersionRef.current) setLoading(false);
    }
  };

  const runImport = async () => {
    if (!file || !currentBusinessId) return;
    if (!preview) {
      setMessage(checkFirst);
      return;
    }
    if (mappingDirty) {
      setMessage(mappingChanged);
      return;
    }
    if (!mappingConfirmed) {
      setMessage(confirmFirst);
      return;
    }
    if (preview.valid_rows <= 0) {
      setMessage(noValidRows);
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
        setMessage(language === 'ru' && data.error ? data.error : importError);
        return;
      }
      setMessage(totals.replace('{imported}', number.format(data.rows_imported)).replace('{skipped}', number.format(data.rows_skipped)).replace('{failed}', number.format(data.rows_failed)));
      setPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFile(null);
      setMappingDirty(false);
      setMappingConfirmed(false);
      await loadImports();
      if (scopeVersion === scopeVersionRef.current && onImported) onImported();
    } catch (error) {
      if (scopeVersion === scopeVersionRef.current) setMessage(networkError);
    } finally {
      if (scopeVersion === scopeVersionRef.current) setLoading(false);
    }
  };

  return (
    <DashboardSection
      title={title}
      description={description}
      actions={
        <Button variant="outline" className="gap-2" onClick={() => window.open(`/api/finance/import-template?${new URLSearchParams({ profile: templateProfile, lang: language })}`, '_blank')}>
          <Download className="h-4 w-4" />
          {download}
        </Button>
      }
    >
      <div className="grid min-w-0 gap-5 xl:grid-cols-[1fr_0.9fr]">
        <Card className="min-w-0 border-slate-200/80 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <FileSpreadsheet className="h-4 w-4 text-slate-500" />
              {fileLabel}
            </CardTitle>
          </CardHeader>
          <CardContent className="min-w-0 space-y-4">
            <div className="space-y-2">
              <Label>{templateType}</Label>
              <Select value={templateProfile} onValueChange={setTemplateProfile}>
                <SelectTrigger aria-label={templateType}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(templates).map(([key, value]) => (
                    <SelectItem key={key} value={key}>{display.templates.get(key) ?? value.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {templates[templateProfile]?.description ? (
                <div className="text-sm text-slate-500">{language === 'ru' ? templates[templateProfile].description : fileIntro}</div>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label>CSV / TSV / XLSX</Label>
              <Input
                ref={fileInputRef}
                type="file"
                aria-label={crmFile}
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
                  {selectedFileLabel} · {file.name} · {localizedNumberFormat(language, { style: 'unit', unit: 'kilobyte', maximumFractionDigits: 0 }).format(Math.max(file.size / 1024, 1))}
                </div>
              ) : (
                <div className="text-sm text-slate-500">
                  {mappingHint}
                </div>
              )}
            </div>

            <div className="grid gap-2 text-sm sm:grid-cols-3">
              <ImportStep active={Boolean(file)} label={stepFile} />
              <ImportStep active={Boolean(preview) && !mappingDirty} label={stepPreview} />
              <ImportStep active={Boolean(preview) && !mappingDirty && mappingConfirmed && preview.valid_rows > 0} label={stepReady} />
            </div>

            {message ? (
              <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700 ring-1 ring-slate-200">
                {message}
              </div>
            ) : null}

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Button variant="outline" onClick={runPreview} disabled={!file || loading || !currentBusinessId} className="min-h-11 w-full gap-2 transition-transform active:scale-[0.96] sm:w-auto">
                <FileSpreadsheet className="h-4 w-4" />
                {language === 'ru' ? 'Проверить файл' : inspect}
              </Button>
              <Button
                onClick={runImport}
                disabled={!file || loading || !currentBusinessId || !preview || mappingDirty || !mappingConfirmed || preview.valid_rows <= 0}
                className="min-h-11 w-full gap-2 transition-transform active:scale-[0.96] sm:w-auto"
              >
                <Upload className="h-4 w-4" />
                {importRows}
              </Button>
            </div>

            {preview ? (
              <div className="space-y-4">
                <div className="grid gap-2 sm:grid-cols-3">
                  <MiniStat label={rowsTotal} value={number.format(preview.rows_total)} />
                  <MiniStat label={rowsValid} value={number.format(preview.valid_rows)} tone="green" />
                  <MiniStat label={rowsErrors} value={number.format(preview.failed_rows)} tone={preview.failed_rows > 0 ? 'red' : 'default'} />
                </div>
                {mappingDirty ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    {mappingChanged}
                  </div>
                ) : null}
                {preview.needs_mapping_confirmation && !mappingConfirmed && !mappingDirty ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                    <div className="font-semibold">{confirmTitle}</div>
                    <p className="mt-1 text-pretty leading-6 text-amber-900">
                      {confirmHint}
                    </p>
                    <Button type="button" variant="outline" className="mt-3 min-h-11" onClick={() => setMappingConfirmed(true)}>
                      {confirm}
                    </Button>
                  </div>
                ) : null}
                <MappingEditor
                  language={language}
                  mapping={mapping}
                  details={preview.mapping_details || []}
                  unmappedHeaders={preview.unmapped_headers || []}
                  onChange={(nextMapping) => {
                    setMapping(nextMapping);
                    setMappingDirty(true);
                    setMappingConfirmed(false);
                  }}
                />
                <PreviewTable rows={preview.preview} language={language} />
                {preview.errors.length > 0 ? (
                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    <div className="font-semibold">{firstErrors}</div>
                    <div className="mt-2 space-y-1">
                      {preview.errors.slice(0, 5).map((item) => (
                        <div key={item.row}>{rowLabel} {number.format(item.row)}: {financeImportRowErrors(language, item.errors).join(' ')}</div>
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
              {history}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {imports.length > 0 ? (
              <div className="space-y-3">
                {imports.map((item) => (
                  <div key={item.id} className="rounded-2xl border border-slate-200 p-4 text-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium text-slate-950">{item.file_name || unnamedImport}</div>
                        <div className="mt-1 text-slate-500">{Number.isFinite(Date.parse(item.created_at)) ? date.format(Date.parse(item.created_at)) : '—'}</div>
                      </div>
                      <span className={cn('rounded-full px-2.5 py-1 text-xs font-medium', item.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')}>
                        {display.statuses.get(item.status) ?? item.status}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-slate-600">
                      <div>{rowsTotal} · {number.format(item.rows_total)}</div>
                      <div>{rowsValid} · {number.format(item.rows_imported)}</div>
                      <div>{totals.replace('{imported}', number.format(item.rows_imported)).replace('{skipped}', number.format(item.rows_skipped)).replace('{failed}', number.format(item.rows_failed))}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                {noHistory}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardSection>
  );
};

const MiniStat: React.FC<{ label: string; value: string; tone?: 'default' | 'green' | 'red' }> = ({ label, value, tone = 'default' }) => (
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

const MappingEditor: React.FC<{
  language: Language;
  mapping: Record<string, string>;
  details: MappingDetail[];
  unmappedHeaders: string[];
  onChange: (mapping: Record<string, string>) => void;
}> = ({ language, mapping, details, unmappedHeaders, onChange }) => {
  const [, , , , , , columnMapping] = financeImportPreviewCopy[language];
  const [, , , , , , , , , , , , , , , , , , , , , , mappingHelp, confident, check, unused, unusedHint] = financeDesktopImportCopy[language];
  const { fields } = financeImportDisplay(language);
  const entries = Object.entries(mapping);
  if (entries.length === 0) return null;
  const detailByTarget = new Map(details.map((detail) => [detail.target, detail]));
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="font-semibold text-slate-950">{columnMapping}</div>
      <div className="mt-1 text-sm text-slate-500">
        {mappingHelp}
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {entries.map(([field, source]) => (
          <div key={field} className="space-y-2">
            <div className="flex min-h-6 items-center justify-between gap-2">
              <Label>{fields.get(field) ?? field}</Label>
              {detailByTarget.get(field)?.confidence !== undefined ? (
                <span className={cn(
                  'rounded-full px-2 py-1 text-[10px] font-medium tabular-nums',
                  (detailByTarget.get(field)?.confidence || 0) >= 0.85
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-50 text-amber-800',
                )}>
                  {(detailByTarget.get(field)?.confidence || 0) >= 0.85 ? confident : check}
                </span>
              ) : null}
            </div>
            <Input
              aria-label={fields.get(field) ?? field}
              value={source}
              onChange={(event) => onChange({ ...mapping, [field]: event.target.value })}
            />
          </div>
        ))}
      </div>
      {unmappedHeaders.length > 0 ? (
        <div className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-600">
          <span className="font-medium text-slate-800">{unused}:</span> {unmappedHeaders.join(', ')}. {unusedHint}
        </div>
      ) : null}
    </div>
  );
};

const PreviewTable: React.FC<{ rows: Array<Record<string, unknown>>; language: Language }> = ({ rows, language }) => {
  const display = financeImportDisplay(language);
  const number = localizedNumberFormat(language, { maximumFractionDigits: 2 });
  const formatCell = (column: string, value: unknown) => {
    const raw = String(value ?? '');
    if (column === 'record_type') return display.recordTypes.get(raw) ?? raw;
    if (column === 'type') return display.transactionTypes.get(raw) ?? raw;
    if (column === 'workplace_type') return display.workplaceTypes.get(raw) ?? raw;
    return typeof value === 'number' && column !== 'external_id' ? number.format(value) : raw;
  };
  if (rows.length === 0) return null;
  const columns = Object.keys(rows[0]).slice(0, 7);
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200">
      <table className="w-full text-xs">
        <thead className="bg-slate-50 text-left text-slate-500">
          <tr>
            {columns.map((column) => <th key={column} className="px-3 py-2 font-medium">{display.fields.get(column) ?? column}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.slice(0, 5).map((row, index) => (
            <tr key={index}>
              {columns.map((column) => (
                <td key={column} className="px-3 py-2 text-slate-700">{formatCell(column, row[column])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default FinanceImportPanel;
