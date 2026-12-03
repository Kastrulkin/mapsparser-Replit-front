import { useLanguage } from "@/i18n/LanguageContext.logic";
import { yclientsConnectCopy, type YclientsCopyKey } from "@/i18n/yclientsConnectCopy";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Loader2,
  LogIn,
  RefreshCw,
  ShieldCheck,
  Store,
} from "lucide-react";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { browserAuthenticationAvailable, browserBearerToken } from "@/lib/browserSessionFetch";

type YclientsAccount = {
  id?: string;
  salon_id?: string;
  display_name?: string;
  is_active?: boolean;
  status?: string;
  activation_status?: string;
  activation_error?: string;
  last_import_at?: string;
  last_import_count?: number;
};

type YclientsServerStatus = {
  has_partner_token?: boolean;
  has_user_token?: boolean;
  has_activation_url?: boolean;
};

type YclientsStatusResponse = {
  success?: boolean;
  error?: string;
  accounts?: YclientsAccount[];
  server?: YclientsServerStatus;
};

type YclientsConnectResponse = YclientsStatusResponse & {
  activation?: {
    activation_status?: string;
    activation_error?: string;
  };
};

type YclientsImportedService = {
  salon_id?: string;
  external_id?: string;
  name?: string;
  price?: string;
  category?: string;
};

type YclientsImportResponse = {
  success?: boolean;
  error?: string;
  imported_count?: number;
  services?: YclientsImportedService[];
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const readStringArray = (params: URLSearchParams, key: string): string[] =>
  params.getAll(key).map((value) => value.trim()).filter(Boolean);

const getSalonIds = (params: URLSearchParams): string[] => {
  const values = [
    ...readStringArray(params, "salon_ids[]"),
    ...readStringArray(params, "salon_ids"),
    ...readStringArray(params, "salon_id"),
    ...readStringArray(params, "company_id"),
  ];
  return values.filter((value, index) => values.indexOf(value) === index);
};

const getAuthToken = () => browserBearerToken() || "";

const getSelectedBusinessId = () =>
  localStorage.getItem("selectedBusinessId") || localStorage.getItem("admin_selected_business_id") || "";

const parseStatusResponse = (payload: unknown): YclientsStatusResponse => {
  if (!isObject(payload)) {
    return {};
  }
  return {
    success: Boolean(payload.success),
    error: typeof payload.error === "string" ? payload.error : undefined,
    accounts: Array.isArray(payload.accounts) ? payload.accounts.filter(isObject) : [],
    server: isObject(payload.server) ? payload.server : undefined,
  };
};

const parseConnectResponse = (payload: unknown): YclientsConnectResponse => {
  const base = parseStatusResponse(payload);
  return {
    ...base,
    activation: isObject(payload) && isObject(payload.activation) ? payload.activation : undefined,
  };
};

const parseImportResponse = (payload: unknown): YclientsImportResponse => {
  if (!isObject(payload)) {
    return {};
  }
  return {
    success: Boolean(payload.success),
    error: typeof payload.error === "string" ? payload.error : undefined,
    imported_count: typeof payload.imported_count === "number" ? payload.imported_count : undefined,
    services: Array.isArray(payload.services) ? payload.services.filter(isObject) : [],
  };
};

const formatDate = (language: string, value?: string) => {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString(language);
};

const serverReadyLabel = (server?: YclientsServerStatus): YclientsCopyKey => {
  if (!server) {
    return "checkingServer";
  }
  if (server.has_partner_token && server.has_user_token) {
    return "tokensReady";
  }
  return "tokensMissing";
};

const activationLabel = (account?: YclientsAccount): YclientsCopyKey => {
  if (!account) {
    return "notSaved";
  }
  if (account.activation_status === "activated") {
    return "activated";
  }
  if (account.activation_status === "pending_configuration") {
    return "activationUrlMissing";
  }
  if (account.activation_status === "failed") {
    return "activationFailed";
  }
  return account.status === "connected" ? "savedInLocalos" : "connectionPending";
};

const YclientsConnect = () => {
  const { language } = useLanguage();
  const copy = yclientsConnectCopy(language);
  const [params] = useSearchParams();
  const salonIds = useMemo(() => getSalonIds(params), [params]);
  const userData = params.get("user_data") || "";
  const userDataSign = params.get("user_data_sign") || "";
  const [token, setToken] = useState("");
  const [businessId, setBusinessId] = useState("");
  const [accounts, setAccounts] = useState<YclientsAccount[]>([]);
  const [server, setServer] = useState<YclientsServerStatus | undefined>();
  const [status, setStatus] = useState<YclientsCopyKey>("ready");
  const [error, setError] = useState<{ key: YclientsCopyKey; detail?: string }>();
  const [isLoading, setIsLoading] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importedServices, setImportedServices] = useState<YclientsImportedService[]>([]);
  const [importedCount, setImportedCount] = useState<number | undefined>();

  const primaryAccount = accounts[0];
  const hasAuth = browserAuthenticationAvailable(token);
  const hasBusiness = Boolean(businessId);
  const hasSalon = salonIds.length > 0;
  const canConnect = hasAuth && hasBusiness && hasSalon && !isConnecting;
  const canImport = hasAuth && hasBusiness && accounts.length > 0 && !isImporting;

  const refreshSessionState = useCallback(() => {
    setToken(getAuthToken());
    setBusinessId(getSelectedBusinessId());
  }, []);

  const requestPayload = useCallback(() => ({
    business_id: businessId,
    salon_ids: salonIds,
    user_data: userData,
    user_data_sign: userDataSign,
  }), [businessId, salonIds, userData, userDataSign]);

  const loadStatus = useCallback(async () => {
    if (!hasAuth || !businessId) {
      return;
    }
    setIsLoading(true);
    setError(undefined);
    const query = new URLSearchParams({ business_id: businessId });
    salonIds.forEach((salonId) => query.append("salon_ids[]", salonId));
    try {
      const response = await fetch(`/api/yclients/marketplace/status?${query.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const payload: unknown = await response.json();
      const result = parseStatusResponse(payload);
      if (!response.ok || !result.success) {
        setError({ key: "statusFailed", detail: result.error });
        return;
      }
      setAccounts(result.accounts || []);
      setServer(result.server);
      setStatus((result.accounts || []).length > 0 ? "found" : "notSaved");
    } catch (e) {
      setError({ key: "statusError", detail: e instanceof Error ? e.message : undefined });
    } finally {
      setIsLoading(false);
    }
  }, [businessId, hasAuth, salonIds, token]);

  const connectYclients = async () => {
    if (!canConnect) {
      return;
    }
    setIsConnecting(true);
    setError(undefined);
    setStatus("connecting");
    try {
      const response = await fetch("/api/yclients/marketplace/connect", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestPayload()),
      });
      const payload: unknown = await response.json();
      const result = parseConnectResponse(payload);
      if (!response.ok || !result.success) {
        setError({ key: "connectionFailed", detail: result.error });
        setStatus("retryConnection");
        return;
      }
      setAccounts(result.accounts || []);
      if (result.server) {
        setServer(result.server);
      }
      const activationError = result.activation?.activation_error;
      if (activationError && !result.accounts?.[0]?.activation_error) {
        setError({ key: "activationFailed", detail: activationError });
      }
      setStatus(activationError ? "activationFailed" : "connected");
    } catch (e) {
      setError({ key: "connectionError", detail: e instanceof Error ? e.message : undefined });
      setStatus("retryConnection");
    } finally {
      setIsConnecting(false);
    }
  };

  const importServices = async () => {
    if (!canImport) {
      return;
    }
    setIsImporting(true);
    setError(undefined);
    setStatus("importing");
    try {
      const response = await fetch("/api/yclients/marketplace/import-services", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestPayload()),
      });
      const payload: unknown = await response.json();
      const result = parseImportResponse(payload);
      if (!response.ok || !result.success) {
        setError({ key: "importFailed", detail: result.error });
        setStatus("importIncomplete");
        return;
      }
      setImportedCount(result.imported_count);
      setImportedServices(result.services || []);
      setStatus("imported");
      await loadStatus();
    } catch (e) {
      setError({ key: "importError", detail: e instanceof Error ? e.message : undefined });
      setStatus("importIncomplete");
    } finally {
      setIsImporting(false);
    }
  };

  useEffect(() => {
    refreshSessionState();
  }, [refreshSessionState]);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  return (
    <div className="min-h-screen bg-background">
      <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8">
        <section className="space-y-4">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">YCLIENTS + LocalOS</p>
          <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {copy.title}
          </h1>
          <p className="max-w-3xl text-base leading-7 text-muted-foreground">
            {copy.intro}
          </p>
        </section>

        <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <Card className="min-w-0 break-words">
            <CardHeader>
              <CardTitle>{copy.connect}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-md border p-3">
                  <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{copy.step1}</div>
                  <div className="mt-1 text-sm font-semibold text-foreground">
                    {hasAuth ? copy.signedIn : copy.signIn}
                  </div>
                </div>
                <div className="rounded-md border p-3">
                  <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{copy.step2}</div>
                  <div className="mt-1 text-sm font-semibold text-foreground">
                    {hasBusiness ? copy.businessSelected : copy.chooseBusiness}
                  </div>
                </div>
                <div className="rounded-md border p-3">
                  <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{copy.step3}</div>
                  <div className="mt-1 text-sm font-semibold text-foreground">
                    {accounts.length > 0 ? copy.saved : copy.save}
                  </div>
                </div>
              </div>

              <div className="rounded-md border bg-muted/40 p-4">
                <div className="flex items-start gap-3">
                  <Store className="mt-1 h-5 w-5 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <div className="font-medium text-foreground">{copy.location}</div>
                    <div className="break-words text-sm text-muted-foreground">
                      {hasSalon ? salonIds.join(", ") : copy.missingLocation}
                    </div>
                    {businessId && (
                      <div className="mt-1 break-words text-xs text-muted-foreground">
                        {copy.business} {businessId}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {error && (
                <div className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                  <div>{copy[error.key]}</div>
                  {error.detail && <div dir="auto">{error.detail}</div>}
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                {!hasAuth && (
                  <Button asChild className="h-auto min-h-10 max-w-full whitespace-normal text-start">
                    <Link to={language === "ru" ? "/login" : `/login?lang=${language}`}>
                      <LogIn className="me-2 h-4 w-4" />
                      {copy.signIn}
                    </Link>
                  </Button>
                )}
                {hasAuth && !hasBusiness && (
                  <Button asChild className="h-auto min-h-10 max-w-full whitespace-normal text-start">
                    <Link to={language === "ru" ? "/dashboard" : `/dashboard?lang=${language}`}>
                      {copy.chooseBusiness}
                      <ArrowRight className="ms-2 h-4 w-4 rtl:rotate-180" />
                    </Link>
                  </Button>
                )}
                <Button className="h-auto min-h-10 max-w-full whitespace-normal text-start" onClick={connectYclients} disabled={!canConnect}>
                  {isConnecting ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="me-2 h-4 w-4" />}
                  {copy.saveConnection}
                </Button>
                <Button variant="secondary" className="h-auto min-h-10 max-w-full whitespace-normal text-start" onClick={importServices} disabled={!canImport}>
                  {isImporting ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <Download className="me-2 h-4 w-4" />}
                  {copy.importServices}
                </Button>
                <Button variant="outline" className="h-auto min-h-10 max-w-full whitespace-normal text-start" onClick={loadStatus} disabled={!hasAuth || !hasBusiness || isLoading}>
                  {isLoading ? <Loader2 className="me-2 h-4 w-4 animate-spin" /> : <RefreshCw className="me-2 h-4 w-4" />}
                  {copy.refresh}
                </Button>
              </div>

              <div className="text-sm text-muted-foreground">{copy[status]}{status === "imported" && ` ${importedCount ?? 0}`}</div>
            </CardContent>
          </Card>

          <Card className="min-w-0 break-words">
            <CardHeader>
              <CardTitle>{copy.readiness}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <div className="flex gap-3 rounded-md border p-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <div className="font-medium text-foreground">{copy[serverReadyLabel(server)]}</div>
                  <div>
                    {copy.activation} {server?.has_activation_url ? copy.urlSet : copy.urlMissing}
                  </div>
                </div>
              </div>
              <div className="flex gap-3 rounded-md border p-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <div className="font-medium text-foreground">{copy[activationLabel(primaryAccount)]}</div>
                  {primaryAccount?.activation_error && <div>{primaryAccount.activation_error}</div>}
                  {primaryAccount?.last_import_at && (
                    <div>
                      {copy.lastImport} {formatDate(language, primaryAccount.last_import_at)} · {copy.imported} {primaryAccount.last_import_count ?? 0}
                    </div>
                  )}
                </div>
              </div>
              <div className="rounded-md border p-3">
                <div className="font-medium text-foreground">{copy.whatImports}</div>
                <div>{copy.importFields}</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {(accounts.length > 0 || importedServices.length > 0) && (
          <Card className="min-w-0 break-words">
            <CardHeader>
              <CardTitle>{copy.result}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {accounts.length > 0 && (
                <div className="grid gap-3 md:grid-cols-2">
                  {accounts.map((account) => (
                    <div key={account.id || account.salon_id} className="rounded-md border p-3 text-sm">
                      <div className="font-medium text-foreground">{account.display_name || `YCLIENTS ${account.salon_id}`}</div>
                      <div className="text-muted-foreground">{copy.branch} {account.salon_id || copy.notSpecified}</div>
                      <div className="text-muted-foreground">{copy[activationLabel(account)]}</div>
                    </div>
                  ))}
                </div>
              )}
              {typeof importedCount === "number" && (
                <div className="text-sm font-medium text-foreground">{copy.imported} {importedCount}</div>
              )}
              {importedServices.length > 0 && (
                <div className="overflow-hidden rounded-md border">
                  <div className="grid grid-cols-[1fr_0.6fr_0.5fr] gap-3 border-b bg-muted/40 px-3 py-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    <div>{copy.service}</div>
                    <div>{copy.category}</div>
                    <div>{copy.price}</div>
                  </div>
                  {importedServices.slice(0, 10).map((service) => (
                    <div
                      key={`${service.salon_id || ""}:${service.external_id || service.name || ""}`}
                      className="grid grid-cols-[1fr_0.6fr_0.5fr] gap-3 border-b px-3 py-2 text-sm last:border-b-0"
                    >
                      <div className="min-w-0 truncate text-foreground">{service.name || copy.unnamed}</div>
                      <div className="min-w-0 truncate text-muted-foreground">{service.category || "YCLIENTS"}</div>
                      <div className="min-w-0 truncate text-muted-foreground">{service.price || copy.priceMissing}</div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default YclientsConnect;
