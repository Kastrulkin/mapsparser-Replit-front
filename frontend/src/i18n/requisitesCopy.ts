import type { Language } from './LanguageContext.logic';

type RequisitesCopy = readonly [title: string, name: string, taxId: string, bank: string, bankCode: string, account: string];

export const requisitesCopy: Record<Language, RequisitesCopy> = {
  ru: ['Реквизиты', 'Имя', 'ИНН', 'Банк', 'БИК', 'Номер счёта'],
  en: ['Payment details', 'Name', 'Tax ID (INN)', 'Bank', 'Bank code (BIK)', 'Account number'],
  es: ['Datos de pago', 'Nombre', 'Identificación fiscal (INN)', 'Banco', 'Código bancario (BIK)', 'Número de cuenta'],
  fr: ['Coordonnées bancaires', 'Nom', 'Identifiant fiscal (INN)', 'Banque', 'Code bancaire (BIK)', 'Numéro de compte'],
  de: ['Zahlungsdaten', 'Name', 'Steuer-ID (INN)', 'Bank', 'Bankleitzahl (BIK)', 'Kontonummer'],
  kk: ['Төлем деректемелері', 'Аты-жөні', 'Салық төлеушінің нөмірі (ИНН)', 'Банк', 'Банк коды (БИК)', 'Шот нөмірі'],
  tr: ['Ödeme bilgileri', 'Ad soyad', 'Vergi kimlik numarası (INN)', 'Banka', 'Banka kodu (BIK)', 'Hesap numarası'],
  el: ['Στοιχεία πληρωμής', 'Ονοματεπώνυμο', 'Αριθμός φορολογικού μητρώου (INN)', 'Τράπεζα', 'Κωδικός τράπεζας (BIK)', 'Αριθμός λογαριασμού'],
  ar: ['بيانات الدفع', 'الاسم', 'رقم التعريف الضريبي (INN)', 'البنك', 'رمز البنك (BIK)', 'رقم الحساب'],
  ha: ['Bayanan biyan kuɗi', 'Suna', 'Lambar shaidar haraji (INN)', 'Banki', 'Lambar banki (BIK)', 'Lambar asusu'],
  hy: ['Վճարման տվյալներ', 'Անուն և ազգանուն', 'Հարկ վճարողի համարը (INN)', 'Բանկ', 'Բանկի կոդը (BIK)', 'Հաշվեհամար'],
  th: ['ข้อมูลการชำระเงิน', 'ชื่อ', 'เลขประจำตัวผู้เสียภาษี (INN)', 'ธนาคาร', 'รหัสธนาคาร (BIK)', 'เลขที่บัญชี'],
};
