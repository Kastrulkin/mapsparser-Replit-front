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

export const miniAppScreenIntroCopy: Record<Language, readonly [
  feedTitle: string, feedDescription: string, reviewsDescription: string,
  resultsDescription: string, chatDescription: string,
]> = {
  ru: ['Лента', 'Что обсуждают в вашей отрасли.', 'Новые отзывы и черновики ответов.', 'Что уже сделано и какие результаты можно измерить.', 'Задачи, согласования и результаты работы.'],
  en: ['Feed', 'What people in your industry are talking about.', 'New reviews and draft replies.', 'See what’s been done and which results you can measure.', 'Tasks, approvals, and results.'],
  es: ['Novedades', 'De qué se habla en tu sector.', 'Reseñas nuevas y borradores de respuesta.', 'Consulta qué se ha hecho y qué resultados puedes medir.', 'Tareas, aprobaciones y resultados.'],
  fr: ['Fil d’actualité', 'Les sujets dont parle votre secteur.', 'Nouveaux avis et brouillons de réponse.', 'Les actions réalisées et les résultats que vous pouvez mesurer.', 'Tâches, validations et résultats.'],
  de: ['Branchenfeed', 'Was Ihre Branche gerade beschäftigt.', 'Neue Bewertungen und Antwortentwürfe.', 'Sehen Sie, was erledigt wurde und welche Ergebnisse messbar sind.', 'Aufgaben, Freigaben und Ergebnisse.'],
  el: ['Ροή ενημερώσεων', 'Τι συζητούν στον κλάδο σας.', 'Νέες κριτικές και πρόχειρες απαντήσεις.', 'Δείτε τι έχει γίνει και ποια αποτελέσματα μπορείτε να μετρήσετε.', 'Εργασίες, εγκρίσεις και αποτελέσματα.'],
  tr: ['Gündem', 'Sektörünüzde neler konuşuluyor?', 'Yeni yorumlar ve yanıt taslakları.', 'Nelerin yapıldığını ve hangi sonuçları ölçebileceğinizi görün.', 'Görevler, onaylar ve sonuçlar.'],
  ar: ['الموجز', 'ما يتداوله العاملون في قطاعك.', 'التقييمات الجديدة ومسودات الردود.', 'اطّلع على ما أُنجز والنتائج التي يمكنك قياسها.', 'المهام والموافقات والنتائج.'],
  th: ['ฟีดข่าว', 'เรื่องที่คนในวงการของคุณกำลังพูดถึง', 'รีวิวใหม่และร่างคำตอบ', 'ดูว่างานไหนเสร็จแล้วและผลลัพธ์ใดวัดได้', 'งานที่มอบหมาย การอนุมัติ และผลลัพธ์'],
  hy: ['Լրահոս', 'Ինչ են քննարկում ձեր ոլորտում։', 'Նոր կարծիքներ և պատասխանների սևագրեր։', 'Տեսեք՝ ինչ է արվել և ինչ արդյունքներ կարող եք չափել։', 'Առաջադրանքներ, հաստատումներ և արդյունքներ։'],
  ha: ['Labarai', 'Abubuwan da ake tattaunawa a fannin kasuwancinka.', 'Sabbin ra’ayoyi da daftarin amsoshi.', 'Duba abin da aka yi da sakamakon da za ka iya aunawa.', 'Ayyuka, amincewa da sakamako.'],
  kk: ['Жаңалықтар лентасы', 'Салаңызда не талқыланып жатыр?', 'Жаңа пікірлер мен жауап нобайлары.', 'Не істелгенін және қандай нәтижелерді өлшеуге болатынын көріңіз.', 'Тапсырмалар, келісулер және нәтижелер.'],
};
