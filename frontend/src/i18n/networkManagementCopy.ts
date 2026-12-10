import type { Language } from './LanguageContext.logic';

type NetworkManagementCopy = readonly [signIn: string, loadError: string, linkError: string];

export const networkManagementCopy: Record<Language, NetworkManagementCopy> = {
  ru: ['Войдите в аккаунт и попробуйте снова.', 'Не удалось загрузить список сетей.', 'Не удалось добавить текущую точку в сеть.'],
  en: ['Sign in and try again.', 'We couldn’t load your networks.', 'We couldn’t add this location to the network.'],
  de: ['Melden Sie sich an und versuchen Sie es erneut.', 'Ihre Unternehmensnetzwerke konnten nicht geladen werden.', 'Dieser Standort konnte dem Netzwerk nicht hinzugefügt werden.'],
  fr: ['Connectez-vous et réessayez.', 'Impossible de charger vos réseaux.', 'Impossible d’ajouter cet établissement au réseau.'],
  es: ['Inicia sesión e inténtalo de nuevo.', 'No se han podido cargar tus redes.', 'No se ha podido añadir este establecimiento a la red.'],
  el: ['Συνδεθείτε και δοκιμάστε ξανά.', 'Δεν ήταν δυνατή η φόρτωση των δικτύων σας.', 'Δεν ήταν δυνατή η προσθήκη αυτού του καταστήματος στο δίκτυο.'],
  tr: ['Oturum açıp tekrar deneyin.', 'Ağlarınız yüklenemedi.', 'Bu şube ağa eklenemedi.'],
  ar: ['سجّل الدخول وحاول مرة أخرى.', 'تعذّر تحميل قائمة الشبكات.', 'تعذّرت إضافة هذا الفرع إلى الشبكة.'],
  th: ['เข้าสู่ระบบแล้วลองอีกครั้ง', 'โหลดรายชื่อเครือข่ายไม่สำเร็จ', 'เพิ่มสาขานี้เข้าเครือข่ายไม่สำเร็จ'],
  hy: ['Մուտք գործեք ձեր հաշիվ և նորից փորձեք։', 'Չհաջողվեց բեռնել ձեր ցանցերի ցանկը։', 'Չհաջողվեց այս մասնաճյուղն ավելացնել ցանցում։'],
  ha: ['Shiga asusunka ka sake gwadawa.', 'An kasa loda jerin rukunonin kasuwancinka.', 'An kasa ƙara wannan reshe a rukunin.'],
  kk: ['Аккаунтыңызға кіріп, қайта көріңіз.', 'Желілер тізімін жүктеу мүмкін болмады.', 'Бұл филиалды желіге қосу мүмкін болмады.'],
};
