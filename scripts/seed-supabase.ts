import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import {
  DEFAULT_ARTICLES,
  DEFAULT_CATEGORIES,
  DEFAULT_INTRO_SETTINGS,
  DEFAULT_SITE_SETTINGS,
  paragraphsToHtml,
} from '../src/data/defaults';

dotenv.config({ path: '.env.local' });
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error(
    'Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local'
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false },
});

function extFromMime(mime: string): string {
  if (mime.includes('png')) return 'png';
  if (mime.includes('webp')) return 'webp';
  if (mime.includes('gif')) return 'gif';
  if (mime.includes('svg')) return 'svg';
  return 'jpg';
}

async function uploadDataUri(
  dataUri: string,
  storagePathPrefix: string,
  altText: string
): Promise<string> {
  const match = dataUri.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return '';
  const mimeType = match[1];
  const base64 = match[2];
  const buffer = Buffer.from(base64, 'base64');
  const ext = extFromMime(mimeType);
  const filePath = `${storagePathPrefix}.${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from('media')
    .upload(filePath, buffer, {
      contentType: mimeType,
      upsert: true,
    });

  if (uploadErr) {
    console.warn(`Failed to upload ${filePath}:`, uploadErr.message);
    return '';
  }

  const { data: urlData } = supabase.storage.from('media').getPublicUrl(filePath);
  const publicUrl = urlData.publicUrl;

  await supabase.from('media_library').upsert(
    {
      file_path: filePath,
      public_url: publicUrl,
      alt_text: altText,
      size_bytes: buffer.length,
      mime_type: mimeType,
      deleted_at: null,
    },
    { onConflict: 'file_path' }
  );

  return publicUrl;
}

async function seed() {
  console.log('1. Seeding categories...');
  const catRows = DEFAULT_CATEGORIES.map((c) => ({
    slug: c.slug,
    name: c.name,
    sort_order: c.sortOrder,
    is_visible: c.isVisible,
    deleted_at: null,
  }));
  const { error: catErr } = await supabase
    .from('categories')
    .upsert(catRows, { onConflict: 'slug' });
  if (catErr) throw catErr;
  console.log(`   Upserted ${catRows.length} categories.`);

  console.log('2. Seeding articles...');
  const articleRows = DEFAULT_ARTICLES.map((a, idx) => ({
    slug: a.id,
    title: a.title,
    excerpt: a.excerpt,
    body_html: a.bodyHtml ?? paragraphsToHtml(a.body),
    category_slug: a.category,
    author: a.author,
    published_date: a.date,
    read_time_minutes: a.readTimeMinutes,
    image_url: a.imageUrl,
    image_alt: a.imageAlt,
    location: a.location ?? '',
    map_link: a.mapLink ?? '',
    keywords: a.keywords,
    highlights: a.highlights ?? [],
    is_popular: Boolean(a.isPopular),
    is_trending: Boolean(a.isTrending),
    feed_page: a.feedPage ?? 1,
    status: 'published',
    sort_order: idx + 1,
    is_visible: true,
    deleted_at: null,
  }));
  const { error: artErr } = await supabase
    .from('articles')
    .upsert(articleRows, { onConflict: 'slug' });
  if (artErr) throw artErr;
  console.log(`   Upserted ${articleRows.length} articles.`);

  console.log('3. Extracting intro images from src/data/intro.html...');
  const introPath = path.resolve(process.cwd(), 'src/data/intro.html');
  let logoUrl = DEFAULT_INTRO_SETTINGS.logoUrl;
  const tiles = [...DEFAULT_INTRO_SETTINGS.tiles];

  if (fs.existsSync(introPath)) {
    const html = fs.readFileSync(introPath, 'utf8');
    const logoMatch = html.match(/id="ts-logo"[^>]*><img[^>]+src="(data:[^"]+)"/);
    if (logoMatch) {
      logoUrl = await uploadDataUri(logoMatch[1], 'intro/logo', 'Think सांगलीकर Logo');
    }

    const tileMatches = [...html.matchAll(/class="ts-tile"[^>]*><img[^>]+src="(data:[^"]+)"[^>]*alt="([^"]*)"/g)];
    for (let i = 0; i < Math.min(tileMatches.length, tiles.length); i++) {
      const uploaded = await uploadDataUri(
        tileMatches[i][1],
        `intro/tile-${i + 1}`,
        tileMatches[i][2] || tiles[i].alt
      );
      if (uploaded) {
        tiles[i] = { ...tiles[i], imageUrl: uploaded };
      }
    }
  }

  console.log('4. Seeding intro_settings...');
  const { error: introErr } = await supabase.from('intro_settings').upsert(
    {
      id: 1,
      is_enabled: DEFAULT_INTRO_SETTINGS.isEnabled,
      greeting_prefix: DEFAULT_INTRO_SETTINGS.greetingPrefix,
      logo_url: logoUrl,
      tagline: DEFAULT_INTRO_SETTINGS.tagline,
      instagram_url: DEFAULT_INTRO_SETTINGS.instagramUrl,
      instagram_label: DEFAULT_INTRO_SETTINGS.instagramLabel,
      enter_label: DEFAULT_INTRO_SETTINGS.enterLabel,
      replay_label: DEFAULT_INTRO_SETTINGS.replayLabel,
      auto_close_ms: DEFAULT_INTRO_SETTINGS.autoCloseMs,
      tiles,
    },
    { onConflict: 'id' }
  );
  if (introErr) throw introErr;
  console.log('   Upserted intro_settings.');

  console.log('5. Seeding site_settings...');
  const { error: siteErr } = await supabase.from('site_settings').upsert(
    {
      id: 1,
      site_title: DEFAULT_SITE_SETTINGS.siteTitle,
      logo_text_top: DEFAULT_SITE_SETTINGS.logoTextTop,
      logo_text_bottom: DEFAULT_SITE_SETTINGS.logoTextBottom,
      logo_image_url: DEFAULT_SITE_SETTINGS.logoImageUrl,
      favicon_url: DEFAULT_SITE_SETTINGS.faviconUrl,
      top_tagline: DEFAULT_SITE_SETTINGS.topTagline,
      menu_items: DEFAULT_SITE_SETTINGS.menuItems,
      social_links: DEFAULT_SITE_SETTINGS.socialLinks,
      contact_location: DEFAULT_SITE_SETTINGS.contactLocation,
      contact_email: DEFAULT_SITE_SETTINGS.contactEmail,
      contact_intro: DEFAULT_SITE_SETTINGS.contactIntro,
      privacy_sections: DEFAULT_SITE_SETTINGS.privacySections,
      footer_copyright: DEFAULT_SITE_SETTINGS.footerCopyright,
      theme_colors: DEFAULT_SITE_SETTINGS.themeColors,
      seo_title: DEFAULT_SITE_SETTINGS.seoTitle,
      seo_description: DEFAULT_SITE_SETTINGS.seoDescription,
      seo_image_url: DEFAULT_SITE_SETTINGS.seoImageUrl,
    },
    { onConflict: 'id' }
  );
  if (siteErr) throw siteErr;
  console.log('   Upserted site_settings.');

  console.log('Seed completed successfully!');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
