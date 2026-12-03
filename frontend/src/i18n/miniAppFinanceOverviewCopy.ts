import type { Language } from './LanguageContext.logic';

export const miniAppFinanceOverviewCopy: Record<Language, readonly [
  quality: string, revenue: string, ticket: string, profit: string, margin: string, expenses: string,
  occupancy: string, hours: string, idle: string, rebooking: string, nextVisit: string,
  trend: string, period: string, noChart: string, empty: string, emptyHint: string,
]> = {
  ru: ['Качество данных', 'Выручка', 'Средний чек', 'Прибыль', 'Маржа', 'Нужны данные о расходах', 'Загрузка', 'Нужны данные о рабочих часах', 'Простой: {hours} ч', 'Повторная запись', 'Следующий визит', 'Динамика выручки', 'За выбранный период', 'График появится после ввода выручки.', 'Финансовых данных пока нет', 'Добавьте выручку и расходы, чтобы увидеть первый отчёт.'],
  en: ['Data quality', 'Revenue', 'Average ticket', 'Profit', 'Margin', 'Add expense data', 'Utilization', 'Add working hours', 'Idle time: {hours} h', 'Rebooking', 'Next visit', 'Revenue trend', 'For the selected period', 'The chart will appear once you enter revenue.', 'No financial data yet', 'Add revenue and expenses to see your first report.'],
  es: ['Calidad de los datos', 'Ingresos', 'Ticket medio', 'Beneficio', 'Margen', 'Añade los gastos', 'Ocupación', 'Añade las horas de trabajo', 'Tiempo sin actividad: {hours} h', 'Nueva reserva', 'Próxima visita', 'Evolución de los ingresos', 'En el período seleccionado', 'El gráfico aparecerá cuando introduzcas los ingresos.', 'Aún no hay datos financieros', 'Añade los ingresos y los gastos para ver tu primer informe.'],
  fr: ['Qualité des données', 'Chiffre d’affaires', 'Panier moyen', 'Bénéfice', 'Marge', 'Ajoutez les dépenses', 'Occupation', 'Ajoutez les heures de travail', 'Temps inoccupé : {hours} h', 'Reprise de rendez-vous', 'Prochaine visite', 'Évolution du chiffre d’affaires', 'Sur la période sélectionnée', 'Le graphique apparaîtra une fois le chiffre d’affaires renseigné.', 'Pas encore de données financières', 'Ajoutez le chiffre d’affaires et les dépenses pour voir votre premier rapport.'],
  de: ['Datenqualität', 'Umsatz', 'Durchschnittsbon', 'Gewinn', 'Marge', 'Ausgaben erfassen', 'Auslastung', 'Arbeitsstunden erfassen', 'Leerlauf: {hours} Std.', 'Wiederbuchung', 'Nächster Besuch', 'Umsatzentwicklung', 'Für den gewählten Zeitraum', 'Das Diagramm erscheint, sobald Sie Umsätze erfassen.', 'Noch keine Finanzdaten', 'Erfassen Sie Umsatz und Ausgaben für Ihren ersten Bericht.'],
  el: ['Ποιότητα δεδομένων', 'Έσοδα', 'Μέση αξία απόδειξης', 'Κέρδος', 'Περιθώριο', 'Προσθέστε τα έξοδα', 'Πληρότητα', 'Προσθέστε τις ώρες εργασίας', 'Αδράνεια: {hours} ώρ.', 'Νέο ραντεβού', 'Επόμενη επίσκεψη', 'Εξέλιξη εσόδων', 'Για την επιλεγμένη περίοδο', 'Το γράφημα θα εμφανιστεί μόλις καταχωρίσετε έσοδα.', 'Δεν υπάρχουν ακόμη οικονομικά δεδομένα', 'Προσθέστε έσοδα και έξοδα για να δείτε την πρώτη αναφορά.'],
  tr: ['Veri kalitesi', 'Gelir', 'Ortalama fiş tutarı', 'Kâr', 'Kâr marjı', 'Giderleri ekleyin', 'Doluluk', 'Çalışma saatlerini ekleyin', 'Boş süre: {hours} sa.', 'Yeniden randevu', 'Sonraki ziyaret', 'Gelir eğilimi', 'Seçilen dönem için', 'Geliri girdiğinizde grafik görünür.', 'Henüz finansal veri yok', 'İlk raporunuzu görmek için gelir ve giderleri ekleyin.'],
  ar: ['جودة البيانات', 'الإيرادات', 'متوسط قيمة الإيصال', 'الربح', 'الهامش', 'أضف المصروفات', 'الإشغال', 'أضف ساعات العمل', 'وقت الخمول: {hours} ساعة', 'إعادة الحجز', 'الزيارة التالية', 'تطور الإيرادات', 'للفترة المحدّدة', 'سيظهر الرسم البياني عند إدخال الإيرادات.', 'لا توجد بيانات مالية بعد', 'أضف الإيرادات والمصروفات لعرض تقريرك الأول.'],
  th: ['คุณภาพข้อมูล', 'รายได้', 'ยอดเฉลี่ยต่อใบเสร็จ', 'กำไร', 'อัตรากำไร', 'เพิ่มข้อมูลค่าใช้จ่าย', 'อัตราการใช้งาน', 'เพิ่มชั่วโมงทำงาน', 'เวลาว่าง: {hours} ชม.', 'นัดหมายซ้ำ', 'การเข้ารับบริการครั้งถัดไป', 'แนวโน้มรายได้', 'ในช่วงเวลาที่เลือก', 'กราฟจะแสดงเมื่อกรอกรายได้แล้ว', 'ยังไม่มีข้อมูลการเงิน', 'เพิ่มรายได้และค่าใช้จ่ายเพื่อดูรายงานแรก'],
  hy: ['Տվյալների որակ', 'Հասույթ', 'Միջին կտրոն', 'Շահույթ', 'Մարժա', 'Ավելացրեք ծախսերը', 'Զբաղվածություն', 'Ավելացրեք աշխատանքային ժամերը', 'Պարապուրդ՝ {hours} ժ', 'Կրկնակի ամրագրում', 'Հաջորդ այցը', 'Հասույթի փոփոխությունը', 'Ընտրված ժամանակահատվածում', 'Գծապատկերը կհայտնվի հասույթը մուտքագրելուց հետո։', 'Ֆինանսական տվյալներ դեռ չկան', 'Ավելացրեք հասույթն ու ծախսերը՝ առաջին հաշվետվությունը տեսնելու համար։'],
  ha: ['Ingancin bayanai', 'Kuɗin shiga', 'Matsakaicin kuɗin rasit', 'Riba', 'Kason riba', 'Ƙara bayanan kashe kuɗi', 'Yawan amfani', 'Ƙara awannin aiki', 'Lokacin da babu aiki: awa {hours}', 'Sake yin alƙawari', 'Ziyara ta gaba', 'Sauyin kuɗin shiga', 'A lokacin da aka zaɓa', 'Jadawalin zai bayyana bayan ka shigar da kuɗin shiga.', 'Babu bayanan kuɗi tukuna', 'Ƙara kuɗin shiga da kashewa don ganin rahotonka na farko.'],
  kk: ['Деректер сапасы', 'Түсім', 'Орташа чек', 'Пайда', 'Маржа', 'Шығын деректерін қосыңыз', 'Жүктеме', 'Жұмыс сағаттарын қосыңыз', 'Бос уақыт: {hours} сағ', 'Қайта жазылу', 'Келесі келу', 'Түсім динамикасы', 'Таңдалған кезеңде', 'Түсімді енгізгеннен кейін график пайда болады.', 'Қаржы деректері әзірге жоқ', 'Алғашқы есепті көру үшін түсім мен шығындарды қосыңыз.'],
};

export const financeActionImpactCopy: Record<Language, readonly [title: string, count: string, empty: string]> = {
  ru: ['Что изменилось после действий', 'Выполнено действий', 'Для сравнения нужны данные за два сопоставимых периода.'],
  en: ['What changed after your actions', 'Completed actions', 'A comparison needs data from two comparable periods.'],
  es: ['Qué cambió después de tus acciones', 'Acciones completadas', 'Para comparar hacen falta datos de dos períodos comparables.'],
  fr: ['Ce qui a changé après vos actions', 'Actions terminées', 'La comparaison nécessite des données sur deux périodes comparables.'],
  de: ['Was sich nach Ihren Maßnahmen geändert hat', 'Abgeschlossene Maßnahmen', 'Für einen Vergleich sind Daten aus zwei vergleichbaren Zeiträumen nötig.'],
  el: ['Τι άλλαξε μετά τις ενέργειές σας', 'Ολοκληρωμένες ενέργειες', 'Για τη σύγκριση χρειάζονται δεδομένα από δύο συγκρίσιμες περιόδους.'],
  tr: ['İşlemlerinizden sonra neler değişti?', 'Tamamlanan işlemler', 'Karşılaştırma için karşılaştırılabilir iki dönemin verileri gerekir.'],
  ar: ['ما الذي تغيّر بعد إجراءاتك؟', 'الإجراءات المكتملة', 'تتطلب المقارنة بيانات من فترتين قابلتين للمقارنة.'],
  th: ['สิ่งที่เปลี่ยนไปหลังดำเนินการ', 'การดำเนินการที่เสร็จแล้ว', 'การเปรียบเทียบต้องใช้ข้อมูลจากสองช่วงเวลาที่เทียบกันได้'],
  hy: ['Ի՞նչ փոխվեց ձեր գործողություններից հետո', 'Ավարտված գործողություններ', 'Համեմատության համար անհրաժեշտ են երկու համադրելի ժամանակահատվածների տվյալներ։'],
  ha: ['Abin da ya canza bayan matakanka', 'Matakan da aka kammala', 'Ana buƙatar bayanan lokuta biyu masu kama da juna don kwatantawa.'],
  kk: ['Әрекеттерден кейін не өзгерді?', 'Орындалған әрекеттер', 'Салыстыру үшін өзара салыстыруға болатын екі кезеңнің деректері қажет.'],
};

export const financeOverviewRecommendationsCopy: Record<Language, readonly [
  attention: string, intro: string, tasks: string, next: string, addData: string, addHint: string, openTasks: string,
]> = {
  ru: ['На что обратить внимание', 'Проверьте неявки, повторные записи и загрузку рабочих мест.', 'Задачи', 'Следующий шаг', 'Дополните финансовые данные', 'Добавьте выручку, расходы и данные о команде.', 'Открыть задачи'],
  en: ['What to look at first', 'Check no-shows, rebooking, and workstation utilization.', 'Tasks', 'Next step', 'Complete your financial data', 'Add revenue, expenses, and team data.', 'Open tasks'],
  es: ['Qué revisar primero', 'Revisa las inasistencias, las nuevas reservas y la ocupación de los puestos.', 'Tareas', 'Siguiente paso', 'Completa los datos financieros', 'Añade ingresos, gastos y datos del equipo.', 'Abrir tareas'],
  fr: ['À vérifier en priorité', 'Vérifiez les absences, les reprises de rendez-vous et l’occupation des postes.', 'Tâches', 'Prochaine étape', 'Complétez vos données financières', 'Ajoutez le chiffre d’affaires, les dépenses et les données de l’équipe.', 'Ouvrir les tâches'],
  de: ['Was Sie zuerst prüfen sollten', 'Prüfen Sie ausgefallene Termine, Wiederbuchungen und die Arbeitsplatzauslastung.', 'Aufgaben', 'Nächster Schritt', 'Finanzdaten vervollständigen', 'Erfassen Sie Umsatz, Ausgaben und Teamdaten.', 'Aufgaben öffnen'],
  el: ['Τι να ελέγξετε πρώτα', 'Ελέγξτε τις απουσίες, τα νέα ραντεβού και τη χρήση θέσεων εργασίας.', 'Εργασίες', 'Επόμενο βήμα', 'Συμπληρώστε τα οικονομικά στοιχεία', 'Προσθέστε έσοδα, έξοδα και στοιχεία ομάδας.', 'Άνοιγμα εργασιών'],
  tr: ['Önce neleri kontrol etmeli?', 'Gelinen ve kaçırılan randevuları, yeniden randevuları ve çalışma alanı doluluğunu inceleyin.', 'Görevler', 'Sonraki adım', 'Finansal verileri tamamlayın', 'Gelir, gider ve ekip bilgilerini ekleyin.', 'Görevleri aç'],
  ar: ['ما الذي تراجعه أولًا؟', 'راجع المواعيد الفائتة وإعادة الحجز وإشغال محطات العمل.', 'المهام', 'الخطوة التالية', 'أكمل البيانات المالية', 'أضف الإيرادات والمصروفات وبيانات الفريق.', 'فتح المهام'],
  th: ['สิ่งที่ควรตรวจสอบก่อน', 'ตรวจสอบการไม่มาตามนัด การนัดซ้ำ และการใช้งานจุดให้บริการ', 'งาน', 'ขั้นตอนถัดไป', 'กรอกข้อมูลการเงินให้ครบ', 'เพิ่มรายได้ ค่าใช้จ่าย และข้อมูลทีม', 'เปิดรายการงาน'],
  hy: ['Ի՞նչ ստուգել առաջին հերթին', 'Ստուգեք չներկայանալու դեպքերը, կրկնակի ամրագրումները և աշխատատեղերի զբաղվածությունը։', 'Առաջադրանքներ', 'Հաջորդ քայլը', 'Լրացրեք ֆինանսական տվյալները', 'Ավելացրեք հասույթը, ծախսերը և թիմի տվյալները։', 'Բացել առաջադրանքները'],
  ha: ['Abin da za ka duba da farko', 'Duba rashin halartar alƙawari, sake yin alƙawari da amfani da wuraren aiki.', 'Ayyuka', 'Mataki na gaba', 'Cika bayanan kuɗi', 'Ƙara kuɗin shiga, kuɗaɗen kashewa da bayanan ma’aikata.', 'Buɗe ayyuka'],
  kk: ['Алдымен нені тексеру керек?', 'Келмей қалуды, қайта жазылуды және жұмыс орындарының жүктемесін тексеріңіз.', 'Тапсырмалар', 'Келесі қадам', 'Қаржы деректерін толықтырыңыз', 'Түсімді, шығындарды және команда деректерін қосыңыз.', 'Тапсырмаларды ашу'],
};

export const financeAttentionCopy: Record<Language, readonly [
  noShow: string, noShowImpact: string, rebooking: string, rebookingImpact: string,
  occupancy: string, occupancyImpact: string,
]> = {
  ru: ['Клиенты пропускают визиты', 'Забронированное время не приносит выручки.', 'Клиенты уходят без следующей записи', 'После визита следующий приём остаётся незапланированным.', 'Часть рабочих часов простаивает', 'Места готовы к работе, но на часть времени записей нет.'],
  en: ['Clients are missing appointments', 'Time held for missed appointments brings in no revenue.', 'Clients leave without rebooking', 'Their next visit is still unscheduled when they leave.', 'Some workstations sit idle', 'Available chairs or rooms have gaps in their schedules.'],
  es: ['Hay clientes que faltan a sus citas', 'El tiempo reservado para esas citas no genera ingresos.', 'Los clientes se van sin reservar otra cita', 'Su próxima visita queda sin programar.', 'Hay puestos de trabajo sin usar', 'Quedan horas libres en las agendas de los puestos y las cabinas.'],
  fr: ['Des clients manquent leur rendez-vous', 'Les créneaux réservés pour ces rendez-vous ne rapportent rien.', 'Des clients repartent sans reprendre rendez-vous', 'Leur prochaine visite reste à planifier.', 'Certains postes restent inutilisés', 'Il reste des créneaux libres pour les fauteuils ou les cabines disponibles.'],
  de: ['Kunden verpassen ihre Termine', 'Die dafür reservierte Zeit bringt keinen Umsatz.', 'Kunden gehen ohne Folgetermin', 'Beim Verlassen steht der nächste Besuch noch nicht fest.', 'Einige Arbeitsplätze bleiben frei', 'Für verfügbare Plätze oder Räume bleiben Zeiten ungebucht.'],
  el: ['Πελάτες χάνουν τα ραντεβού τους', 'Οι ώρες που είχαν δεσμευτεί για αυτά τα ραντεβού δεν αποφέρουν έσοδα.', 'Πελάτες φεύγουν χωρίς νέο ραντεβού', 'Η επόμενη επίσκεψή τους μένει χωρίς προγραμματισμό.', 'Ορισμένες θέσεις εργασίας μένουν κενές', 'Υπάρχουν κενές ώρες στις διαθέσιμες θέσεις ή αίθουσες.'],
  tr: ['Müşteriler randevularına gelmiyor', 'Bu randevular için ayrılan süre gelir getirmiyor.', 'Müşteriler yeni randevu almadan ayrılıyor', 'Bir sonraki ziyaretleri henüz planlanmamış oluyor.', 'Bazı çalışma alanları boş kalıyor', 'Kullanıma hazır koltuk ve odaların takviminde boş saatler var.'],
  ar: ['بعض العملاء يتغيبون عن مواعيدهم', 'الوقت المحجوز لهذه المواعيد لا يحقق إيرادات.', 'عملاء يغادرون من دون حجز موعد جديد', 'تبقى زيارتهم القادمة بلا موعد.', 'بعض أماكن العمل تبقى شاغرة', 'هناك أوقات بلا حجوزات في الكراسي أو الغرف المتاحة.'],
  th: ['ลูกค้าบางรายไม่มาตามนัด', 'ช่วงเวลาที่กันไว้ให้ลูกค้าเหล่านี้ไม่สร้างรายได้', 'ลูกค้ากลับโดยไม่ได้นัดครั้งถัดไป', 'หลังจบบริการยังไม่มีวันนัดครั้งต่อไป', 'จุดให้บริการบางแห่งว่าง', 'เก้าอี้หรือห้องที่พร้อมให้บริการยังมีช่วงเวลาที่ไม่มีคิว'],
  hy: ['Հաճախորդները բաց են թողնում ամրագրած այցերը', 'Այդ այցերի համար պահված ժամանակը եկամուտ չի բերում։', 'Հաճախորդները հեռանում են առանց նոր ամրագրման', 'Նրանց հաջորդ այցը մնում է չպլանավորված։', 'Որոշ աշխատատեղեր մնում են ազատ', 'Հասանելի աթոռների կամ սենյակների ժամանակացույցում ազատ ժամեր կան։'],
  ha: ['Wasu kwastomomi ba sa zuwa lokacin alƙawari', 'Lokacin da aka ware musu ba ya kawo kuɗin shiga.', 'Kwastomomi suna tafiya ba tare da sabon alƙawari ba', 'Ba a shirya ziyararsu ta gaba ba.', 'Wasu wuraren aiki suna zaman banza', 'Akwai lokutan da ba a yi rajista ba a kujeru ko ɗakunan da ake da su.'],
  kk: ['Кей клиенттер жазылған уақытта келмейді', 'Оларға бөлінген уақыт түсім әкелмейді.', 'Клиенттер келесі қабылдауға жазылмай кетеді', 'Олардың келесі келетін уақыты белгіленбей қалады.', 'Кей жұмыс орындары бос тұрады', 'Бос креслолар мен кабинеттердің кестесінде жазылмаған сағаттар бар.'],
};
