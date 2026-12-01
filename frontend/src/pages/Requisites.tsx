import Footer from "@/components/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { requisitesCopy } from "@/i18n/requisitesCopy";

const Requisites = () => {
  const { language } = useLanguage();

  const [title, name, taxId, bank, bankCode, account] = requisitesCopy[language];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Card>
          <CardHeader>
            <CardTitle className="text-3xl font-bold text-center">
              {title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6 text-foreground">
              <section className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-[220px_1fr]">
                  <div className="font-semibold text-muted-foreground">{name}</div>
                  <div><bdi lang="ru" dir="ltr">Демьянов Александр Петрович</bdi></div>
                </div>
                <div className="grid gap-3 sm:grid-cols-[220px_1fr]">
                  <div className="font-semibold text-muted-foreground">{taxId}</div>
                  <div><bdi dir="ltr">780224024640</bdi></div>
                </div>
                <div className="grid gap-3 sm:grid-cols-[220px_1fr]">
                  <div className="font-semibold text-muted-foreground">{bank}</div>
                  <div><bdi lang="ru" dir="ltr">Северо-Западный банк ПАО Сбербанк</bdi></div>
                </div>
                <div className="grid gap-3 sm:grid-cols-[220px_1fr]">
                  <div className="font-semibold text-muted-foreground">{bankCode}</div>
                  <div><bdi dir="ltr">044030653</bdi></div>
                </div>
                <div className="grid gap-3 sm:grid-cols-[220px_1fr]">
                  <div className="font-semibold text-muted-foreground">{account}</div>
                  <div><bdi dir="ltr">40817810655192572704</bdi></div>
                </div>
              </section>
            </div>
          </CardContent>
        </Card>
      </div>
      <Footer />
    </div>
  );
};

export default Requisites;
