import type { Language } from '@/i18n/LanguageContext.logic';

type NetworkMapCopy = readonly [
  title: string, intro: string, expand: string, noCoordinates: string, expandedIntro: string,
  allLocations: string, strong: string, normal: string, watch: string, risk: string,
];

export const networkMapCopy: Record<Language, NetworkMapCopy> = {
  ru: ['Филиалы на карте', 'Посмотрите, где находятся филиалы сети.', 'Развернуть карту', 'У филиалов нет координат', 'Все филиалы сети на одной карте.', 'Все филиалы', 'Высокий рейтинг', 'В норме', 'Нужна проверка', 'Низкий рейтинг'],
  en: ['Locations on the map', 'See where your locations are.', 'Expand map', 'No coordinates available', 'See all locations on one map.', 'All locations', 'High rating', 'On track', 'Needs review', 'Low rating'],
  es: ['Locales en el mapa', 'Consulta dónde están tus locales.', 'Ampliar mapa', 'No hay coordenadas disponibles', 'Consulta todos los locales en un mapa.', 'Todos los locales', 'Valoración alta', 'En buen estado', 'Requiere revisión', 'Valoración baja'],
  fr: ['Établissements sur la carte', 'Repérez vos établissements sur la carte.', 'Agrandir la carte', 'Aucune coordonnée disponible', 'Retrouvez tous les établissements sur une seule carte.', 'Tous les établissements', 'Note élevée', 'Satisfaisant', 'À vérifier', 'Note basse'],
  de: ['Standorte auf der Karte', 'Sehen Sie, wo sich Ihre Standorte befinden.', 'Karte vergrößern', 'Keine Koordinaten verfügbar', 'Sehen Sie alle Standorte auf einer Karte.', 'Alle Standorte', 'Hohe Bewertung', 'Im Soll', 'Prüfung nötig', 'Niedrige Bewertung'],
  el: ['Καταστήματα στον χάρτη', 'Δείτε πού βρίσκονται τα καταστήματά σας.', 'Μεγέθυνση χάρτη', 'Δεν υπάρχουν συντεταγμένες', 'Δείτε όλα τα καταστήματα σε έναν χάρτη.', 'Όλα τα καταστήματα', 'Υψηλή βαθμολογία', 'Σε καλό επίπεδο', 'Χρειάζεται έλεγχο', 'Χαμηλή βαθμολογία'],
  tr: ['Haritadaki şubeler', 'Şubelerinizin nerede olduğunu görün.', 'Haritayı büyüt', 'Konum koordinatları yok', 'Tüm şubeleri tek haritada görün.', 'Tüm şubeler', 'Yüksek puan', 'Normal', 'Kontrol edilmeli', 'Düşük puan'],
  ar: ['الفروع على الخريطة', 'اطّلع على مواقع فروعك.', 'توسيع الخريطة', 'لا تتوفر إحداثيات للفروع', 'اطّلع على جميع الفروع في خريطة واحدة.', 'جميع الفروع', 'تقييم مرتفع', 'ضمن النطاق المعتاد', 'يحتاج إلى مراجعة', 'تقييم منخفض'],
  th: ['สาขาบนแผนที่', 'ดูว่าสาขาของคุณอยู่ที่ไหน', 'ขยายแผนที่', 'ไม่มีพิกัดสาขา', 'ดูทุกสาขาบนแผนที่เดียว', 'ทุกสาขา', 'คะแนนสูง', 'อยู่ในเกณฑ์', 'ต้องตรวจสอบ', 'คะแนนต่ำ'],
  hy: ['Մասնաճյուղերը քարտեզում', 'Տեսեք, թե որտեղ են ձեր մասնաճյուղերը։', 'Մեծացնել քարտեզը', 'Մասնաճյուղերի կոորդինատները հասանելի չեն', 'Տեսեք բոլոր մասնաճյուղերը մեկ քարտեզում։', 'Բոլոր մասնաճյուղերը', 'Բարձր գնահատական', 'Նորմայի սահմաններում', 'Ստուգման կարիք ունի', 'Ցածր գնահատական'],
  ha: ['Rassa a taswira', 'Duba inda rassanka suke.', 'Faɗaɗa taswira', 'Babu bayanan wurin rassa', 'Duba duk rassan a taswira ɗaya.', 'Duk rassa', 'Ƙima mai kyau', 'Yana kan hanya', 'Ana buƙatar dubawa', 'Ƙaramin maki'],
  kk: ['Картадағы филиалдар', 'Филиалдарыңыздың қайда орналасқанын қараңыз.', 'Картаны үлкейту', 'Филиалдардың координаттары жоқ', 'Барлық филиалды бір картадан қараңыз.', 'Барлық филиал', 'Жоғары рейтинг', 'Қалыпты', 'Тексеру қажет', 'Төмен рейтинг'],
};
