import type { Language } from './LanguageContext.logic';

type PublicationFormats = Readonly<Record<'post' | 'video' | 'review' | 'story' | 'reel', string>>;

export const influencerPublicationFormats: Record<Language, PublicationFormats> = {
  ru: { post: 'Пост', video: 'Видео', review: 'Обзор', story: 'История', reel: 'Рилс' },
  en: { post: 'Post', video: 'Video', review: 'Review', story: 'Story', reel: 'Reel' },
  es: { post: 'Publicación', video: 'Vídeo', review: 'Reseña', story: 'Historia', reel: 'Reel' },
  fr: { post: 'Publication', video: 'Vidéo', review: 'Avis', story: 'Story', reel: 'Reel' },
  de: { post: 'Beitrag', video: 'Video', review: 'Rezension', story: 'Story', reel: 'Reel' },
  el: { post: 'Ανάρτηση', video: 'Βίντεο', review: 'Κριτική', story: 'Ιστορία', reel: 'Reel' },
  tr: { post: 'Gönderi', video: 'Video', review: 'İnceleme', story: 'Hikâye', reel: 'Reels videosu' },
  ar: { post: 'منشور', video: 'فيديو', review: 'مراجعة', story: 'قصة', reel: 'ريلز' },
  th: { post: 'โพสต์', video: 'วิดีโอ', review: 'รีวิว', story: 'สตอรี่', reel: 'คลิป Reels' },
  hy: { post: 'Գրառում', video: 'Տեսանյութ', review: 'Ակնարկ', story: 'Պատմություն', reel: 'Reels տեսանյութ' },
  ha: { post: 'Rubutu', video: 'Bidiyo', review: 'Bita', story: 'Labari', reel: 'Gajeren bidiyon Reels' },
  kk: { post: 'Жазба', video: 'Видео', review: 'Шолу', story: 'Хикая', reel: 'Reels видеосы' },
};
