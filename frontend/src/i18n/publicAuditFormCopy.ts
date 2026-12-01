import type { Language } from "./LanguageContext.logic";

type AuditLabels = readonly [
  heading: string, intro: string, email: string, listing: string,
  submit: string, pending: string, success: string, failure: string,
];

export const publicAuditFormCopy: Record<Language, AuditLabels> = {
  ru: ["Начните с аудита карт", "Проверим, как клиенты видят ваш бизнес и что стоит исправить в первую очередь.", "Электронная почта", "Ссылка на карточку на картах", "Получить аудит", "Отправляем…", "Заявка принята. Формируем отчёт.", "Не удалось запросить аудит. Попробуйте ещё раз."],
  en: ["Start with a map listing audit", "See how your business appears to customers and what to fix first.", "Email", "Link to your map listing", "Request an audit", "Sending…", "We’ve received your request and are preparing your report.", "We couldn’t send your request. Please try again."],
  es: ["Empieza por revisar tu ficha en el mapa", "Veremos cómo aparece tu negocio y qué conviene corregir primero.", "Correo electrónico", "Enlace a tu ficha en el mapa", "Solicitar la revisión", "Enviando…", "Hemos recibido tu solicitud. Estamos preparando el informe.", "No se pudo enviar la solicitud. Inténtalo de nuevo."],
  fr: ["Commencez par un audit de votre fiche", "Nous vérifions comment votre établissement apparaît sur les cartes et ce qu’il faut corriger en priorité.", "Adresse e-mail", "Lien vers votre fiche sur la carte", "Demander un audit", "Envoi en cours…", "Nous avons reçu votre demande et préparons votre rapport.", "Votre demande n’a pas pu être envoyée. Réessayez."],
  de: ["Lassen Sie Ihren Karteneintrag prüfen", "Wir zeigen Ihnen, wie Ihr Betrieb auf der Karte erscheint und was Sie zuerst verbessern können.", "E-Mail-Adresse", "Link zu Ihrem Karteneintrag", "Prüfung anfragen", "Wird gesendet…", "Ihre Anfrage ist eingegangen. Wir erstellen Ihren Bericht.", "Die Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es erneut."],
  kk: ["Картадағы бизнес парақшаңызды тексеруден бастаңыз", "Клиенттер бизнесіңізді картадан қалай көретінін және алдымен нені түзету керегін көрсетеміз.", "Электрондық пошта", "Картадағы бизнес парақшаңыздың сілтемесі", "Тексеруге өтінім беру", "Жіберіліп жатыр…", "Өтінім қабылданды. Есепті дайындап жатырмыз.", "Өтінім жіберілмеді. Қайта көріңіз."],
  tr: ["Haritadaki işletme profilinizi inceleyelim", "Müşterilerin işletmenizi haritada nasıl gördüğüne ve önce neleri düzeltmeniz gerektiğine bakalım.", "E-posta adresi", "Haritadaki işletme profilinizin bağlantısı", "İnceleme iste", "Gönderiliyor…", "Talebinizi aldık. Raporunuzu hazırlıyoruz.", "Talebiniz gönderilemedi. Lütfen tekrar deneyin."],
  el: ["Ξεκινήστε με έναν έλεγχο της καταχώρισής σας", "Θα δείτε πώς εμφανίζεται η επιχείρησή σας στους χάρτες και τι χρειάζεται να διορθώσετε πρώτα.", "Διεύθυνση email", "Σύνδεσμος προς την καταχώρισή σας στον χάρτη", "Ζητήστε έλεγχο", "Αποστολή…", "Λάβαμε το αίτημά σας και ετοιμάζουμε την αναφορά.", "Το αίτημα δεν στάλθηκε. Δοκιμάστε ξανά."],
  ar: ["ابدأ بمراجعة صفحة نشاطك على الخرائط", "نراجع كيف يظهر نشاطك للعملاء على الخرائط وما يستحق التحسين أولًا.", "البريد الإلكتروني", "رابط صفحة نشاطك على الخرائط", "اطلب مراجعة", "جارٍ الإرسال…", "استلمنا طلبك ونعمل على إعداد التقرير.", "تعذّر إرسال الطلب. حاول مرة أخرى."],
  ha: ["Fara da duba bayanan kasuwancinka a taswira", "Za mu duba yadda kwastomomi ke ganin kasuwancinka a taswira da abin da ya kamata ka gyara da farko.", "Adireshin imel", "Hanyar haɗi zuwa shafin kasuwancinka a taswira", "Nemi a duba shafin", "Ana aikawa…", "Mun karɓi buƙatarka. Muna shirya rahotonka.", "An kasa aika buƙatar. Sake gwadawa."],
  hy: ["Սկսեք քարտեզում ձեր էջը ստուգելուց", "Կտեսնենք՝ ինչպես է ձեր բիզնեսը երևում քարտեզում, և ինչ արժե առաջին հերթին շտկել։", "Էլ․ փոստ", "Քարտեզում ձեր բիզնեսի էջի հղումը", "Ստուգում խնդրել", "Ուղարկվում է…", "Հայտն ստացել ենք։ Պատրաստում ենք հաշվետվությունը։", "Հայտը չհաջողվեց ուղարկել։ Կրկին փորձեք։"],
  th: ["เริ่มจากตรวจข้อมูลธุรกิจบนแผนที่", "เราจะดูว่าลูกค้าเห็นข้อมูลธุรกิจของคุณอย่างไร และจุดไหนควรแก้ก่อน", "อีเมล", "ลิงก์หน้าธุรกิจของคุณบนแผนที่", "ขอให้ตรวจสอบ", "กำลังส่ง…", "เราได้รับคำขอแล้วและกำลังจัดทำรายงาน", "ส่งคำขอไม่สำเร็จ โปรดลองอีกครั้ง"],
};
