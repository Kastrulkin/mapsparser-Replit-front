import type { Language } from './LanguageContext.logic';

export const miniAppPaywallCopy: Record<Language, readonly [
  required: string, preview: string, description: string, choose: string, close: string,
  maps: string, acquisition: string, management: string,
]> = {
  ru: ['Нужен тариф «{plan}»', 'Что доступно в этом разделе', 'Подключите тариф для выбранной точки, чтобы открыть раздел.', 'Выбрать тариф', 'Закрыть', 'Карты', 'Привлечение', 'Управление'],
  en: ['Requires the {plan} plan', 'See what’s in this section', 'Choose a plan for this location to unlock the section.', 'Choose a plan', 'Close', 'Maps', 'Acquisition', 'Management'],
  es: ['Necesitas el plan {plan}', 'Qué incluye esta sección', 'Elige un plan para esta sede y desbloquea la sección.', 'Elegir un plan', 'Cerrar', 'Mapas', 'Captación', 'Gestión'],
  fr: ['L’offre {plan} est requise', 'Ce que contient cette rubrique', 'Choisissez une offre pour cet établissement afin d’accéder à la rubrique.', 'Choisir une offre', 'Fermer', 'Cartes', 'Acquisition', 'Gestion'],
  de: ['Der Tarif {plan} ist erforderlich', 'Was dieser Bereich bietet', 'Wählen Sie für diesen Standort einen Tarif, um den Bereich freizuschalten.', 'Tarif wählen', 'Schließen', 'Karten', 'Kundengewinnung', 'Verwaltung'],
  el: ['Απαιτείται το πρόγραμμα «{plan}»', 'Τι περιλαμβάνει αυτή η ενότητα', 'Επιλέξτε πρόγραμμα για το συγκεκριμένο κατάστημα για να ανοίξετε την ενότητα.', 'Επιλογή προγράμματος', 'Κλείσιμο', 'Χάρτες', 'Προσέλκυση πελατών', 'Διαχείριση'],
  tr: ['{plan} planı gerekiyor', 'Bu bölümde neler var?', 'Bölümü açmak için bu şubeye bir plan seçin.', 'Plan seç', 'Kapat', 'Haritalar', 'Müşteri Kazanımı', 'Yönetim'],
  ar: ['يلزم الاشتراك في باقة «{plan}»', 'محتوى هذا القسم', 'اختر باقة لهذا الفرع لفتح القسم.', 'اختر باقة', 'إغلاق', 'الخرائط', 'استقطاب العملاء', 'الإدارة'],
  th: ['ต้องใช้แพ็กเกจ {plan}', 'ส่วนนี้มีอะไรบ้าง', 'เลือกแพ็กเกจสำหรับสาขานี้เพื่อเปิดใช้งานส่วนนี้', 'เลือกแพ็กเกจ', 'ปิด', 'แผนที่', 'หาลูกค้า', 'จัดการธุรกิจ'],
  hy: ['Անհրաժեշտ է «{plan}» փաթեթը', 'Ինչ կա այս բաժնում', 'Բաժինը բացելու համար ընտրեք փաթեթ այս մասնաճյուղի համար։', 'Ընտրել փաթեթ', 'Փակել', 'Քարտեզներ', 'Հաճախորդների ներգրավում', 'Կառավարում'],
  ha: ['Ana buƙatar tsarin {plan}', 'Abin da ke cikin wannan sashe', 'Zaɓi tsarin biyan kuɗi na wannan wurin don buɗe sashen.', 'Zaɓi tsarin biyan kuɗi', 'Rufe', 'Taswirori', 'Jawo kwastomomi', 'Gudanarwa'],
  kk: ['«{plan}» тарифі қажет', 'Бұл бөлімде не бар?', 'Бөлімді ашу үшін осы нүктеге тариф таңдаңыз.', 'Тариф таңдау', 'Жабу', 'Карталар', 'Клиент тарту', 'Басқару'],
};
