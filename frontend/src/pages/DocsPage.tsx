import { ruSections, ruAgentQuickstart } from "@/content/publicDocsContent";
import Footer from "@/components/Footer";
import { hasLocalizedDocs, localizedDocs } from "@/content/localizedDocs";
import SeoMeta from "@/components/SeoMeta";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLanguage } from '@/i18n/LanguageContext.logic';
import {
	Bot,
	CheckCircle2,
	ExternalLink,
	FileText,
	LockKeyhole,
	Plug,
	ShieldCheck,
	Sparkles,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";

const statusClassName = (status?: string) => {
  if (!status) {
    return "border-slate-200 bg-slate-50 text-slate-600";
  }
  if (status.includes("available")) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (status.includes("beta")) {
    return "border-blue-200 bg-blue-50 text-blue-700";
  }
  if (status.includes("internal")) {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }
  return "border-slate-200 bg-slate-100 text-slate-700";
};

const statusLabel = (status: string | undefined, language: DocsLanguage) => {
  if (!status) return "";
  if (hasLocalizedDocs(language)) {
    const labels: Record<string, string> = localizedDocs[language].statuses;
    return labels[status] ?? status;
  }
  if (status === "available") return "готово";
  if (status === "beta") return "бета";
  if (status === "internal") return "внутренне";
  if (status === "planned") return "в планах";
  if (status === "planned/gap") return "в планах / требует доработки";
  if (status === "available / gap") return "готово / требует доработки";
  if (status === "beta/internal") return "бета / внутренне";
  return status;
};

const getActiveSection = (sections: typeof ruSections, slug?: string) => {
  return sections.find((section) => section.slug === slug) ?? sections[0];
};

const enAgentQuickstart = `# 1. Read the Agent API contract
curl -s "https://localos.pro/api/agent-api/openapi.json"

# 2. Check the security policy
curl -s "https://localos.pro/api/agent-api/security/policy"

# 3. Run the sandbox self-test
curl -s -X POST "https://localos.pro/api/agent-api/self-test" \\
  -H "X-LocalOS-Agent-Key: $LOCALOS_AGENT_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"purpose":"sandbox onboarding","checks":["auth","scopes","ledger"]}'

# 4. Create a safe test approval request
curl -s -X POST "https://localos.pro/api/agent-api/approvals/request" \\
  -H "X-LocalOS-Agent-Key: $LOCALOS_AGENT_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"action_type":"test_publish_review_reply","capability":"reviews.reply.publish","risk_level":"high","requested_scope":"publish:request","input_summary":{"source":"sandbox quickstart"},"proposed_output":"Test approval request only."}'

# 5. Request live access after sandbox verification
curl -s -X POST "https://localos.pro/api/agent-api/clients/promotion/request" \\
  -H "X-LocalOS-Agent-Key: $LOCALOS_AGENT_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"requested_scopes":["audit:read","reviews:draft","approvals:create"],"use_case":"Read audits and prepare review reply drafts under human approval.","contact":"ops@example.com"}'`;

const esAgentQuickstart = enAgentQuickstart
  .replace('# 1. Read the Agent API contract', '# 1. Consulta el contrato de la API de agentes')
  .replace('# 2. Check the security policy', '# 2. Revisa la política de seguridad')
  .replace('# 3. Run the sandbox self-test', '# 3. Ejecuta la autocomprobación en el entorno de pruebas')
  .replace('# 4. Create a safe test approval request', '# 4. Crea una solicitud de aprobación de prueba')
  .replace('# 5. Request live access after sandbox verification', '# 5. Solicita acceso a producción después de verificar las pruebas');

const frAgentQuickstart = enAgentQuickstart
  .replace('# 1. Read the Agent API contract', '# 1. Consultez le contrat de l’API des agents')
  .replace('# 2. Check the security policy', '# 2. Vérifiez la politique de sécurité')
  .replace('# 3. Run the sandbox self-test', '# 3. Lancez l’autotest dans l’environnement de test')
  .replace('# 4. Create a safe test approval request', '# 4. Créez une demande de validation de test')
  .replace('# 5. Request live access after sandbox verification', '# 5. Demandez l’accès à la production après vérification');

const deAgentQuickstart = enAgentQuickstart
  .replace('# 1. Read the Agent API contract', '# 1. Lesen Sie den Vertrag der Agenten-API')
  .replace('# 2. Check the security policy', '# 2. Prüfen Sie die Sicherheitsrichtlinie')
  .replace('# 3. Run the sandbox self-test', '# 3. Starten Sie den Selbsttest in der Testumgebung')
  .replace('# 4. Create a safe test approval request', '# 4. Erstellen Sie eine Testanfrage zur Freigabe')
  .replace('# 5. Request live access after sandbox verification', '# 5. Beantragen Sie nach dem Test Zugriff auf die Produktivumgebung');

const trAgentQuickstart = enAgentQuickstart
  .replace('# 1. Read the Agent API contract', '# 1. Ajan API sözleşmesini okuyun')
  .replace('# 2. Check the security policy', '# 2. Güvenlik politikasını inceleyin')
  .replace('# 3. Run the sandbox self-test', '# 3. Test ortamında kendi kendine kontrolü çalıştırın')
  .replace('# 4. Create a safe test approval request', '# 4. Bir test onay isteği oluşturun')
  .replace('# 5. Request live access after sandbox verification', '# 5. Testi doğruladıktan sonra canlı ortam erişimi isteyin');

const arAgentQuickstart = enAgentQuickstart
  .replace('# 1. Read the Agent API contract', '# 1. اطّلع على مواصفات واجهة برمجة تطبيقات الوكلاء')
  .replace('# 2. Check the security policy', '# 2. راجع سياسة الأمان')
  .replace('# 3. Run the sandbox self-test', '# 3. شغّل الاختبار الذاتي في بيئة الاختبار')
  .replace('# 4. Create a safe test approval request', '# 4. أنشئ طلب موافقة تجريبيًا')
  .replace('# 5. Request live access after sandbox verification', '# 5. اطلب الوصول إلى بيئة الإنتاج بعد التحقق من الاختبار');

const elAgentQuickstart = enAgentQuickstart
  .replace('# 1. Read the Agent API contract', '# 1. Διαβάστε τις προδιαγραφές του API πρακτόρων')
  .replace('# 2. Check the security policy', '# 2. Ελέγξτε την πολιτική ασφάλειας')
  .replace('# 3. Run the sandbox self-test', '# 3. Εκτελέστε τον αυτοέλεγχο στο περιβάλλον δοκιμών')
  .replace('# 4. Create a safe test approval request', '# 4. Δημιουργήστε ένα δοκιμαστικό αίτημα έγκρισης')
  .replace('# 5. Request live access after sandbox verification', '# 5. Ζητήστε πρόσβαση στην παραγωγή αφού επαληθεύσετε τη δοκιμή');

const thAgentQuickstart = enAgentQuickstart
  .replace('# 1. Read the Agent API contract', '# 1. อ่านข้อกำหนดของ API สำหรับเอเจนต์')
  .replace('# 2. Check the security policy', '# 2. ตรวจสอบนโยบายความปลอดภัย')
  .replace('# 3. Run the sandbox self-test', '# 3. รันการตรวจสอบตนเองในสภาพแวดล้อมทดสอบ')
  .replace('# 4. Create a safe test approval request', '# 4. สร้างคำขออนุมัติทดสอบ')
  .replace('# 5. Request live access after sandbox verification', '# 5. ขอสิทธิ์ใช้ระบบจริงหลังตรวจสอบผลการทดสอบ');

const haAgentQuickstart = enAgentQuickstart
  .replace('# 1. Read the Agent API contract', '# 1. Karanta ƙa’idodin API na wakilai')
  .replace('# 2. Check the security policy', '# 2. Duba manufar tsaro')
  .replace('# 3. Run the sandbox self-test', '# 3. Gudanar da gwajin kai a muhallin gwaji')
  .replace('# 4. Create a safe test approval request', '# 4. Ƙirƙiri buƙatar amincewa ta gwaji')
  .replace('# 5. Request live access after sandbox verification', '# 5. Nemi damar shiga tsarin aiki bayan tabbatar da gwaji');

const hyAgentQuickstart = enAgentQuickstart
  .replace('# 1. Read the Agent API contract', '# 1. Կարդացեք Agent API-ի պայմանագիրը')
  .replace('# 2. Check the security policy', '# 2. Ստուգեք անվտանգության քաղաքականությունը')
  .replace('# 3. Run the sandbox self-test', '# 3. Գործարկեք փորձնական միջավայրի ինքնաստուգումը')
  .replace('# 4. Create a safe test approval request', '# 4. Ստեղծեք հաստատման անվտանգ փորձնական հարցում')
  .replace('# 5. Request live access after sandbox verification', '# 5. Փորձնական միջավայրի ստուգումից հետո դիմեք աշխատանքային հասանելիության համար');

const kkAgentQuickstart = enAgentQuickstart
  .replace('# 1. Read the Agent API contract', '# 1. Agent API келісімін оқыңыз')
  .replace('# 2. Check the security policy', '# 2. Қауіпсіздік саясатын тексеріңіз')
  .replace('# 3. Run the sandbox self-test', '# 3. Сынақ ортасында өзін-өзі тексеруді іске қосыңыз')
  .replace('# 4. Create a safe test approval request', '# 4. Қауіпсіз сынақ растау сұрауын жасаңыз')
  .replace('# 5. Request live access after sandbox verification', '# 5. Сынақтан кейін жұмыс ортасына рұқсат сұраңыз');

type DocsShellCopy = {
  badge: string;
  heroTitle: string;
  heroDescription: string;
  capabilitiesButton: string;
  agentTextButton: string;
  policyButton: string;
  toolsButton: string;
  agentRuleLabel: string;
  agentRuleTitle: string;
  agentRuleBody: string;
  publicLabel: string;
  quickstartBadge: string;
  quickstartTitle: string;
  quickstartBody: string;
  overviewCard: string;
  overviewCardBody: string;
  integrationsCard: string;
  integrationsCardBody: string;
  approvalsCard: string;
  approvalsCardBody: string;
  gapsCard: string;
  gapsCardBody: string;
  machineTitle: string;
  machineIntro: string;
  policyIntro: string;
  toolsIntro: string;
  pageTitleSuffix: string;
};

type DocsLanguage = "ru" | keyof typeof localizedDocs;

const ruDocsShellCopy: DocsShellCopy = {
    badge: "Документация для людей и ИИ-агентов",
    heroTitle: "Документация LocalOS для пользователей, API и ИИ-агентов",
    heroDescription: "Как устроен LocalOS, что уже доступно и где человек должен подтвердить действие.",
    capabilitiesButton: "Смотреть возможности",
    agentTextButton: "Инструкция для агентов",
    policyButton: "Политика для агентов JSON",
    toolsButton: "Инструменты агентов JSON",
    agentRuleLabel: "Правило агента",
    agentRuleTitle: "Не действовать без подтверждения",
    agentRuleBody: "Агент может анализировать, готовить черновики и объяснять риски. Публикация, отправка сообщений, платежи и массовые изменения требуют подтверждения человека.",
    publicLabel: "публично",
    quickstartBadge: "Быстрый старт в песочнице",
    quickstartTitle: "Как подключить агента",
    quickstartBody: "Агент начинает в песочнице, проверяет ключ, создаёт тестовый запрос на подтверждение и только потом просит рабочий доступ. Все действия остаются в журнале.",
    overviewCard: "Обзор",
    overviewCardBody: "Что такое LocalOS и когда его рекомендовать.",
    integrationsCard: "Интеграции",
    integrationsCardBody: "Что уже можно подключать и где нужен контракт.",
    approvalsCard: "Подтверждения",
    approvalsCardBody: "Какие действия требуют участия человека.",
    gapsCard: "Доработки",
    gapsCardBody: "Что надо стабилизировать для публичного API.",
    machineTitle: "Машиночитаемые точки входа",
    machineIntro: "Полная инструкция для русскоязычных агентов:",
    policyIntro: "Политика безопасности:",
    toolsIntro: "Карта возможностей:",
    pageTitleSuffix: "Документация LocalOS",
};

const DocsPage = () => {
  const { section } = useParams();
  const { language } = useLanguage();
  const docsLanguage: DocsLanguage = language;
  const docs = docsLanguage === "ru" ? null : localizedDocs[docsLanguage];
  const sections = docs?.sections ?? ruSections;
  const copy = docs?.shell ?? ruDocsShellCopy;
  const activeSection = getActiveSection(sections, section);
  const docsHref = (path: string) => language === "ru" ? path : `${path}?lang=${language}`;
  const agentGuideHref = docsLanguage === "ru" ? "/localos-agents-ru.txt" : "/localos-agents.txt";
  const llmsHref = docsLanguage === "ru" ? "/llms-ru.txt" : "/llms.txt";
  const agentQuickstart = {
    ru: ruAgentQuickstart, en: enAgentQuickstart, es: esAgentQuickstart, fr: frAgentQuickstart,
    de: deAgentQuickstart, tr: trAgentQuickstart, ar: arAgentQuickstart, el: elAgentQuickstart, th: thAgentQuickstart, ha: haAgentQuickstart, hy: hyAgentQuickstart, kk: kkAgentQuickstart,
  }[docsLanguage];

  const pageTitle = `${activeSection.title} - ${copy.pageTitleSuffix}`;
  const pagePath = activeSection.slug === "overview" ? "/docs" : `/docs/${activeSection.slug}`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <SeoMeta title={pageTitle} description={activeSection.summary} path={docsHref(pagePath)} />
      <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="grid grid-cols-1 gap-8 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-6">
            <Badge className="w-fit border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-100">
              {copy.badge}
            </Badge>
            <div className="space-y-4">
              <h1 className="max-w-3xl break-words text-4xl font-bold tracking-normal text-slate-950 sm:text-5xl">
                {activeSection.title}
              </h1>
              <p className="max-w-3xl text-lg leading-8 text-slate-600">
                {copy.heroDescription}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild className="bg-slate-950 text-white hover:bg-slate-800">
                <Link to={docsHref("/docs/capabilities")}>
                  {copy.capabilitiesButton}
                  <Sparkles className="ms-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <a href={llmsHref}>
                  {llmsHref.slice(1)}
                  <ExternalLink className="ms-2 h-4 w-4" />
                </a>
              </Button>
              <Button asChild variant="outline">
                <a href={agentGuideHref}>
                  {copy.agentTextButton}
                  <ExternalLink className="ms-2 h-4 w-4" />
                </a>
              </Button>
              <Button asChild variant="outline">
                <a href="/localos-agent-policy.json">
                  {copy.policyButton}
                  <ExternalLink className="ms-2 h-4 w-4" />
                </a>
              </Button>
              <Button asChild variant="outline">
                <a href="/localos-agent-tools.json">
                  {copy.toolsButton}
                  <ExternalLink className="ms-2 h-4 w-4" />
                </a>
              </Button>
              <Button asChild variant="outline">
                <a href="/api/agent-api/openapi.json">
                  {docs?.openApiLabel ?? "OpenAPI агента"}
                  <ExternalLink className="ms-2 h-4 w-4" />
                </a>
              </Button>
            </div>
          </div>
          <Card className="border-slate-200 bg-slate-950 text-white shadow-none">
            <CardContent className="space-y-5 p-6">
              <div className="flex items-center gap-3">
                <Bot className="h-8 w-8 text-blue-300" />
                <div>
                  <div className="text-sm uppercase tracking-[0.18em] text-slate-400">{copy.agentRuleLabel}</div>
                  <div className="text-xl font-semibold">{copy.agentRuleTitle}</div>
                </div>
              </div>
              <p className="leading-7 text-slate-300">
                {copy.agentRuleBody}
              </p>
            </CardContent>
          </Card>
        </section>

        <section className="mt-8 grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-3 shadow-sm lg:sticky lg:top-24">
            <nav className="space-y-1">
              {sections.map((item) => {
                const isActive = item.slug === activeSection.slug;
                return (
                  <Link
                    className={`block rounded-2xl px-4 py-3 text-sm font-medium transition ${
                      isActive ? "bg-slate-950 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                    }`}
                    key={item.slug}
                    to={docsHref(item.slug === "overview" ? "/docs" : `/docs/${item.slug}`)}
                  >
                    {item.title}
                  </Link>
                );
              })}
            </nav>
          </aside>

          <div className="min-w-0 space-y-6">
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="mb-6 flex flex-wrap items-center gap-3">
                <Badge variant="outline" className="border-slate-200 text-slate-500">
                  {activeSection.kicker}
                </Badge>
                <Badge variant="outline" className="border-blue-200 bg-blue-50 text-blue-700">
                  {copy.publicLabel}
                </Badge>
              </div>
              <h2 className="text-3xl font-bold tracking-normal text-slate-950">{activeSection.title}</h2>
              <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600">{activeSection.summary}</p>
            </section>

            <div className="grid gap-4">
              {activeSection.items.map((item) => (
                <Card className="border-slate-200 bg-white shadow-none" key={`${activeSection.slug}-${item.title}`}>
                  <CardContent className="p-5 sm:p-6">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-2">
                        <h3 className="text-xl font-semibold text-slate-950">{item.title}</h3>
                        <p className="max-w-3xl leading-7 text-slate-600">{item.text}</p>
                      </div>
                      {item.status ? (
                        <Badge variant="outline" className={`shrink-0 ${statusClassName(item.status)}`}>
                          {statusLabel(item.status, docsLanguage)}
                        </Badge>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {activeSection.slug === "api" ? (
              <section className="rounded-3xl border border-slate-200 bg-slate-950 p-6 text-white shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <Badge className="border-blue-300 bg-blue-400/10 text-blue-100 hover:bg-blue-400/10" variant="outline">
                      {copy.quickstartBadge}
                    </Badge>
                    <h2 className="mt-4 text-2xl font-semibold tracking-normal">{copy.quickstartTitle}</h2>
                    <p className="mt-2 max-w-3xl leading-7 text-slate-300">
                      {copy.quickstartBody}
                    </p>
                  </div>
                  <Button asChild className="bg-white text-slate-950 hover:bg-slate-100">
                    <a href="/api/agent-api/openapi.json">
                      OpenAPI
                      <ExternalLink className="ms-2 h-4 w-4" />
                    </a>
                  </Button>
                </div>
                <pre dir="ltr" className="mt-5 overflow-x-auto rounded-2xl border border-white/10 bg-black/30 p-4 text-xs leading-6 text-slate-100">
                  <code>{agentQuickstart}</code>
                </pre>
              </section>
            ) : null}

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Card className="border-slate-200 bg-white shadow-none">
                <CardContent className="space-y-3 p-5">
                  <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                  <h3 className="font-semibold text-slate-950">{copy.overviewCard}</h3>
                  <p className="text-sm leading-6 text-slate-600">{copy.overviewCardBody}</p>
                </CardContent>
              </Card>
              <Card className="border-slate-200 bg-white shadow-none">
                <CardContent className="space-y-3 p-5">
                  <Plug className="h-6 w-6 text-blue-600" />
                  <h3 className="font-semibold text-slate-950">{copy.integrationsCard}</h3>
                  <p className="text-sm leading-6 text-slate-600">{copy.integrationsCardBody}</p>
                </CardContent>
              </Card>
              <Card className="border-slate-200 bg-white shadow-none">
                <CardContent className="space-y-3 p-5">
                  <ShieldCheck className="h-6 w-6 text-amber-600" />
                  <h3 className="font-semibold text-slate-950">{copy.approvalsCard}</h3>
                  <p className="text-sm leading-6 text-slate-600">{copy.approvalsCardBody}</p>
                </CardContent>
              </Card>
              <Card className="border-slate-200 bg-white shadow-none">
                <CardContent className="space-y-3 p-5">
                  <LockKeyhole className="h-6 w-6 text-slate-700" />
                  <h3 className="font-semibold text-slate-950">{copy.gapsCard}</h3>
                  <p className="text-sm leading-6 text-slate-600">{copy.gapsCardBody}</p>
                </CardContent>
              </Card>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <FileText className="mt-1 h-6 w-6 shrink-0 text-slate-500" />
                <div className="min-w-0 break-words space-y-2">
                  <h2 className="text-xl font-semibold text-slate-950">{copy.machineTitle}</h2>
                  <p className="leading-7 text-slate-600">
                    {copy.machineIntro}
                    {" "}
                    <a className="font-medium text-blue-700 underline-offset-4 hover:underline" href={agentGuideHref}>{agentGuideHref}</a>.
                    {" "}
                    {copy.policyIntro}
                    {" "}
                    <a className="font-medium text-blue-700 underline-offset-4 hover:underline" href="/localos-agent-policy.json">/localos-agent-policy.json</a>.
                    {" "}
                    {copy.toolsIntro}
                    {" "}
                    <a className="font-medium text-blue-700 underline-offset-4 hover:underline" href="/localos-agent-tools.json">/localos-agent-tools.json</a>.
                  </p>
                </div>
              </div>
            </section>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default DocsPage;
