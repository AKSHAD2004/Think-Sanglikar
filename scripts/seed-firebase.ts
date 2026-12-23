import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { cert, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import {
  DEFAULT_ARTICLES,
  DEFAULT_CATEGORIES,
  DEFAULT_INTRO_SETTINGS,
  DEFAULT_SITE_SETTINGS,
  paragraphsToHtml,
} from '../src/data/defaults';

dotenv.config({ path: '.env.local' });
dotenv.config();

const serviceAccountPath =
  process.env.FIREBASE_SERVICE_ACCOUNT_PATH || './firebase-service-account.json';
const storageBucket = process.env.VITE_FIREBASE_STORAGE_BUCKET;

const resolvedPath = path.resolve(process.cwd(), serviceAccountPath);
if (!fs.existsSync(resolvedPath)) {
  console.error(`Service account JSON not found at: ${resolvedPath}`);
  console.error('Download it from Firebase Console -> Project Settings -> Service Accounts.');
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));

initializeApp({
  credential: cert(serviceAccount),
  storageBucket: storageBucket || `${serviceAccount.project_id}.firebasestorage.app`,
});

const db = getFirestore();
const bucket = getStorage().bucket();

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
  const filePath = `media/${storagePathPrefix}.${ext}`;

  const file = bucket.file(filePath);
  await file.save(buffer, {
    metadata: { contentType: mimeType },
    public: true,
  });

  const publicUrl = `https://storage.googleapis.com/${bucket.name}/${filePath}`;
  const docId = filePath.replace(/[^a-zA-Z0-9_-]/g, '_');

  await db.collection('media_library').doc(docId).set(
    {
      filePath,
      publicUrl,
      altText,
      sizeBytes: buffer.length,
      mimeType,
      deletedAt: null,
      createdAt: new Date().toISOString(),
    },
    { merge: true }
  );

  return publicUrl;
}

async function seed() {
  console.log('1. Seeding categories...');
  for (const c of DEFAULT_CATEGORIES) {
    await db.collection('categories').doc(c.id).set(
      {
        slug: c.slug,
        name: c.name,
        sortOrder: c.sortOrder,
        isVisible: c.isVisible,
        deletedAt: null,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  }
  console.log(`   Upserted ${DEFAULT_CATEGORIES.length} categories.`);

  console.log('2. Seeding articles...');
  for (let idx = 0; idx < DEFAULT_ARTICLES.length; idx++) {
    const a = DEFAULT_ARTICLES[idx];
    await db
      .collection('articles')
      .doc(a.id)
      .set(
        {
          slug: a.id,
          title: a.title,
          excerpt: a.excerpt,
          bodyHtml: a.bodyHtml ?? paragraphsToHtml(a.body),
          category: a.category,
          categorySlug: a.category,
          author: a.author,
          date: a.date,
          readTimeMinutes: a.readTimeMinutes,
          imageUrl: a.imageUrl,
          imageAlt: a.imageAlt,
          location: a.location ?? '',
          mapLink: a.mapLink ?? '',
          keywords: a.keywords,
          highlights: a.highlights ?? [],
          isPopular: Boolean(a.isPopular),
          isTrending: Boolean(a.isTrending),
          feedPage: a.feedPage ?? 1,
          status: 'published',
          sortOrder: idx + 1,
          isVisible: true,
          deletedAt: null,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
  }
  console.log(`   Upserted ${DEFAULT_ARTICLES.length} articles.`);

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
    const tileMatches = [
      ...html.matchAll(/class="ts-tile"[^>]*><img[^>]+src="(data:[^"]+)"[^>]*alt="([^"]*)"/g),
    ];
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

  console.log('4. Seeding settings/intro...');
  await db
    .collection('settings')
    .doc('intro')
    .set(
      {
        ...DEFAULT_INTRO_SETTINGS,
        logoUrl,
        tiles,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

  console.log('5. Seeding settings/site...');
  await db
    .collection('settings')
    .doc('site')
    .set(
      {
        ...DEFAULT_SITE_SETTINGS,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );

  console.log('Firebase seed completed successfully!');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
