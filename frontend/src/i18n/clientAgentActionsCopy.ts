import type { Language } from './LanguageContext.logic';

export const clientAgentActionsCopy: Record<Language, readonly [
  required: string, signIn: string, saveFailed: string, updated: string,
  created: string, confirmDelete: string, deleteFailed: string, deleted: string, automationPlan: string,
]> = {
  ru: ['Укажите название и тип агента', 'Войдите в аккаунт', 'Не удалось сохранить агента', 'Агент обновлён', 'Агент создан', 'Удалить этого агента?', 'Не удалось удалить агента', 'Агент удалён', 'Автоматизация входит в тариф «Управление».'],
  en: ['Enter a name and select an agent type', 'Sign in to continue', 'Could not save the agent', 'Agent updated', 'Agent created', 'Delete this agent?', 'Could not delete the agent', 'Agent deleted', 'Automation is included in the Management plan.'],
  es: ['Escribe un nombre y elige el tipo de agente', 'Inicia sesión para continuar', 'No se pudo guardar el agente', 'Agente actualizado', 'Agente creado', '¿Eliminar este agente?', 'No se pudo eliminar el agente', 'Agente eliminado', 'La automatización está incluida en el plan Gestión.'],
  fr: ['Saisissez un nom et choisissez le type d’agent', 'Connectez-vous pour continuer', 'Impossible d’enregistrer l’agent', 'Agent mis à jour', 'Agent créé', 'Supprimer cet agent ?', 'Impossible de supprimer l’agent', 'Agent supprimé', 'L’automatisation est incluse dans l’offre Gestion.'],
  de: ['Geben Sie einen Namen ein und wählen Sie den Agententyp', 'Melden Sie sich an, um fortzufahren', 'Der Agent konnte nicht gespeichert werden', 'Agent aktualisiert', 'Agent erstellt', 'Diesen Agenten löschen?', 'Der Agent konnte nicht gelöscht werden', 'Agent gelöscht', 'Automatisierung ist im Tarif „Betriebsführung“ enthalten.'],
  el: ['Πληκτρολογήστε ένα όνομα και επιλέξτε τύπο βοηθού', 'Συνδεθείτε για να συνεχίσετε', 'Δεν ήταν δυνατή η αποθήκευση του βοηθού', 'Ο βοηθός ενημερώθηκε', 'Ο βοηθός δημιουργήθηκε', 'Να διαγραφεί αυτός ο βοηθός;', 'Δεν ήταν δυνατή η διαγραφή του βοηθού', 'Ο βοηθός διαγράφηκε', 'Ο αυτοματισμός περιλαμβάνεται στο πρόγραμμα «Διαχείριση».'],
  tr: ['Bir ad girin ve asistan türünü seçin', 'Devam etmek için giriş yapın', 'Asistan kaydedilemedi', 'Asistan güncellendi', 'Asistan oluşturuldu', 'Bu asistan silinsin mi?', 'Asistan silinemedi', 'Asistan silindi', 'Otomasyon, Yönetim paketine dahildir.'],
  ar: ['أدخل اسمًا واختر نوع المساعد', 'سجّل الدخول للمتابعة', 'تعذّر حفظ المساعد', 'تم تحديث المساعد', 'تم إنشاء المساعد', 'هل تريد حذف هذا المساعد؟', 'تعذّر حذف المساعد', 'تم حذف المساعد', 'الأتمتة مشمولة في باقة الإدارة.'],
  th: ['กรอกชื่อและเลือกประเภทผู้ช่วย', 'เข้าสู่ระบบเพื่อดำเนินการต่อ', 'บันทึกผู้ช่วยไม่สำเร็จ', 'อัปเดตผู้ช่วยแล้ว', 'สร้างผู้ช่วยแล้ว', 'ต้องการลบผู้ช่วยนี้หรือไม่', 'ลบผู้ช่วยไม่สำเร็จ', 'ลบผู้ช่วยแล้ว', 'ระบบอัตโนมัติรวมอยู่ในแพ็กเกจ “จัดการธุรกิจ”'],
  hy: ['Մուտքագրեք անունը և ընտրեք օգնականի տեսակը', 'Շարունակելու համար մուտք գործեք ձեր հաշիվ', 'Չհաջողվեց պահպանել օգնականին', 'Օգնականը թարմացվել է', 'Օգնականը ստեղծվել է', 'Ջնջե՞լ այս օգնականին', 'Չհաջողվեց ջնջել օգնականին', 'Օգնականը ջնջվել է', 'Ավտոմատացումը ներառված է «Կառավարում» սակագնում։'],
  ha: ['Shigar da suna, sannan zaɓi nau’in mataimaki', 'Shiga asusunka don ci gaba', 'An kasa adana mataimakin', 'An sabunta mataimakin', 'An ƙirƙiri mataimaki', 'A share wannan mataimakin?', 'An kasa share mataimakin', 'An share mataimakin', 'Tsarin sarrafa aiki ta atomatik yana cikin tsarin Gudanarwa.'],
  kk: ['Агенттің атауын енгізіп, түрін таңдаңыз', 'Жалғастыру үшін аккаунтыңызға кіріңіз', 'Агентті сақтау мүмкін болмады', 'Агент жаңартылды', 'Агент жасалды', 'Осы агентті жоясыз ба?', 'Агентті жою мүмкін болмады', 'Агент жойылды', 'Автоматтандыру «Басқару» тарифіне кіреді.'],
};
