import SeoMeta from "@/components/SeoMeta";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { Loader2, Mail } from "lucide-react";
import { useState } from 'react';

const Contact = () => {
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const isSubmitting = status === 'sending';
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    message: ''
  });
  const { t, language } = useLanguage();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isSubmitting) return;

    setStatus('sending');

    try {
      const response = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      if (!response.ok) {
        setStatus('error');
        return;
      }

      setStatus('success');
      setFormData({ name: '', email: '', phone: '', message: '' });
    } catch {
      setStatus('error');
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <SeoMeta path={language === "ru" ? "/contact" : `/contact?lang=${language}`} title={`${t.contact.title} — LocalOS`} description={t.contact.subtitle} />
      {/* Hero Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl font-bold text-foreground mb-6">
            {t.contact.title}
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            {t.contact.subtitle}
          </p>
        </div>
      </section>

      {/* Contact Form Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Contact Info */}
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-6">{t.contact.contactsTitle}</h2>

              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                    <Mail className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">{t.contact.emailTitle}</h3>
                    <a href="mailto:info@localos.pro" className="text-muted-foreground hover:text-foreground transition-colors">
                      <bdi dir="ltr">info@localos.pro</bdi>
                    </a>
                  </div>
                </div>
              </div>

              <div className="mt-8 p-6 bg-muted/50 rounded-xl">
                <h3 className="font-semibold text-foreground mb-2">{t.contact.workingHoursTitle}</h3>
                <p className="text-muted-foreground">{t.contact.workingDays1}</p>
                <p className="text-muted-foreground">{t.contact.workingDays2}</p>
              </div>
            </div>

            {/* Contact Form */}
            <Card>
              <CardHeader>
                <CardTitle>{t.contact.formTitle}</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Input
                      name="name"
                      autoComplete="name"
                      placeholder={t.contact.name}
                      aria-label={t.contact.name}
                      value={formData.name}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div>
                    <Input
                      name="email"
                      type="email"
                      dir="ltr"
                      autoComplete="email"
                      placeholder={t.contact.email}
                      aria-label={t.contact.email}
                      value={formData.email}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div>
                    <Input
                      name="phone"
                      type="tel"
                      dir="ltr"
                      autoComplete="tel"
                      placeholder={t.contact.phone}
                      aria-label={t.contact.phone}
                      value={formData.phone}
                      onChange={handleChange}
                    />
                  </div>

                  <div>
                    <Textarea
                      name="message"
                      placeholder={t.contact.message}
                      aria-label={t.contact.message}
                      value={formData.message}
                      onChange={handleChange}
                      rows={4}
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    size="lg"
                    disabled={isSubmitting}
                    className="w-full h-auto whitespace-normal"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 me-2 animate-spin" />
                        {t.contact.sending}
                      </>
                    ) : (
                      t.contact.send
                    )}
                  </Button>
                  {status === 'success' && <p role="status">{t.contact.success}</p>}
                  {status === 'error' && <p role="alert" className="text-destructive">{t.contact.error}</p>}
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Contact;
