import type { Language } from './LanguageContext.logic';

export const audienceInsightCopy: Record<Language, readonly [heading: string, example: string]> = {
  ru: ['Что добавить в план', 'Раскрыть тему «{topic}» на конкретном примере бизнеса.'],
  en: ['What to add to the plan', 'Explain “{topic}” using a real example from your business.'],
  es: ['Qué incluir en el plan', 'Explica «{topic}» con un ejemplo real de tu negocio.'],
  fr: ['Quoi ajouter au calendrier', 'Illustrez « {topic} » par un exemple concret de votre activité.'],
  de: ['Was in den Plan passt', 'Erklären Sie „{topic}“ anhand eines konkreten Beispiels aus Ihrem Betrieb.'],
  el: ['Τι να προσθέσετε στο πλάνο', 'Εξηγήστε το θέμα «{topic}» με ένα πραγματικό παράδειγμα από την επιχείρησή σας.'],
  tr: ['Plana ne eklenebilir?', '“{topic}” konusunu işletmenizden gerçek bir örnekle açıklayın.'],
  ar: ['ما الذي يمكن إضافته إلى الخطة؟', 'اشرح موضوع «{topic}» بمثال واقعي من نشاطك التجاري.'],
  th: ['สิ่งที่ควรเพิ่มในแผน', 'อธิบายเรื่อง “{topic}” ด้วยตัวอย่างจริงจากธุรกิจของคุณ'],
  hy: ['Ինչ ավելացնել պլանում', 'Բացատրեք «{topic}» թեման ձեր բիզնեսից իրական օրինակով։'],
  ha: ['Abin da za a ƙara a shirin', 'Bayyana batun “{topic}” da misali na zahiri daga kasuwancinku.'],
  kk: ['Жоспарға не қосуға болады?', '«{topic}» тақырыбын бизнесіңіздегі нақты мысалмен түсіндіріңіз.'],
};
