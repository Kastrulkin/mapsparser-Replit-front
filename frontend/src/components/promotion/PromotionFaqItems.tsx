import { ChevronDown } from 'lucide-react';

type Question = { question: string; answer: string };

export function PromotionFaqItems({ questions, language }: { questions: Question[]; language?: string }) {
  return questions.map((item) => (
    <details lang={language} dir={language === "en" ? "ltr" : undefined} key={item.question} className="group border-b border-border">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-5 py-5 text-base font-medium text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring">
        {item.question}
        <ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <p className="max-w-3xl pb-6 text-sm leading-7 text-muted-foreground">{item.answer}</p>
    </details>
  ));
}
