import type { Language } from './LanguageContext.logic';

export const miniAppChatActionCopy: Record<Language, readonly [
  chooseLocation: string, seeTasks: string, decisionFailed: string,
]> = {
  ru: ['Выберите одну точку, чтобы отправить запрос.', 'Результат можно посмотреть в заданиях.', 'Не удалось сохранить решение. Попробуйте ещё раз.'],
  en: ['Choose one location to send your request.', 'You can find the result in Tasks.', 'Couldn’t save your decision. Try again.'],
  de: ['Wählen Sie einen Standort aus, um Ihre Anfrage zu senden.', 'Das Ergebnis finden Sie unter Aufgaben.', 'Die Entscheidung konnte nicht gespeichert werden. Versuchen Sie es erneut.'],
  fr: ['Sélectionnez un établissement pour envoyer votre demande.', 'Le résultat est disponible dans les tâches.', 'Impossible d’enregistrer votre décision. Réessayez.'],
  es: ['Selecciona un local para enviar la solicitud.', 'Puedes consultar el resultado en Tareas.', 'No se pudo guardar tu decisión. Inténtalo de nuevo.'],
  el: ['Επιλέξτε ένα σημείο για να στείλετε το αίτημα.', 'Θα βρείτε το αποτέλεσμα στις Εργασίες.', 'Δεν ήταν δυνατή η αποθήκευση της απόφασης. Δοκιμάστε ξανά.'],
  tr: ['İsteği göndermek için bir şube seçin.', 'Sonucu Görevler bölümünde görebilirsiniz.', 'Kararınız kaydedilemedi. Tekrar deneyin.'],
  ar: ['اختر فرعًا واحدًا لإرسال الطلب.', 'يمكنك الاطّلاع على النتيجة في قسم المهام.', 'تعذّر حفظ قرارك. حاول مرة أخرى.'],
  th: ['เลือกหนึ่งสาขาเพื่อส่งคำขอ', 'ดูผลลัพธ์ได้ในส่วนงาน', 'บันทึกการตัดสินใจไม่สำเร็จ ลองอีกครั้ง'],
  hy: ['Հարցումն ուղարկելու համար ընտրեք մեկ մասնաճյուղ։', 'Արդյունքը կարող եք տեսնել «Առաջադրանքներ» բաժնում։', 'Չհաջողվեց պահպանել որոշումը։ Կրկին փորձեք։'],
  ha: ['Zaɓi reshe guda don aika buƙatarka.', 'Za ka ga sakamakon a sashen Ayyuka.', 'An kasa adana shawararka. Sake gwadawa.'],
  kk: ['Сұрау жіберу үшін бір филиалды таңдаңыз.', 'Нәтижені «Тапсырмалар» бөлімінен көре аласыз.', 'Шешімді сақтау мүмкін болмады. Қайталап көріңіз.'],
};
