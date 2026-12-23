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
import { isSupabaseConfigured, supabase } from './supabase';

const CACHE_KEY = 'thinksanglikar_public_cache_v1';

export interface PublicSiteData {
  categories: CategoryItem[];
  articles: Article[];
  intro: IntroSettings;
  site: SiteSettings;
  source: 'supabase' | 'cache' | 'default';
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

export function mapDbArticle(row: Record<string, unknown>): Article {
  const bodyHtml = typeof row.body_html === 'string' ? row.body_html : '';
  const bodyParagraphs = bodyHtml
    ? bodyHtml
        .split(/<\/p>\s*<p[^>]*>/i)
        .map((s) => s.replace(/<[^>]+>/g, '').trim())
        .filter(Boolean)
    : [];

  return {
    id: String(row.slug || row.id),
    slug: String(row.slug || row.id),
    title: String(row.title ?? ''),
    excerpt: String(row.excerpt ?? ''),
    category: String(row.category_slug ?? 'इतर'),
    categorySlug: String(row.category_slug ?? 'इतर'),
    author: String(row.author ?? 'ADMIN'),
    date: String(row.published_date ?? ''),
    readTimeMinutes: Number(row.read_time_minutes ?? 3),
    imageUrl: String(row.image_url ?? ''),
    imageAlt: String(row.image_alt ?? ''),
    location: row.location ? String(row.location) : undefined,
    mapLink: row.map_link ? String(row.map_link) : undefined,
    keywords: Array.isArray(row.keywords) ? (row.keywords as string[]) : [],
    highlights: Array.isArray(row.highlights) ? (row.highlights as string[]) : [],
    body: bodyParagraphs,
    bodyHtml: bodyHtml || paragraphsToHtml(bodyParagraphs),
    isPopular: Boolean(row.is_popular),
    isTrending: Boolean(row.is_trending),
    feedPage: Number(row.feed_page ?? 1),
    status: (row.status === 'draft' ? 'draft' : 'published'),
    sortOrder: Number(row.sort_order ?? 0),
    isVisible: row.is_visible !== false,
    deletedAt: row.deleted_at ? String(row.deleted_at) : null,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export async function fetchPublicSiteData(): Promise<PublicSiteData> {
  if (!isSupabaseConfigured || !supabase) {
    return readCache() ?? getDefaultData();
  }

  try {
    const [catRes, artRes, introRes, siteRes] = await Promise.all([
      supabase
        .from('categories')
        .select('*')
        .eq('is_visible', true)
        .is('deleted_at', null)
        .order('sort_order', { ascending: true }),
      supabase
        .from('articles')
        .select('*')
        .eq('status', 'published')
        .eq('is_visible', true)
        .is('deleted_at', null)
        .order('sort_order', { ascending: true }),
      supabase.from('intro_settings').select('*').eq('id', 1).maybeSingle(),
      supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
    ]);

    if (catRes.error || artRes.error || introRes.error || siteRes.error) {
      throw catRes.error || artRes.error || introRes.error || siteRes.error;
    }

    const categories: CategoryItem[] =
      catRes.data && catRes.data.length > 0
        ? catRes.data.map((c) => ({
            id: String(c.id),
            slug: String(c.slug),
            name: String(c.name),
            sortOrder: Number(c.sort_order ?? 0),
            isVisible: Boolean(c.is_visible),
            deletedAt: c.deleted_at ? String(c.deleted_at) : null,
            updatedAt: c.updated_at ? String(c.updated_at) : undefined,
          }))
        : DEFAULT_CATEGORIES;

    const articles: Article[] =
      artRes.data && artRes.data.length > 0
        ? artRes.data.map((row) => mapDbArticle(row as Record<string, unknown>))
        : DEFAULT_ARTICLES;

    const iRow = introRes.data;
    const intro: IntroSettings = iRow
      ? {
          isEnabled: Boolean(iRow.is_enabled),
          greetingPrefix: String(iRow.greeting_prefix ?? DEFAULT_INTRO_SETTINGS.greetingPrefix),
          logoUrl: String(iRow.logo_url ?? ''),
          tagline: String(iRow.tagline ?? DEFAULT_INTRO_SETTINGS.tagline),
          instagramUrl: String(iRow.instagram_url ?? DEFAULT_INTRO_SETTINGS.instagramUrl),
          instagramLabel: String(iRow.instagram_label ?? DEFAULT_INTRO_SETTINGS.instagramLabel),
          enterLabel: String(iRow.enter_label ?? DEFAULT_INTRO_SETTINGS.enterLabel),
          replayLabel: String(iRow.replay_label ?? DEFAULT_INTRO_SETTINGS.replayLabel),
          autoCloseMs: Number(iRow.auto_close_ms ?? 6000),
          tiles: Array.isArray(iRow.tiles) && iRow.tiles.length > 0 ? iRow.tiles : DEFAULT_INTRO_SETTINGS.tiles,
          updatedAt: iRow.updated_at ? String(iRow.updated_at) : undefined,
        }
      : DEFAULT_INTRO_SETTINGS;

    const sRow = siteRes.data;
    const site: SiteSettings = sRow
      ? {
          siteTitle: String(sRow.site_title ?? DEFAULT_SITE_SETTINGS.siteTitle),
          logoTextTop: String(sRow.logo_text_top ?? DEFAULT_SITE_SETTINGS.logoTextTop),
          logoTextBottom: String(sRow.logo_text_bottom ?? DEFAULT_SITE_SETTINGS.logoTextBottom),
          logoImageUrl: String(sRow.logo_image_url ?? ''),
          faviconUrl: String(sRow.favicon_url ?? ''),
          topTagline: String(sRow.top_tagline ?? DEFAULT_SITE_SETTINGS.topTagline),
          menuItems: Array.isArray(sRow.menu_items) ? sRow.menu_items : DEFAULT_SITE_SETTINGS.menuItems,
          socialLinks: Array.isArray(sRow.social_links) ? sRow.social_links : DEFAULT_SITE_SETTINGS.socialLinks,
          contactLocation: String(sRow.contact_location ?? DEFAULT_SITE_SETTINGS.contactLocation),
          contactEmail: String(sRow.contact_email ?? DEFAULT_SITE_SETTINGS.contactEmail),
          contactIntro: String(sRow.contact_intro ?? DEFAULT_SITE_SETTINGS.contactIntro),
          privacySections: Array.isArray(sRow.privacy_sections)
            ? sRow.privacy_sections
            : DEFAULT_SITE_SETTINGS.privacySections,
          footerCopyright: String(sRow.footer_copyright ?? DEFAULT_SITE_SETTINGS.footerCopyright),
          themeColors: {
            ...DEFAULT_SITE_SETTINGS.themeColors,
            ...(typeof sRow.theme_colors === 'object' && sRow.theme_colors ? sRow.theme_colors : {}),
          },
          seoTitle: String(sRow.seo_title ?? DEFAULT_SITE_SETTINGS.seoTitle),
          seoDescription: String(sRow.seo_description ?? DEFAULT_SITE_SETTINGS.seoDescription),
          seoImageUrl: String(sRow.seo_image_url ?? ''),
          updatedAt: sRow.updated_at ? String(sRow.updated_at) : undefined,
        }
      : DEFAULT_SITE_SETTINGS;

    const payload = { categories, articles, intro, site };
    writeCache(payload);
    return { ...payload, source: 'supabase' };
  } catch (err) {
    console.warn('Supabase unreachable, using fallback data:', err);
    return readCache() ?? getDefaultData();
  }
}

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  message: string;
}): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) {
    return true;
  }
  const { error } = await supabase.from('contact_messages').insert({
    name: payload.name.trim().slice(0, 120),
    email: payload.email.trim().slice(0, 200),
    message: payload.message.trim().slice(0, 3000),
  });
  return !error;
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
