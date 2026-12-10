import type { Language } from './LanguageContext.logic';
import { miniAppPaywallCopy } from './miniAppPaywallCopy';

type Preview = readonly [title: string, hint: string, first: string, second: string, third: string, nextAction: string];

const previews: Record<Language, { ai: Preview; creators: Preview }> = {
  ru: {
    ai: ['Видимость в ИИ входит в тариф «{plan}»', 'Проверьте, что ИИ-сервисы отвечают на вопросы о вашем бизнесе.', 'Упоминания бизнеса', 'Недостающие сведения', 'Рекомендации по видимости', 'Подключите тариф и запустите первую проверку.'],
    creators: ['Работа с блогерами входит в тариф «{plan}»', 'Подбирайте авторов рядом с вашей точкой и ведите договорённости о размещениях.', 'Подбор местных авторов', 'Предложения и черновики сообщений', 'Статусы размещений', 'Подключите тариф, чтобы продолжить работу с выбранными авторами.'],
  },
  en: {
    ai: ['AI visibility is included in the {plan} plan', 'Check what AI services say in response to questions about your business.', 'Business mentions', 'Missing information', 'Ways to improve visibility', 'Activate the plan and run your first check.'],
    creators: ['Creator outreach is included in the {plan} plan', 'Find creators near your location and keep track of planned collaborations.', 'Find local creators', 'Proposals and message drafts', 'Placement status', 'Activate the plan to continue working with your shortlist.'],
  },
  es: {
    ai: ['La visibilidad en la IA está incluida en el plan {plan}', 'Revisa qué responden los servicios de IA cuando alguien pregunta por tu negocio.', 'Menciones del negocio', 'Información que falta', 'Recomendaciones para mejorar la visibilidad', 'Activa el plan y haz tu primera comprobación.'],
    creators: ['El contacto con creadores está incluido en el plan {plan}', 'Encuentra creadores cerca de tu local y lleva un registro de las colaboraciones acordadas.', 'Selección de creadores locales', 'Propuestas y borradores de mensajes', 'Estado de las publicaciones', 'Activa el plan para seguir trabajando con los creadores seleccionados.'],
  },
  fr: {
    ai: ['La visibilité dans les réponses de l’IA est incluse dans l’offre {plan}', 'Vérifiez ce que les services d’IA répondent aux questions sur votre établissement.', 'Mentions de votre établissement', 'Informations manquantes', 'Conseils pour gagner en visibilité', 'Activez l’offre et lancez votre première vérification.'],
    creators: ['La prise de contact avec les créateurs est incluse dans l’offre {plan}', 'Trouvez des créateurs près de votre établissement et suivez les collaborations prévues.', 'Sélection de créateurs locaux', 'Propositions et brouillons de messages', 'Suivi des publications', 'Activez l’offre pour poursuivre avec les créateurs sélectionnés.'],
  },
  de: {
    ai: ['Sichtbarkeit in KI-Antworten ist im Tarif {plan} enthalten', 'Prüfen Sie, wie KI-Dienste Fragen zu Ihrem Unternehmen beantworten.', 'Erwähnungen Ihres Unternehmens', 'Fehlende Angaben', 'Empfehlungen für bessere Sichtbarkeit', 'Aktivieren Sie den Tarif und starten Sie Ihre erste Prüfung.'],
    creators: ['Die Zusammenarbeit mit Creatorn ist im Tarif {plan} enthalten', 'Finden Sie Creator in Ihrer Nähe und behalten Sie vereinbarte Kooperationen im Blick.', 'Auswahl lokaler Creator', 'Vorschläge und Nachrichtenentwürfe', 'Status geplanter Beiträge', 'Aktivieren Sie den Tarif, um mit den ausgewählten Creatorn weiterzuarbeiten.'],
  },
  el: {
    ai: ['Η προβολή σε απαντήσεις ΤΝ περιλαμβάνεται στο πρόγραμμα «{plan}»', 'Δείτε πώς απαντούν οι υπηρεσίες ΤΝ σε ερωτήσεις για την επιχείρησή σας.', 'Αναφορές στην επιχείρηση', 'Πληροφορίες που λείπουν', 'Προτάσεις για καλύτερη προβολή', 'Ενεργοποιήστε το πρόγραμμα και κάντε τον πρώτο έλεγχο.'],
    creators: ['Η συνεργασία με δημιουργούς περιλαμβάνεται στο πρόγραμμα «{plan}»', 'Βρείτε δημιουργούς κοντά στο κατάστημά σας και παρακολουθήστε τις συμφωνημένες συνεργασίες.', 'Επιλογή τοπικών δημιουργών', 'Προτάσεις και προσχέδια μηνυμάτων', 'Κατάσταση δημοσιεύσεων', 'Ενεργοποιήστε το πρόγραμμα για να συνεχίσετε με τους δημιουργούς που επιλέξατε.'],
  },
  tr: {
    ai: ['Yapay zekâ görünürlüğü {plan} planına dahil', 'Yapay zekâ hizmetlerinin işletmenizle ilgili sorulara nasıl yanıt verdiğini kontrol edin.', 'İşletmenizden bahsedilen yanıtlar', 'Eksik bilgiler', 'Görünürlüğü artırma önerileri', 'Planı etkinleştirin ve ilk kontrolünüzü yapın.'],
    creators: ['İçerik üreticileriyle iş birliği {plan} planına dahil', 'İşletmenize yakın içerik üreticileri bulun ve anlaştığınız iş birliklerini takip edin.', 'Yerel içerik üreticisi seçimi', 'Teklifler ve mesaj taslakları', 'Paylaşım durumu', 'Seçtiğiniz içerik üreticileriyle çalışmaya devam etmek için planı etkinleştirin.'],
  },
  ar: {
    ai: ['الظهور في إجابات الذكاء الاصطناعي ضمن باقة «{plan}»', 'تحقق مما تقوله خدمات الذكاء الاصطناعي عند السؤال عن نشاطك التجاري.', 'مرات ذكر نشاطك التجاري', 'المعلومات الناقصة', 'اقتراحات لتحسين الظهور', 'فعّل الباقة وابدأ أول فحص.'],
    creators: ['التعاون مع صنّاع المحتوى ضمن باقة «{plan}»', 'اعثر على صنّاع محتوى بالقرب من فرعك وتابع التعاون المتفق عليه.', 'اختيار صنّاع محتوى محليين', 'عروض ومسودات رسائل', 'حالة المنشورات', 'فعّل الباقة لمواصلة العمل مع صنّاع المحتوى الذين اخترتهم.'],
  },
  th: {
    ai: ['แพ็กเกจ {plan} รวมการตรวจสอบการมองเห็นในคำตอบของ AI', 'ตรวจสอบว่าบริการ AI ตอบอย่างไรเมื่อมีคนถามถึงธุรกิจของคุณ', 'การกล่าวถึงธุรกิจ', 'ข้อมูลที่ยังขาด', 'คำแนะนำให้ธุรกิจถูกพูดถึงมากขึ้น', 'เปิดใช้แพ็กเกจแล้วเริ่มตรวจสอบครั้งแรก'],
    creators: ['แพ็กเกจ {plan} รวมการทำงานกับครีเอเตอร์', 'ค้นหาครีเอเตอร์ใกล้ร้านและติดตามงานที่ตกลงร่วมกันไว้', 'คัดเลือกครีเอเตอร์ในพื้นที่', 'ข้อเสนอและข้อความฉบับร่าง', 'สถานะการเผยแพร่', 'เปิดใช้แพ็กเกจเพื่อทำงานต่อกับครีเอเตอร์ที่คุณเลือก'],
  },
  ha: {
    ai: ['Tsarin {plan} ya haɗa da ganin kasuwancinku a amsoshin AI', 'Duba yadda manhajojin AI ke amsa tambayoyi game da kasuwancinku.', 'Ambaton kasuwancinku', 'Bayanan da suka ɓace', 'Shawarwarin ƙara ganin kasuwancinku', 'Kunna tsarin sannan ku fara dubawa.'],
    creators: ['Tsarin {plan} ya haɗa da aiki da masu ƙirƙirar abun ciki', 'Nemo masu ƙirƙirar abun ciki kusa da wurin kasuwancinku kuma ku bi ayyukan haɗin gwiwa da kuka amince da su.', 'Zaɓin masu ƙirƙirar abun ciki na yankinku', 'Shawarwari da daftarin saƙonni', 'Matsayin wallafe-wallafe', 'Kunna tsarin don ci gaba da aiki da waɗanda kuka zaɓa.'],
  },
  hy: {
    ai: ['ԱԲ-ի պատասխաններում տեսանելիությունը ներառված է «{plan}» փաթեթում', 'Ստուգեք, թե ԱԲ ծառայություններն ինչպես են պատասխանում ձեր բիզնեսի մասին հարցերին։', 'Բիզնեսի հիշատակումներ', 'Բացակայող տվյալներ', 'Տեսանելիությունը բարելավելու խորհուրդներ', 'Ակտիվացրեք փաթեթը և կատարեք առաջին ստուգումը։'],
    creators: ['Բովանդակություն ստեղծողների հետ աշխատանքը ներառված է «{plan}» փաթեթում', 'Գտեք ձեր մասնաճյուղի մոտ աշխատող հեղինակների և հետևեք պայմանավորված հրապարակումներին։', 'Տեղական հեղինակների ընտրություն', 'Առաջարկներ և հաղորդագրությունների սևագրեր', 'Հրապարակումների կարգավիճակ', 'Ակտիվացրեք փաթեթը՝ ընտրված հեղինակների հետ աշխատանքը շարունակելու համար։'],
  },
  kk: {
    ai: ['ЖИ жауаптарындағы көріну «{plan}» тарифіне кіреді', 'ЖИ қызметтері бизнесіңіз туралы сұрақтарға қалай жауап беретінін тексеріңіз.', 'Бизнесіңіз аталған жауаптар', 'Жетіспейтін мәліметтер', 'Көрінуді жақсарту бойынша ұсыныстар', 'Тарифті қосып, алғашқы тексеруді бастаңыз.'],
    creators: ['Блогерлермен жұмыс «{plan}» тарифіне кіреді', 'Мекемеңізге жақын жердегі авторларды тауып, келісілген жарияланымдарды қадағалаңыз.', 'Жергілікті авторларды іріктеу', 'Ұсыныстар мен хабарлама нобайлары', 'Жарияланымдардың күйі', 'Таңдаған авторлармен жұмысты жалғастыру үшін тарифті қосыңыз.'],
  },
};

export function dashboardAcquisitionPlanCopy(language: Language, section: 'ai' | 'creators'): Preview {
  const [title, ...details] = previews[language][section];
  return [title.replace('{plan}', miniAppPaywallCopy[language][6]), ...details];
}
