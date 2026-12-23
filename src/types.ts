export type Category =
  | 'सांगलीचा इतिहास'
  | 'सांगलीतील पर्यटन स्थळे'
  | 'व्यक्तीविशेष'
  | 'सांगलीतील बातम्या'
  | 'इतर'
  | (string & {});

export type CategoryFilter = 'all' | Category;

export type ArticleStatus = 'draft' | 'published';

export interface Article {
  id: string;
  slug?: string;
  title: string;
  excerpt: string;
  category: Category;
  categorySlug?: string;
  author: string;
  date: string;
  readTimeMinutes: number;
  imageUrl: string;
  imageAlt: string;
  keywords: string[];
  body: string[];
  bodyHtml?: string;
  highlights?: string[];
  location?: string;
  mapLink?: string;
  isPopular?: boolean;
  isTrending?: boolean;
  feedPage?: number;
  status?: ArticleStatus;
  sortOrder?: number;
  isVisible?: boolean;
  deletedAt?: string | null;
  updatedAt?: string;
}

export interface CategoryItem {
  id: string;
  slug: string;
  name: string;
  sortOrder: number;
  isVisible: boolean;
  deletedAt?: string | null;
  updatedAt?: string;
}

export interface IntroTile {
  id: string;
  caption: string;
  alt: string;
  imageUrl: string;
  objectPosition: string;
  fromTransform?: string;
  delay?: string;
}

export interface IntroSettings {
  isEnabled: boolean;
  greetingPrefix: string;
  logoUrl: string;
  tagline: string;
  instagramUrl: string;
  instagramLabel: string;
  enterLabel: string;
  replayLabel: string;
  autoCloseMs: number;
  tiles: IntroTile[];
  updatedAt?: string;
}

export interface MenuItem {
  id: string;
  label: string;
  action: 'home' | 'contact' | 'privacy' | 'url';
  url?: string;
  isVisible: boolean;
}

export interface SocialLink {
  id: string;
  network: 'Facebook' | 'Instagram' | 'YouTube' | string;
  url: string;
  isVisible: boolean;
}

export interface PrivacySection {
  title: string;
  body: string;
}

export interface ThemeColors {
  primary: string;
  primaryHover: string;
  amber: string;
  amberHover: string;
  amberDeep: string;
  surface: string;
  surfaceGround: string;
  onSurface: string;
}

export interface SiteSettings {
  siteTitle: string;
  logoTextTop: string;
  logoTextBottom: string;
  logoImageUrl: string;
  faviconUrl: string;
  topTagline: string;
  menuItems: MenuItem[];
  socialLinks: SocialLink[];
  contactLocation: string;
  contactEmail: string;
  contactIntro: string;
  privacySections: PrivacySection[];
  footerCopyright: string;
  themeColors: ThemeColors;
  seoTitle: string;
  seoDescription: string;
  seoImageUrl: string;
  updatedAt?: string;
}

export interface MediaItem {
  id: string;
  filePath: string;
  publicUrl: string;
  altText: string;
  sizeBytes: number;
  mimeType: string;
  deletedAt?: string | null;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export type ActiveModal = 'contact' | 'privacy' | 'bookmarks' | null;
