import type { Language } from '@/i18n/LanguageContext.logic';

type MapsCopy = readonly [facts: string, evidence: string, noAudit: string, connected: string];

export const demoMapsCopy: Record<Language, MapsCopy> = {
  ru: ['Рейтинг {rating} · 90 отзывов · 3 источника', 'В учебных данных всего 90 отзывов. В демоверсии можно прочитать несколько из них.', 'Свежий аудит ещё не получен.', 'Подключены источники карточек бизнеса'],
  en: ['Rating {rating} · 90 reviews · 3 sources', 'The sample listings have 90 reviews in total. You can read a selection in the demo.', 'A new audit is still pending.', 'Business listing sources connected'],
  es: ['Valoración de {rating} · 90 reseñas · 3 fuentes', 'Las fichas de ejemplo tienen 90 reseñas en total. Puedes leer algunas en la demo.', 'La nueva auditoría aún está pendiente.', 'Fuentes de las fichas conectadas'],
  fr: ['Note de {rating} · 90 avis · 3 sources', 'Les fiches d’exemple comptent 90 avis au total. Vous pouvez en lire quelques-uns dans la démo.', 'Le nouvel audit est en attente.', 'Sources des fiches d’établissement connectées'],
  de: ['Bewertung {rating} · 90 Rezensionen · 3 Quellen', 'Die Beispieleinträge haben insgesamt 90 Rezensionen. Eine Auswahl davon können Sie in der Demo lesen.', 'Die neue Analyse steht noch aus.', 'Quellen für Unternehmenseinträge verbunden'],
  kk: ['Рейтинг {rating} · 90 пікір · 3 дереккөз', 'Оқу деректерінде барлығы 90 пікір бар. Демо нұсқасында олардың бірнешеуін оқуға болады.', 'Жаңа аудит нәтижесі әлі дайын емес.', 'Бизнес карточкаларының дереккөздері қосылды'],
  tr: ['Puan {rating} · 90 yorum · 3 kaynak', 'Örnek profillerde toplam 90 yorum var. Bazılarını demoda okuyabilirsin.', 'Yeni analiz henüz hazır değil.', 'İşletme profillerinin kaynakları bağlandı'],
  el: ['Βαθμολογία {rating} · 90 κριτικές · 3 πηγές', 'Οι καταχωρίσεις του παραδείγματος έχουν συνολικά 90 κριτικές. Μπορείτε να διαβάσετε μερικές στη δοκιμαστική έκδοση.', 'Ο νέος έλεγχος εκκρεμεί.', 'Συνδέθηκαν οι πηγές των καταχωρίσεων'],
  ar: ['التقييم {rating} · 90 مراجعة · 3 مصادر', 'تضم الملفات في المثال 90 مراجعة إجمالًا. يمكنك قراءة بعضها في النسخة التجريبية.', 'التدقيق الجديد قيد الانتظار.', 'تم ربط مصادر ملفات النشاط التجاري'],
  ha: ['Kima {rating} · Sharhi 90 · Majiya 3', 'Bayanan kasuwancin na misali suna da sharhi 90 gaba ɗaya. Za ka iya karanta wasu a gwajin.', 'Har yanzu ana jiran sabon bincike.', 'An haɗa majiyoyin bayanan kasuwancin'],
  hy: ['Գնահատականը՝ {rating} · 90 կարծիք · 3 աղբյուր', 'Օրինակի էջերում ընդհանուր առմամբ 90 կարծիք կա։ Դրանցից մի քանիսը կարող եք կարդալ փորձնական տարբերակում։', 'Նոր ստուգման արդյունքը դեռ պատրաստ չէ։', 'Բիզնեսի էջերի տվյալների աղբյուրները միացված են'],
  th: ['คะแนน {rating} · 90 รีวิว · 3 แหล่งข้อมูล', 'โปรไฟล์ตัวอย่างมีรีวิวทั้งหมด 90 รายการ คุณอ่านบางรายการได้ในเดโม', 'ยังรอผลตรวจรอบใหม่', 'เชื่อมต่อแหล่งข้อมูลโปรไฟล์ธุรกิจแล้ว'],
};
