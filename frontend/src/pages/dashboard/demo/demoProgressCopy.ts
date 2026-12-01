import type { Language } from '@/i18n/LanguageContext.logic';

type Facts = readonly [content: string, partnership: string, automation: string, upsells: string, source: string];

export const demoProgressCopy: Record<Language, Facts> = {
  ru: ['1 черновик · 0 публикаций', '1 предложение · не отправлено', '3 учебные задачи · нужна проверка', '1 пример допродажи · эффект не измерен', 'Источник: учебный пример LocalOS'],
  en: ['1 draft · 0 posts published', '1 offer · not sent', '3 demo tasks · awaiting review', '1 upsell example · impact not measured', 'Source: LocalOS sample data'],
  es: ['1 borrador · 0 publicaciones', '1 propuesta · sin enviar', '3 tareas de ejemplo · pendientes de revisión', '1 ejemplo de venta adicional · impacto sin medir', 'Fuente: datos de ejemplo de LocalOS'],
  fr: ['1 brouillon · 0 publication', '1 proposition · non envoyée', '3 tâches de démonstration · à vérifier', '1 exemple de vente additionnelle · effet non mesuré', 'Source : données d’exemple de LocalOS'],
  de: ['1 Entwurf · 0 veröffentlichte Beiträge', '1 Angebot · nicht gesendet', '3 Demo-Aufgaben · Prüfung ausstehend', '1 Beispiel für Zusatzverkauf · Wirkung nicht gemessen', 'Quelle: Beispieldaten von LocalOS'],
  kk: ['1 мәтін жобасы · 0 жарияланым', '1 ұсыныс · жіберілмеген', '3 оқу тапсырмасы · тексеру қажет', '1 қосымша сату мысалы · әсері өлшенбеген', 'Дереккөз: LocalOS оқу деректері'],
  tr: ['1 taslak · yayımlanan gönderi yok', '1 teklif · gönderilmedi', '3 demo görevi · inceleme bekliyor', '1 ek satış örneği · etkisi ölçülmedi', 'Kaynak: LocalOS örnek verileri'],
  el: ['1 προσχέδιο · 0 δημοσιεύσεις', '1 πρόταση · δεν στάλθηκε', '3 δοκιμαστικές εργασίες · εκκρεμεί έλεγχος', '1 παράδειγμα πρόσθετης πώλησης · ο αντίκτυπος δεν μετρήθηκε', 'Πηγή: δεδομένα παραδείγματος του LocalOS'],
  ar: ['مسودة واحدة · لم يُنشر أي منشور', 'عرض واحد · لم يُرسل', '3 مهام تجريبية · بانتظار المراجعة', 'مثال واحد على البيع الإضافي · لم يُقَس الأثر', 'المصدر: بيانات توضيحية من LocalOS'],
  ha: ['Daftari 1 · ba a wallafa komai ba', 'Tayi 1 · ba a aika ba', 'Ayyukan gwaji 3 · suna jiran dubawa', 'Misalin ƙarin sayarwa 1 · ba a auna tasirinsa ba', 'Tushe: bayanan misali na LocalOS'],
  hy: ['1 սևագիր · 0 հրապարակում', '1 առաջարկ · չի ուղարկվել', '3 փորձնական առաջադրանք · ստուգման են սպասում', 'Լրացուցիչ վաճառքի 1 օրինակ · ազդեցությունը չի չափվել', 'Աղբյուրը՝ LocalOS-ի փորձնական տվյալներ'],
  th: ['แบบร่าง 1 รายการ · ยังไม่ได้เผยแพร่', 'ข้อเสนอ 1 รายการ · ยังไม่ได้ส่ง', 'งานตัวอย่าง 3 รายการ · รอตรวจสอบ', 'ตัวอย่างการขายเพิ่ม 1 รายการ · ยังไม่ได้วัดผล', 'ที่มา: ข้อมูลตัวอย่างของ LocalOS'],
};
