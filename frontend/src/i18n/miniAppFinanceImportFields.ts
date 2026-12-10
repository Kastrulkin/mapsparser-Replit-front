import type { Language } from './LanguageContext.logic';
import { financeManualFieldLabels, financeManualFormCopy } from './miniAppFinanceManualCopy';
import { financeTransactionsCopy } from './financeTransactionsCopy';
import { miniAppFinanceNavigationCopy } from './miniAppFinanceNavigationCopy';

const copy: Record<Language, readonly [
  manual: string, sales: string, workplaces: string, statistics: string, record: string, operation: string,
  start: string, end: string, bookedMinutes: string, availableMinutes: string, externalId: string,
  completed: string, completedWithErrors: string, failed: string, processing: string, income: string, expense: string,
]> = {
  ru: ['Ручная таблица LocalOS', 'Продажи YCLIENTS / Altegio', 'Кресла и кабинеты', 'Статистика YCLIENTS / Altegio', 'Тип записи', 'Тип операции', 'Начало периода', 'Конец периода', 'Занято минут', 'Доступно минут', 'Внешний идентификатор', 'Завершён', 'Завершён с ошибками', 'Ошибка', 'В работе', 'Доход', 'Расход'],
  en: ['LocalOS manual spreadsheet', 'YCLIENTS / Altegio sales', 'Chairs and treatment rooms', 'YCLIENTS / Altegio statistics', 'Record type', 'Transaction type', 'Period start', 'Period end', 'Booked minutes', 'Available minutes', 'External ID', 'Completed', 'Completed with errors', 'Failed', 'Processing', 'Income', 'Expense'],
  es: ['Hoja de cálculo manual de LocalOS', 'Ventas de YCLIENTS / Altegio', 'Sillones y cabinas', 'Estadísticas de YCLIENTS / Altegio', 'Tipo de registro', 'Tipo de operación', 'Inicio del período', 'Fin del período', 'Minutos reservados', 'Minutos disponibles', 'Identificador externo', 'Completado', 'Completado con errores', 'Error', 'En curso', 'Ingreso', 'Gasto'],
  fr: ['Tableau LocalOS à remplir', 'Ventes YCLIENTS / Altegio', 'Fauteuils et cabines', 'Statistiques YCLIENTS / Altegio', 'Type de ligne', 'Type d’opération', 'Début de la période', 'Fin de la période', 'Minutes réservées', 'Minutes disponibles', 'Identifiant externe', 'Terminé', 'Terminé avec des erreurs', 'Échec', 'En cours', 'Recette', 'Dépense'],
  de: ['LocalOS-Tabelle zum Ausfüllen', 'Verkäufe aus YCLIENTS / Altegio', 'Stühle und Behandlungsräume', 'Statistik aus YCLIENTS / Altegio', 'Art des Datensatzes', 'Buchungsart', 'Zeitraumbeginn', 'Zeitraumende', 'Gebuchte Minuten', 'Verfügbare Minuten', 'Externe ID', 'Abgeschlossen', 'Mit Fehlern abgeschlossen', 'Fehlgeschlagen', 'In Bearbeitung', 'Einnahme', 'Ausgabe'],
  el: ['Πίνακας LocalOS για χειροκίνητη συμπλήρωση', 'Πωλήσεις YCLIENTS / Altegio', 'Καρέκλες και αίθουσες περιποίησης', 'Στατιστικά YCLIENTS / Altegio', 'Τύπος εγγραφής', 'Τύπος συναλλαγής', 'Έναρξη περιόδου', 'Λήξη περιόδου', 'Κρατημένα λεπτά', 'Διαθέσιμα λεπτά', 'Εξωτερικό αναγνωριστικό', 'Ολοκληρώθηκε', 'Ολοκληρώθηκε με σφάλματα', 'Απέτυχε', 'Σε εξέλιξη', 'Έσοδο', 'Έξοδο'],
  tr: ['Elle doldurulan LocalOS tablosu', 'YCLIENTS / Altegio satışları', 'Koltuklar ve bakım odaları', 'YCLIENTS / Altegio istatistikleri', 'Kayıt türü', 'İşlem türü', 'Dönem başlangıcı', 'Dönem sonu', 'Dolu dakikalar', 'Uygun dakikalar', 'Harici kimlik', 'Tamamlandı', 'Hatalarla tamamlandı', 'Başarısız', 'İşleniyor', 'Gelir', 'Gider'],
  ar: ['جدول LocalOS للتعبئة اليدوية', 'مبيعات YCLIENTS / Altegio', 'الكراسي وغرف العناية', 'إحصاءات YCLIENTS / Altegio', 'نوع السجل', 'نوع المعاملة', 'بداية الفترة', 'نهاية الفترة', 'الدقائق المحجوزة', 'الدقائق المتاحة', 'المعرّف الخارجي', 'اكتمل', 'اكتمل مع أخطاء', 'فشل', 'قيد المعالجة', 'إيراد', 'مصروف'],
  th: ['ตาราง LocalOS สำหรับกรอกเอง', 'ยอดขายจาก YCLIENTS / Altegio', 'เก้าอี้และห้องให้บริการ', 'สถิติจาก YCLIENTS / Altegio', 'ประเภทข้อมูล', 'ประเภทธุรกรรม', 'เริ่มช่วงเวลา', 'สิ้นสุดช่วงเวลา', 'นาทีที่จองแล้ว', 'นาทีที่เปิดให้จอง', 'รหัสจากระบบภายนอก', 'เสร็จแล้ว', 'เสร็จแล้วแต่มีข้อผิดพลาด', 'ไม่สำเร็จ', 'กำลังประมวลผล', 'รายได้', 'ค่าใช้จ่าย'],
  hy: ['Ձեռքով լրացվող LocalOS աղյուսակ', 'YCLIENTS / Altegio վաճառքներ', 'Աթոռներ և սպասարկման սենյակներ', 'YCLIENTS / Altegio վիճակագրություն', 'Գրառման տեսակ', 'Գործարքի տեսակ', 'Ժամանակահատվածի սկիզբ', 'Ժամանակահատվածի ավարտ', 'Ամրագրված րոպեներ', 'Հասանելի րոպեներ', 'Արտաքին նույնացուցիչ', 'Ավարտված է', 'Ավարտված է սխալներով', 'Չհաջողվեց', 'Մշակվում է', 'Եկամուտ', 'Ծախս'],
  ha: ['Teburin LocalOS da ake cikawa da hannu', 'Cinikin YCLIENTS / Altegio', 'Kujeru da ɗakunan hidima', 'Ƙididdigar YCLIENTS / Altegio', 'Nau’in rajista', 'Nau’in ma’amala', 'Farkon lokaci', 'Ƙarshen lokaci', 'Mintunan da aka tanada', 'Mintunan da ake da su', 'Lambar tantancewa ta waje', 'An kammala', 'An kammala da kurakurai', 'An kasa', 'Ana sarrafawa', 'Kuɗin shiga', 'Kuɗin kashewa'],
  kk: ['Қолмен толтырылатын LocalOS кестесі', 'YCLIENTS / Altegio сатылымдары', 'Креслолар мен кабинеттер', 'YCLIENTS / Altegio статистикасы', 'Жазба түрі', 'Операция түрі', 'Кезеңнің басы', 'Кезеңнің соңы', 'Жазылған минуттар', 'Қолжетімді минуттар', 'Сыртқы идентификатор', 'Аяқталды', 'Қателермен аяқталды', 'Сәтсіз аяқталды', 'Өңделіп жатыр', 'Кіріс', 'Шығыс'],
};

export function financeImportDisplay(language: Language) {
  const [manual, sales, workplaces, statistics, record, operation, start, end, bookedMinutes,
    availableMinutes, externalId, completed, partial, failed, processing, income, expense] = copy[language];
  const [revenue, , , materials, , , service, category, visits, price, duration, payout, staff,
    role, booked, available, noShows, rebookings, workplace, grossProfit] = financeManualFieldLabels[language];
  const [, , , , , , , , , kind, chair, room, table, other] = financeManualFormCopy[language];
  const [, , , comment, , , , , , , , , , , , , , date, amount] = financeTransactionsCopy[language];
  const [, , entry, services, team, locations] = miniAppFinanceNavigationCopy[language];
  return {
    templates: new Map([['manual', manual], ['yclients', sales], ['workplaces', workplaces], ['yclients_stats', statistics]]),
    fields: new Map([
      ['record_type', record], ['date', date], ['type', operation], ['category', category],
      ['amount', amount], ['comment', comment], ['service_name', service], ['staff_name', staff],
      ['role', role], ['workplace_name', workplace], ['workplace_type', kind], ['period_start', start],
      ['period_end', end], ['revenue', revenue], ['visits_count', visits], ['avg_price', price],
      ['duration_minutes', duration], ['material_cost', materials], ['staff_payout', payout],
      ['booked_hours', booked], ['available_hours', available], ['booked_minutes', bookedMinutes],
      ['available_minutes', availableMinutes], ['no_show_count', noShows], ['rebooking_count', rebookings],
      ['gross_profit', grossProfit], ['external_id', externalId],
    ]),
    statuses: new Map([
      ['completed', completed], ['completed_with_errors', partial], ['failed', failed], ['error', failed],
      ['processing', processing], ['running', processing],
    ]),
    recordTypes: new Map([['entry', entry], ['service', services], ['staff', team], ['workplace', locations]]),
    transactionTypes: new Map([['revenue', income], ['expense', expense]]),
    workplaceTypes: new Map([['hair_chair', chair], ['beauty_room', room], ['table', table], ['other', other]]),
  };
}
