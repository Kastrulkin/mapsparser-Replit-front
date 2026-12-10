import { localizedNumberFormat } from "@/i18n/localizedNumberFormat";
import { outreachReviewFailureLabel } from './outreachReviewFailureCopy';
import { outreachAccessAndLimitsLabel } from './outreachAccessAndLimitsCopy';
import { outreachSearchFailureLabel } from './outreachSearchFailureCopy';
import { outreachWebSearchLabel } from './outreachWebSearchCopy';
import type { Language } from './LanguageContext.logic';

type OutcomeCopy = readonly [template: string, shortfall: string, interrupted: string, failed: string, reconciling: string];

const outcomes: Record<Exclude<Language, 'ru'>, OutcomeCopy> = {
  en: ['The email uses a saved template. Review it before sending.', 'Found {count} of the {target} businesses that match. The available sources or agreed limits have been exhausted.', 'Email drafting was interrupted. The saved drafts are available in the details.', 'Couldn’t draft {count} emails. The other drafts are saved.', 'We’re checking the outcome of the last action. Retrying won’t start another action until this check finishes.'],
  es: ['El correo se preparó con una plantilla guardada. Revísalo antes de enviarlo.', 'Se encontraron {count} de los {target} negocios que cumplían los criterios. Se agotaron las fuentes disponibles o se alcanzaron los límites acordados.', 'Se interrumpió la redacción. Los borradores guardados están en los detalles.', 'No se pudieron redactar {count} correos. Los demás borradores se han guardado.', 'Estamos comprobando el resultado de la última acción. Volver a intentarlo no iniciará otra hasta que termine la comprobación.'],
  fr: ['L’e-mail a été rédigé à partir d’un modèle enregistré. Relisez-le avant de l’envoyer.', '{count} entreprises sur les {target} attendues répondent aux critères. Les sources disponibles ont été épuisées ou les limites convenues ont été atteintes.', 'La rédaction a été interrompue. Les brouillons enregistrés sont accessibles dans les détails.', 'Impossible de préparer {count} e-mails. Les autres brouillons sont enregistrés.', 'Nous vérifions le résultat de la dernière action. Toute nouvelle tentative attendra la fin de cette vérification.'],
  de: ['Die E-Mail wurde aus einer gespeicherten Vorlage erstellt. Prüfen Sie sie vor dem Versand.', '{count} von {target} passenden Unternehmen gefunden. Die verfügbaren Quellen sind ausgeschöpft oder die vereinbarten Grenzen erreicht.', 'Die Vorbereitung der E-Mails wurde unterbrochen. Gespeicherte Entwürfe finden Sie in den Details.', '{count} E-Mails konnten nicht vorbereitet werden. Die übrigen Entwürfe wurden gespeichert.', 'Das Ergebnis der letzten Aktion wird geprüft. Bis dahin löst ein erneuter Versuch keine weitere Aktion aus.'],
  kk: ['Хат сақталған үлгі бойынша дайындалды. Жібермес бұрын мәтінін қарап шығыңыз.', 'Мақсаттағы {target} компанияның ішінен талапқа сай {count} компания табылды. Қолжетімді дереккөздер таусылды немесе келісілген шекке жеттік.', 'Хат дайындау үзіліп қалды. Сақталған нұсқаларды мәліметтерден көре аласыз.', '{count} хатты дайындау мүмкін болмады. Қалған хат жобалары сақталды.', 'Соңғы әрекеттің нәтижесін тексеріп жатырмыз. Тексеру аяқталғанша қайталау жаңа әрекетті бастамайды.'],
  tr: ['E-posta kayıtlı bir şablondan hazırlandı. Göndermeden önce metni inceleyin.', 'Hedeflenen {target} işletmeden {count} tanesi ölçütleri karşılıyor. Kullanılabilir kaynaklar tükendi veya belirlenen sınırlara ulaşıldı.', 'E-posta hazırlama işlemi kesintiye uğradı. Kaydedilen taslakları ayrıntılarda görebilirsiniz.', '{count} e-posta hazırlanamadı. Diğer taslaklar kaydedildi.', 'Son işlemin sonucunu kontrol ediyoruz. Kontrol bitene kadar tekrar denemek yeni bir işlem başlatmaz.'],
  el: ['Το email δημιουργήθηκε από αποθηκευμένο πρότυπο. Ελέγξτε το πριν το στείλετε.', 'Βρέθηκαν {count} από τις {target} επιχειρήσεις που ήταν ο στόχος. Εξαντλήθηκαν οι διαθέσιμες πηγές ή τα συμφωνημένα όρια.', 'Η σύνταξη διακόπηκε. Τα αποθηκευμένα προσχέδια είναι διαθέσιμα στις λεπτομέρειες.', 'Δεν ετοιμάστηκαν {count} email. Τα υπόλοιπα προσχέδια έχουν αποθηκευτεί.', 'Ελέγχουμε το αποτέλεσμα της τελευταίας ενέργειας. Μέχρι να ολοκληρωθεί ο έλεγχος, μια νέα προσπάθεια δεν ξεκινά νέα ενέργεια.'],
  ar: ['أُعدّت الرسالة باستخدام قالب محفوظ. راجع النص قبل الإرسال.', 'عُثر على {count} من أصل {target} نشاطًا مطابقًا للمعايير. استُنفدت المصادر المتاحة أو بلغ البحث الحدود المتفق عليها.', 'توقف إعداد الرسائل. يمكنك الاطلاع على المسودات المحفوظة في التفاصيل.', 'تعذّر إعداد {count} رسالة. حُفظت المسودات الأخرى.', 'نتحقق من نتيجة الإجراء الأخير. لن تبدأ إعادة المحاولة إجراءً جديدًا قبل اكتمال التحقق.'],
  ha: ['An shirya imel ɗin da samfurin da aka adana. Duba rubutun kafin aikawa.', 'An samo kamfanoni {count} daga cikin {target} da ake nema. An gama duba majiyoyin da ake da su ko an kai iyakar da aka amince da ita.', 'An katse shirya imel. Za ka ga daftarin da aka adana a cikakkun bayanai.', 'An kasa shirya imel {count}. An adana sauran daftarin.', 'Muna duba sakamakon aikin ƙarshe. Sake gwadawa ba zai fara wani aiki ba sai an gama dubawa.'],
  hy: ['Նամակը կազմվել է պահպանված ձևանմուշով։ Ուղարկելուց առաջ ստուգեք տեքստը։', 'Նախատեսված {target} ընկերություններից գտնվել է չափանիշներին համապատասխանող {count} ընկերություն։ Հասանելի աղբյուրները սպառվել են կամ համաձայնեցված սահմանաչափը լրացել է։', 'Նամակների պատրաստումն ընդհատվել է։ Պահպանված սևագրերը հասանելի են մանրամասներում։', 'Չհաջողվեց պատրաստել {count} նամակ։ Մյուս սևագրերը պահպանվել են։', 'Ստուգում ենք վերջին գործողության արդյունքը։ Մինչև ստուգման ավարտը կրկին փորձելը նոր գործողություն չի սկսի։'],
  th: ['อีเมลนี้ร่างจากเทมเพลตที่บันทึกไว้ โปรดตรวจข้อความก่อนส่ง', 'พบธุรกิจที่ตรงตามเกณฑ์ {count} รายจากเป้าหมาย {target} ราย ใช้แหล่งข้อมูลที่มีครบแล้วหรือค้นหาถึงขีดจำกัดที่ตกลงไว้', 'การร่างอีเมลหยุดชะงัก ดูแบบร่างที่บันทึกไว้ได้ในรายละเอียด', 'ร่างอีเมลไม่ได้ {count} ฉบับ ระบบบันทึกแบบร่างที่เหลือไว้แล้ว', 'ระบบกำลังตรวจสอบผลของการดำเนินการครั้งล่าสุด การลองอีกครั้งจะไม่เริ่มงานใหม่จนกว่าจะตรวจสอบเสร็จ'],
};

export function outreachOutcomeLabel(reason: string | null | undefined, language: Language) {
  if (!reason || language === 'ru') return reason;
  const [template, shortfall, interrupted, failed, reconciling] = outcomes[language];
  if (reason === 'Письмо собрано по сохранённому шаблону. Просмотрите текст перед отправкой.') return template;
  if (reason === 'Подготовка писем прервана. Сохранённые тексты доступны; проверьте подробности.') return interrupted;
  if (reason === 'Уточняем результат выполненного действия. Повтор не запустит новое действие до сверки.') return reconciling;

  const shortfallMatch = /^Подходящих компаний: (\d+) из (\d+)\. Доступные источники или согласованные ограничения исчерпаны\.$/.exec(reason);
  const numberFormat = localizedNumberFormat(language);
  if (shortfallMatch) return shortfall.replace('{count}', numberFormat.format(Number(shortfallMatch[1]))).replace('{target}', numberFormat.format(Number(shortfallMatch[2])));

  const failedMatch = /^Не удалось подготовить писем: (\d+)\. Остальные тексты сохранены\.$/.exec(reason);
  if (failedMatch) return failed.replace('{count}', numberFormat.format(Number(failedMatch[1])));
  const searchFailure = outreachSearchFailureLabel(reason, language);
  if (searchFailure !== reason) return searchFailure;
  const webFailure = outreachWebSearchLabel(reason, language);
  if (webFailure !== reason) return webFailure;
  const accessOrLimits = outreachAccessAndLimitsLabel(reason, language);
  return accessOrLimits === reason ? outreachReviewFailureLabel(reason, language) : accessOrLimits;
}
