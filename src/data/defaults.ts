import { ARTICLES, CATEGORIES } from './articles';
import {
  Article,
  CategoryItem,
  IntroSettings,
  SiteSettings,
} from '../types';

export function paragraphsToHtml(paragraphs: string[]): string {
  return paragraphs
    .map((p) => `<p>${p.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`)
    .join('\n');
}

export const DEFAULT_CATEGORIES: CategoryItem[] = CATEGORIES.map((name, idx) => ({
  id: `cat-${idx + 1}`,
  slug: name,
  name,
  sortOrder: idx + 1,
  isVisible: true,
  deletedAt: null,
}));

export const DEFAULT_ARTICLES: Article[] = ARTICLES.map((a, idx) => ({
  ...a,
  slug: a.id,
  categorySlug: a.category,
  bodyHtml: paragraphsToHtml(a.body),
  mapLink: '',
  status: 'published',
  sortOrder: idx + 1,
  isVisible: true,
  deletedAt: null,
}));

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteTitle: 'ThinkSanglikar – एक पाऊल समृद्ध सांगली च्या दिशेने!',
  logoTextTop: 'think',
  logoTextBottom: 'सांगलीकर',
  logoImageUrl: '',
  faviconUrl: '',
  topTagline: 'SANGLI MAHARASHTRA MARATHI CULTURE, TEMPLES',
  menuItems: [
    { id: 'menu-contact', label: 'CONTACT', action: 'contact', isVisible: true },
    { id: 'menu-privacy', label: 'PRIVACY POLICY', action: 'privacy', isVisible: true },
  ],
  socialLinks: [
    { id: 'soc-fb', network: 'Facebook', url: '', isVisible: true },
    { id: 'soc-ig', network: 'Instagram', url: 'https://www.instagram.com/thinksanglikar/', isVisible: true },
    { id: 'soc-yt', network: 'YouTube', url: '', isVisible: true },
  ],
  contactLocation: 'सांगली, महाराष्ट्र',
  contactEmail: 'contact@thinksanglikar.in',
  contactIntro:
    'सांगलीचा इतिहास, पर्यटन स्थळे, व्यक्तीविशेष किंवा स्थानिक बातम्यांविषयी तुमचे लेख, सूचना आणि अभिप्राय आम्हाला नक्की कळवा.',
  privacySections: [
    {
      title: '१. माहितीची जपणूक',
      body: 'तुम्ही जतन केलेले लेख (Saved Articles) केवळ तुमच्या स्वतःच्या ब्राउझरमध्ये (localStorage) साठवले जातात. आम्ही कोणतीही वैयक्तिक माहिती तृतीय पक्षांना विकत किंवा शेअर करत नाही.',
    },
    {
      title: '२. संपादकीय सामग्री',
      body: 'या संकेतस्थळावरील ऐतिहासिक आणि सांस्कृतिक लेख सार्वजनिक संदर्भ आणि स्थानिक परंपरेवर आधारित आहेत. कोणतीही दुरुस्ती किंवा सूचना असल्यास कृपया संपर्क विभागातून कळवावे.',
    },
    {
      title: '३. अद्ययावत माहिती',
      body: 'हे गोपनीयता धोरण आवश्यकतेनुसार अद्ययावत केले जाऊ शकते. शेवटचा बदल: २०२६.',
    },
  ],
  footerCopyright: 'Copyright © 2026 - Think Sanglikar',
  themeColors: {
    primary: '#b11621',
    primaryHover: '#91121b',
    amber: '#ff9e06',
    amberHover: '#f09200',
    amberDeep: '#673d00',
    surface: '#ffffff',
    surfaceGround: '#fafbfc',
    onSurface: '#192a3d',
  },
  seoTitle: 'ThinkSanglikar – एक पाऊल समृद्ध सांगली च्या दिशेने!',
  seoDescription:
    'एक पाऊल समृद्ध सांगली च्या दिशेने! सांगलीचा इतिहास, पर्यटन स्थळे, व्यक्तीविशेष आणि बातम्यांचे मराठी पोर्टल.',
  seoImageUrl: '',
};

export const DEFAULT_INTRO_SETTINGS: IntroSettings = {
  isEnabled: true,
  greetingPrefix: 'सांगलीकरांनो!',
  logoUrl: '',
  tagline: 'सांगलीकरांच्या प्रेमातून, सांगलीच्या प्रगतीसाठी',
  instagramUrl: 'https://www.instagram.com/thinksanglikar/',
  instagramLabel: 'इन्स्टाग्रामवर फॉलो करा',
  enterLabel: 'संकेतस्थळ पाहा →',
  replayLabel: '↻ पुन्हा पाहा',
  autoCloseMs: 6000,
  tiles: [
    {
      id: 'tile-1',
      caption: 'कृष्णामाई',
      alt: 'कृष्णामाई',
      imageUrl: '',
      objectPosition: '65% 50%',
      fromTransform: 'translate(-60px,-60px)',
      delay: '0.00s',
    },
    {
      id: 'tile-2',
      caption: 'आपली सांगली',
      alt: 'आपली सांगली',
      imageUrl: '',
      objectPosition: '50% 80%',
      fromTransform: 'translate(0,-90px)',
      delay: '0.09s',
    },
    {
      id: 'tile-3',
      caption: 'श्री गणपती मंदिर',
      alt: 'श्री गणपती मंदिर',
      imageUrl: '',
      objectPosition: '50% 60%',
      fromTransform: 'translate(60px,-60px)',
      delay: '0.18s',
    },
    {
      id: 'tile-4',
      caption: 'गणपती बाप्पा मोरया',
      alt: 'गणपती बाप्पा मोरया',
      imageUrl: '',
      objectPosition: '50% 55%',
      fromTransform: 'translate(-60px,60px)',
      delay: '0.27s',
    },
    {
      id: 'tile-5',
      caption: 'छत्रपती शिवाजी महाराज',
      alt: 'छत्रपती शिवाजी महाराज',
      imageUrl: '',
      objectPosition: '52% 30%',
      fromTransform: 'translate(0,90px)',
      delay: '0.36s',
    },
    {
      id: 'tile-6',
      caption: 'ऐतिहासिक वारसा',
      alt: 'ऐतिहासिक वारसा',
      imageUrl: '',
      objectPosition: '50% 55%',
      fromTransform: 'translate(60px,60px)',
      delay: '0.45s',
    },
  ],
};
