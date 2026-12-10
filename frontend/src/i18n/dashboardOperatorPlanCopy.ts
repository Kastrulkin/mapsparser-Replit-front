import type { Language } from './LanguageContext.logic';

type PlanPreview = readonly [title: string, hint: string, first: string, second: string, third: string, nextAction: string];

export const dashboardOperatorPlanCopy: Record<Language, { operator: PlanPreview; journal: PlanPreview }> = {
  ru: {
    operator: ['Оператор входит в тариф «Управление»', 'В Операторе собраны задачи, черновики и история запусков.', 'Единая очередь задач', 'Черновики с ручным подтверждением', 'Журнал запусков и ошибок', 'После подключения откройте задачу, которая требует вашего решения.'],
    journal: ['Рабочий журнал', 'Работа команды через Оператора', 'Наблюдения', 'Рекомендации', 'Правила владельца', 'Выберите тариф «Управление», чтобы открыть журнал.'],
  },
  en: {
    operator: ['Operator is included in the Management plan', 'Operator brings tasks, drafts, and run history together.', 'One task queue', 'Drafts for manual approval', 'Run and error history', 'Once the plan is active, open the first task that needs your decision.'],
    journal: ['Work journal', 'See what your team is working on in Operator.', 'Observations', 'Recommendations', 'Owner’s rules', 'Choose the Management plan to open the journal.'],
  },
  es: {
    operator: ['Operador está incluido en el plan Gestión', 'Operador reúne las tareas, los borradores y el historial de ejecuciones.', 'Una cola de tareas', 'Borradores para aprobación manual', 'Historial de ejecuciones y errores', 'Cuando actives el plan, abre la primera tarea que requiera tu decisión.'],
    journal: ['Registro de trabajo', 'Consulta el trabajo del equipo en Operador.', 'Observaciones', 'Recomendaciones', 'Reglas del propietario', 'Elige el plan Gestión para abrir el registro.'],
  },
  fr: {
    operator: ['Opérateur est inclus dans le forfait Gestion', 'Opérateur réunit les tâches, les brouillons et l’historique des exécutions.', 'Une file de tâches unique', 'Brouillons à valider manuellement', 'Historique des exécutions et des erreurs', 'Une fois le forfait activé, ouvrez la première tâche qui demande votre décision.'],
    journal: ['Journal de travail', 'Suivez le travail de votre équipe dans Opérateur.', 'Observations', 'Recommandations', 'Règles du propriétaire', 'Choisissez le forfait Gestion pour ouvrir le journal.'],
  },
  de: {
    operator: ['Operator ist im Tarif Management enthalten', 'Operator bündelt Aufgaben, Entwürfe und den Verlauf der Ausführungen.', 'Eine gemeinsame Aufgabenliste', 'Entwürfe zur manuellen Freigabe', 'Verlauf und Fehlerprotokoll', 'Öffnen Sie nach der Aktivierung die erste Aufgabe, die Ihre Entscheidung erfordert.'],
    journal: ['Arbeitsjournal', 'Sehen Sie, woran Ihr Team in Operator arbeitet.', 'Beobachtungen', 'Empfehlungen', 'Regeln des Inhabers', 'Wählen Sie den Tarif Management, um das Journal zu öffnen.'],
  },
  el: {
    operator: ['Ο Χειριστής περιλαμβάνεται στο πακέτο Διαχείριση', 'Ο Χειριστής συγκεντρώνει εργασίες, πρόχειρα και ιστορικό εκτελέσεων.', 'Ενιαία ουρά εργασιών', 'Πρόχειρα για χειροκίνητη έγκριση', 'Ιστορικό εκτελέσεων και σφαλμάτων', 'Μετά την ενεργοποίηση, ανοίξτε την πρώτη εργασία που χρειάζεται απόφασή σας.'],
    journal: ['Ημερολόγιο εργασίας', 'Δείτε τι κάνει η ομάδα σας στον Χειριστή.', 'Παρατηρήσεις', 'Προτάσεις', 'Κανόνες ιδιοκτήτη', 'Επιλέξτε το πακέτο Διαχείριση για να ανοίξετε το ημερολόγιο.'],
  },
  tr: {
    operator: ['Operatör, Yönetim planına dahildir', 'Operatör görevleri, taslakları ve çalışma geçmişini bir araya getirir.', 'Tek görev kuyruğu', 'Elle onaylanacak taslaklar', 'Çalışma ve hata geçmişi', 'Plan etkinleştikten sonra kararınızı bekleyen ilk görevi açın.'],
    journal: ['Çalışma günlüğü', 'Ekibinizin Operatör’de neler yaptığını görün.', 'Gözlemler', 'Öneriler', 'İşletme sahibinin kuralları', 'Günlüğü açmak için Yönetim planını seçin.'],
  },
  ar: {
    operator: ['المشغّل متاح ضمن باقة الإدارة', 'يجمع المشغّل المهام والمسودات وسجل التشغيل في مكان واحد.', 'قائمة مهام موحّدة', 'مسودات للموافقة اليدوية', 'سجل التشغيل والأخطاء', 'بعد تفعيل الباقة، افتح أول مهمة تحتاج إلى قرارك.'],
    journal: ['سجل العمل', 'تابع عمل فريقك في المشغّل.', 'الملاحظات', 'التوصيات', 'قواعد المالك', 'اختر باقة الإدارة لفتح السجل.'],
  },
  th: {
    operator: ['แพ็กเกจการจัดการมีตัวช่วยดำเนินงาน', 'ตัวช่วยดำเนินงานรวมงาน ฉบับร่าง และประวัติการทำงานไว้ด้วยกัน', 'คิวงานเดียว', 'ฉบับร่างที่ต้องอนุมัติด้วยตนเอง', 'ประวัติการทำงานและข้อผิดพลาด', 'หลังเปิดใช้แพ็กเกจ ให้เปิดงานแรกที่รอให้คุณตัดสินใจ'],
    journal: ['บันทึกการทำงาน', 'ดูว่าทีมกำลังทำอะไรในตัวช่วยดำเนินงาน', 'ข้อสังเกต', 'คำแนะนำ', 'กฎของเจ้าของธุรกิจ', 'เลือกแพ็กเกจการจัดการเพื่อเปิดบันทึก'],
  },
  hy: {
    operator: ['Օպերատորը ներառված է «Կառավարում» փաթեթում', 'Օպերատորը մի տեղում հավաքում է առաջադրանքները, սևագրերն ու գործարկումների պատմությունը։', 'Առաջադրանքների միասնական հերթ', 'Սևագրեր ձեռքով հաստատելու համար', 'Գործարկումների և սխալների պատմություն', 'Փաթեթը միացնելուց հետո բացեք ձեր որոշումը պահանջող առաջին առաջադրանքը։'],
    journal: ['Աշխատանքային մատյան', 'Դիտեք ձեր թիմի աշխատանքը Օպերատորում։', 'Դիտարկումներ', 'Առաջարկներ', 'Սեփականատիրոջ կանոններ', 'Մատյանը բացելու համար ընտրեք «Կառավարում» փաթեթը։'],
  },
  ha: {
    operator: ['Tsarin Gudanarwa ya haɗa da Mai Gudanar da Aiki', 'Mai Gudanar da Aiki yana tattara ayyuka, daftari da tarihin gudanarwa a wuri ɗaya.', 'Jerin ayyuka guda ɗaya', 'Daftarin da za ka amince da su da hannu', 'Tarihin gudanarwa da kurakurai', 'Bayan kunna tsarin, buɗe aikin farko da ke jiran shawararka.'],
    journal: ['Kundin aiki', 'Duba ayyukan ƙungiyarka a Mai Gudanar da Aiki.', 'Abubuwan da aka lura da su', 'Shawarwari', 'Dokokin mai kasuwanci', 'Zaɓi tsarin Gudanarwa don buɗe kundin.'],
  },
  kk: {
    operator: ['Оператор «Басқару» тарифіне кіреді', 'Оператор тапсырмаларды, нобайларды және іске қосу тарихын бір жерге жинайды.', 'Тапсырмалардың ортақ кезегі', 'Қолмен расталатын нобайлар', 'Іске қосу және қателер тарихы', 'Тариф қосылған соң, шешіміңізді күтетін бірінші тапсырманы ашыңыз.'],
    journal: ['Жұмыс журналы', 'Командаңыздың Оператордағы жұмысын қараңыз.', 'Бақылаулар', 'Ұсыныстар', 'Иесінің ережелері', 'Журналды ашу үшін «Басқару» тарифін таңдаңыз.'],
  },
};
