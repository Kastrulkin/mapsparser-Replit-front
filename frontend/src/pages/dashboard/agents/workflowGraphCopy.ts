import type { Language } from '@/i18n/LanguageContext.logic';

export const workflowGraphCopy: Record<Language, readonly [
  controls: string, zoomIn: string, zoomOut: string, fitView: string, panHint: string, zoomHint: string,
]> = {
  ru: ["Управление схемой", "Увеличить", "Уменьшить", "Показать схему целиком", "Перетащите фон, чтобы переместиться по схеме", "Колесо мыши меняет масштаб"],
  en: ["Diagram controls", "Zoom in", "Zoom out", "Fit diagram to view", "Drag the background to move around the diagram", "Scroll to zoom"],
  es: ["Controles del diagrama", "Acercar", "Alejar", "Ajustar el diagrama a la vista", "Arrastra el fondo para moverte por el diagrama", "Usa la rueda para cambiar el zoom"],
  fr: ["Commandes du schéma", "Agrandir", "Réduire", "Afficher le schéma en entier", "Faites glisser le fond pour vous déplacer dans le schéma", "Utilisez la molette pour zoomer"],
  de: ["Diagrammsteuerung", "Vergrößern", "Verkleinern", "Gesamtes Diagramm anzeigen", "Ziehen Sie den Hintergrund, um das Diagramm zu verschieben", "Zoomen Sie mit dem Mausrad"],
  el: ["Χειριστήρια διαγράμματος", "Μεγέθυνση", "Σμίκρυνση", "Προσαρμογή του διαγράμματος στην προβολή", "Σύρετε το φόντο για να μετακινηθείτε στο διάγραμμα", "Αλλάξτε το ζουμ με τη ροδέλα"],
  tr: ["Şema denetimleri", "Yakınlaştır", "Uzaklaştır", "Şemayı ekrana sığdır", "Şemada gezinmek için arka planı sürükleyin", "Fare tekerleğiyle yakınlaştırıp uzaklaştırın"],
  ar: ["أدوات التحكم في المخطط", "تكبير", "تصغير", "عرض المخطط كاملًا", "اسحب الخلفية للتنقل في المخطط", "استخدم عجلة الفأرة لتغيير التكبير"],
  th: ["ตัวควบคุมแผนผัง", "ซูมเข้า", "ซูมออก", "แสดงแผนผังให้พอดีกับพื้นที่", "ลากพื้นหลังเพื่อเลื่อนดูแผนผัง", "ใช้ล้อเมาส์เพื่อซูม"],
  hy: ["Գծապատկերի կառավարում", "Մեծացնել", "Փոքրացնել", "Ցույց տալ ամբողջ գծապատկերը", "Քաշեք ֆոնը՝ գծապատկերում տեղաշարժվելու համար", "Մկնիկի անիվով փոխեք մասշտաբը"],
  ha: ["Maɓallan sarrafa zane", "Ƙara girma", "Rage girma", "Nuna zanen gaba ɗaya", "Ja bayan zanen don motsawa a cikinsa", "Yi amfani da ƙafafun linzamin kwamfuta don canja girma"],
  kk: ["Сызбаны басқару", "Үлкейту", "Кішірейту", "Сызбаны толық көрсету", "Сызбада жылжу үшін фонды сүйреңіз", "Масштабты тінтуір дөңгелегімен өзгертіңіз"],
};
