import type { Language } from '@/i18n/LanguageContext.logic';

type ProfileCopy = readonly [salon: string, description: string, tables: string];

export const demoProfileCopy: Record<Language, ProfileCopy> = {
  ru: ['Рога и копыта', 'Учебный груминг-салон с одной точкой. Чтобы редактировать профиль и управлять командой, подключите свой бизнес.', 'Столы для груминга'],
  en: ['Horns and Hooves', 'This sample grooming salon has one location. Connect your own business to edit the profile and manage the team.', 'Grooming tables'],
  es: ['Roga i Kopyta', 'Este salón de peluquería canina de ejemplo tiene un local. Conecta tu negocio para editar el perfil y gestionar el equipo.', 'Mesas de peluquería canina'],
  fr: ['Roga i Kopyta', 'Ce salon de toilettage fictif a un seul établissement. Connectez votre entreprise pour modifier le profil et gérer l’équipe.', 'Tables de toilettage'],
  de: ['Roga i Kopyta', 'Dieser Beispiel-Tiersalon hat einen Standort. Verbinden Sie Ihr Unternehmen, um das Profil zu bearbeiten und das Team zu verwalten.', 'Pflegetische'],
  kk: ['Рога и копыта', 'Бұл демодағы жануар күтімі салонының бір нүктесі бар. Профильді өңдеу және команданы басқару үшін өз бизнесіңізді қосыңыз.', 'Жануар күтіміне арналған үстелдер'],
  tr: ['Roga i Kopyta', 'Bu örnek evcil hayvan bakım salonunun tek şubesi var. Profili düzenlemek ve ekibi yönetmek için kendi işletmeni bağla.', 'Bakım masaları'],
  el: ['Roga i Kopyta', 'Αυτό το δοκιμαστικό κομμωτήριο κατοικιδίων έχει ένα κατάστημα. Συνδέστε την επιχείρησή σας για να επεξεργαστείτε το προφίλ και να διαχειριστείτε την ομάδα.', 'Τραπέζια περιποίησης'],
  ar: ['Roga i Kopyta', 'يضم صالون العناية بالحيوانات في العرض التجريبي فرعًا واحدًا. اربط نشاطك لتعديل الملف وإدارة الفريق.', 'طاولات العناية بالحيوانات'],
  ha: ['Roga i Kopyta', 'Wannan gidan gyaran dabbobi na misali yana da reshe ɗaya. Haɗa kasuwancinka don gyara bayanan kasuwancin da kula da ma’aikata.', 'Teburan gyaran dabbobi'],
  hy: ['Roga i Kopyta', 'Կենդանիների խնամքի այս փորձնական սրահն ունի մեկ մասնաճյուղ։ Պրոֆիլը խմբագրելու և թիմը կառավարելու համար միացրեք ձեր բիզնեսը։', 'Կենդանիների խնամքի սեղաններ'],
  th: ['Roga i Kopyta', 'ร้านดูแลสัตว์เลี้ยงตัวอย่างนี้มีสาขาเดียว เชื่อมต่อธุรกิจของคุณเพื่อแก้ไขโปรไฟล์และจัดการทีม', 'โต๊ะตัดแต่งขนสัตว์'],
};
