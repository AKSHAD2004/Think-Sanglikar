import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_ARTICLES,
  DEFAULT_CATEGORIES,
  DEFAULT_INTRO_SETTINGS,
  DEFAULT_SITE_SETTINGS,
  paragraphsToHtml,
} from '../data/defaults';
import {
  Article,
  CategoryItem,
  IntroSettings,
  SiteSettings,
} from '../types';
import { db, isFirebaseConfigured } from './firebase';

const CACHE_KEY = 'thinksanglikar_public_cache_v1';

export interface PublicSiteData {
  categories: CategoryItem[];
  articles: Article[];
  intro: IntroSettings;
  site: SiteSettings;
  source: 'firebase' | 'cache' | 'default';
}

function getDefaultData(): PublicSiteData {
  return {
    categories: DEFAULT_CATEGORIES,
    articles: DEFAULT_ARTICLES,
    intro: DEFAULT_INTRO_SETTINGS,
    site: DEFAULT_SITE_SETTINGS,
    source: 'default',
  };
}

function readCache(): PublicSiteData | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Omit<PublicSiteData, 'source'>;
    if (!Array.isArray(parsed.articles) || parsed.articles.length === 0) {
      return null;
    }
    return { ...parsed, source: 'cache' };
  } catch {
    return null;
  }
}

function writeCache(data: Omit<PublicSiteData, 'source'>): void {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function mapDocArticle(id: string, data: Record<string, unknown>): Article {
  const bodyHtml = typeof data.bodyHtml === 'string' ? data.bodyHtml : '';
  const bodyParagraphs = bodyHtml
    ? bodyHtml
        .split(/<\/p>\s*<p[^>]*>/i)
        .map((s) => s.replace(/<[^>]+>/g, '').trim())
        .filter(Boolean)
    : Array.isArray(data.body)
      ? (data.body as string[])
      : [];

  return {
    id,
    slug: String(data.slug || id),
    title: String(data.title ?? ''),
    excerpt: String(data.excerpt ?? ''),
    category: String(data.category ?? data.categorySlug ?? 'इतर'),
    categorySlug: String(data.categorySlug ?? data.category ?? 'इतर'),
    author: String(data.author ?? 'ADMIN'),
    date: String(data.date ?? ''),
    readTimeMinutes: Number(data.readTimeMinutes ?? 3),
    imageUrl: String(data.imageUrl ?? ''),
    imageAlt: String(data.imageAlt ?? ''),
    location: data.location ? String(data.location) : undefined,
    mapLink: data.mapLink ? String(data.mapLink) : undefined,
    keywords: Array.isArray(data.keywords) ? (data.keywords as string[]) : [],
    highlights: Array.isArray(data.highlights) ? (data.highlights as string[]) : [],
    body: bodyParagraphs,
    bodyHtml: bodyHtml || paragraphsToHtml(bodyParagraphs),
    isPopular: Boolean(data.isPopular),
    isTrending: Boolean(data.isTrending),
    feedPage: Number(data.feedPage ?? 1),
    status: data.status === 'draft' ? 'draft' : 'published',
    sortOrder: Number(data.sortOrder ?? 0),
    isVisible: data.isVisible !== false,
    deletedAt: data.deletedAt ? String(data.deletedAt) : null,
    updatedAt: data.updatedAt ? String(data.updatedAt) : undefined,
  };
}

export async function fetchPublicSiteData(): Promise<PublicSiteData> {
  if (!isFirebaseConfigured || !db) {
    return readCache() ?? getDefaultData();
  }

  try {
    const [catSnap, artSnap, introSnap, siteSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'categories'),
          where('isVisible', '==', true),
          where('deletedAt', '==', null),
          orderBy('sortOrder', 'asc')
        )
      ),
      getDocs(
        query(
          collection(db, 'articles'),
          where('status', '==', 'published'),
          where('isVisible', '==', true),
          where('deletedAt', '==', null),
          orderBy('sortOrder', 'asc')
        )
      ),
      getDoc(doc(db, 'settings', 'intro')),
      getDoc(doc(db, 'settings', 'site')),
    ]);

    const categories: CategoryItem[] = !catSnap.empty
      ? catSnap.docs.map((d) => {
          const c = d.data();
          return {
            id: d.id,
            slug: String(c.slug ?? d.id),
            name: String(c.name ?? ''),
            sortOrder: Number(c.sortOrder ?? 0),
            isVisible: Boolean(c.isVisible),
            deletedAt: c.deletedAt ? String(c.deletedAt) : null,
            updatedAt: c.updatedAt ? String(c.updatedAt) : undefined,
          };
        })
      : DEFAULT_CATEGORIES;

    const articles: Article[] = !artSnap.empty
      ? artSnap.docs.map((d) => mapDocArticle(d.id, d.data() as Record<string, unknown>))
      : DEFAULT_ARTICLES;

    const intro: IntroSettings = introSnap.exists()
      ? {
          ...DEFAULT_INTRO_SETTINGS,
          ...(introSnap.data() as Partial<IntroSettings>),
          tiles:
            Array.isArray(introSnap.data().tiles) && introSnap.data().tiles.length > 0
              ? introSnap.data().tiles
              : DEFAULT_INTRO_SETTINGS.tiles,
        }
      : DEFAULT_INTRO_SETTINGS;

    const site: SiteSettings = siteSnap.exists()
      ? {
          ...DEFAULT_SITE_SETTINGS,
          ...(siteSnap.data() as Partial<SiteSettings>),
          themeColors: {
            ...DEFAULT_SITE_SETTINGS.themeColors,
            ...((siteSnap.data().themeColors as Record<string, string> | undefined) ?? {}),
          },
        }
      : DEFAULT_SITE_SETTINGS;

    const payload = { categories, articles, intro, site };
    writeCache(payload);
    return { ...payload, source: 'firebase' };
  } catch (err) {
    console.warn('Firebase unreachable, using fallback data:', err);
    return readCache() ?? getDefaultData();
  }
}

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  message: string;
}): Promise<boolean> {
  if (!isFirebaseConfigured || !db) {
    return true;
  }
  try {
    await addDoc(collection(db, 'contact_messages'), {
      name: payload.name.trim().slice(0, 120),
      email: payload.email.trim().slice(0, 200),
      message: payload.message.trim().slice(0, 3000),
      isRead: false,
      createdAt: new Date().toISOString(),
    });
    return true;
  } catch {
    return false;
  }
}

export function applyThemeAndSeo(site: SiteSettings): void {
  const root = document.documentElement;
  const c = site.themeColors;
  if (c) {
    if (c.primary) root.style.setProperty('--color-primary', c.primary);
    if (c.primaryHover) root.style.setProperty('--color-primary-hover', c.primaryHover);
    if (c.amber) root.style.setProperty('--color-amber', c.amber);
    if (c.amberHover) root.style.setProperty('--color-amber-hover', c.amberHover);
    if (c.amberDeep) root.style.setProperty('--color-amber-deep', c.amberDeep);
    if (c.surface) root.style.setProperty('--color-surface', c.surface);
    if (c.surfaceGround) root.style.setProperty('--color-surface-ground', c.surfaceGround);
    if (c.onSurface) root.style.setProperty('--color-on-surface', c.onSurface);
  }

  const title = site.seoTitle || site.siteTitle;
  if (title) document.title = title;

  const setMeta = (selector: string, content: string) => {
    if (!content) return;
    let el = document.querySelector(selector) as HTMLMetaElement | null;
    if (!el) {
      el = document.createElement('meta');
      if (selector.includes('property=')) {
        const match = selector.match(/property="([^"]+)"/);
        if (match) el.setAttribute('property', match[1]);
      } else {
        const match = selector.match(/name="([^"]+)"/);
        if (match) el.setAttribute('name', match[1]);
      }
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  };

  setMeta('meta[name="description"]', site.seoDescription);
  setMeta('meta[property="og:title"]', title);
  setMeta('meta[property="og:description"]', site.seoDescription);
  if (site.seoImageUrl) {
    setMeta('meta[property="og:image"]', site.seoImageUrl);
  }

  if (site.faviconUrl) {
    let link = document.querySelector('link[rel="icon"]') as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = site.faviconUrl;
  }
}
