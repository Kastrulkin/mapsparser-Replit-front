export type RelatedLink = {
  title: string;
  href: string;
  label: string;
};

export type InlineContentLink = {
  text: string;
  href: string;
};

export type ContentSection = {
  title: string;
  body?: string;
  bodyLinks?: InlineContentLink[];
  items?: string[];
  table?: { caption: string; headers: string[]; rows: string[][] };
  images?: { src: string; alt: string; width: number; height: number }[];
};

export type ArticleContent = {
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  tags: string[];
  publishedAt: string;
  updatedAt: string;
  coverImage?: string;
  coverAlt?: string;
  statsImage?: string;
  statsImageAlt?: string;
  schemeImage?: string;
  schemeImageAlt?: string;
  video?: {
    youtubeId: string;
    title: string;
  };
  seoTitle: string;
  seoDescription: string;
  draft: boolean;
  body: ContentSection[];
  related: RelatedLink[];
};

export type DocumentContent = {
  title: string;
  slug: string;
  excerpt: string;
  documentType: string;
  tags: string[];
  publishedAt: string;
  updatedAt: string;
  coverImage?: string;
  seoTitle: string;
  seoDescription: string;
  fileUrl?: string;
  downloadUrl?: string;
  downloadable?: boolean;
  draft: boolean;
  inside: string[];
  body: ContentSection[];
  related: RelatedLink[];
};

export type CaseMetric = {
  label: string;
  value: string;
};

export type CaseContent = {
  title: string;
  slug: string;
  excerpt: string;
  industry: string;
  tags: string[];
  publishedAt: string;
  updatedAt: string;
  coverImage?: string;
  seoTitle: string;
  seoDescription: string;
  metrics: CaseMetric[];
  draft: boolean;
  situation: string;
  actions: string[];
  result: string;
  body: ContentSection[];
  related: RelatedLink[];
};
