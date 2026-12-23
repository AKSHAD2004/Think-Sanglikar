import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import { collection, doc, getDoc, getDocs, orderBy, query } from 'firebase/firestore';
import {
  FileText,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';
import { mapDocArticle } from '../lib/contentStore';
import {
  DEFAULT_ARTICLES,
  DEFAULT_CATEGORIES,
  DEFAULT_INTRO_SETTINGS,
  DEFAULT_SITE_SETTINGS,
} from '../data/defaults';
import {
  Article,
  CategoryItem,
  ContactMessage,
  IntroSettings,
  MediaItem,
  SiteSettings,
} from '../types';
import { ArticlesManager } from './components/ArticlesManager';
import { CategoriesManager } from './components/CategoriesManager';
import { IntroManager } from './components/IntroManager';
import { MediaManager } from './components/MediaManager';
import { SiteSettingsManager } from './components/SiteSettingsManager';
import { TrashManager } from './components/TrashManager';

type AdminTab =
  | 'dashboard'
  | 'articles'
  | 'categories'
  | 'intro'
  | 'media'
  | 'settings'
  | 'trash';

export default function AdminApp() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [articles, setArticles] = useState<Article[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [intro, setIntro] = useState<IntroSettings>(DEFAULT_INTRO_SETTINGS);
  const [site, setSite] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  }, []);

  const verifyAdminAndLoad = useCallback(async (nextUser: User | null) => {
    if (!nextUser || !db || !auth) {
      setIsAdmin(false);
      setAuthLoading(false);
      return;
    }

    try {
      const adminSnap = await getDoc(doc(db, 'admin_users', nextUser.uid));
      if (!adminSnap.exists()) {
        await signOut(auth);
        setUser(null);
        setIsAdmin(false);
        setAuthError('तुम्हाला प्रशासक प्रवेश नाही (Not an authorized admin).');
        setAuthLoading(false);
        return;
      }

      setIsAdmin(true);
      setAuthError(null);
    } catch {
      setIsAdmin(false);
      setAuthError('प्रशासक पडताळणी अयशस्वी (Admin verification failed).');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const loadAllAdminData = useCallback(async () => {
    if (!db) return;
    const [artSnap, catSnap, mediaSnap, msgSnap, introSnap, siteSnap] = await Promise.all([
      getDocs(query(collection(db, 'articles'), orderBy('sortOrder', 'asc'))),
      getDocs(query(collection(db, 'categories'), orderBy('sortOrder', 'asc'))),
      getDocs(query(collection(db, 'media_library'), orderBy('createdAt', 'desc'))),
      getDocs(query(collection(db, 'contact_messages'), orderBy('createdAt', 'desc'))),
      getDoc(doc(db, 'settings', 'intro')),
      getDoc(doc(db, 'settings', 'site')),
    ]);

    setArticles(artSnap.docs.map((d) => mapDocArticle(d.id, d.data() as Record<string, unknown>)));

    setCategories(
      catSnap.docs.map((d) => {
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
    );

    setMedia(
      mediaSnap.docs.map((d) => {
        const m = d.data();
        return {
          id: d.id,
          filePath: String(m.filePath ?? ''),
          publicUrl: String(m.publicUrl ?? ''),
          altText: String(m.altText ?? ''),
          sizeBytes: Number(m.sizeBytes ?? 0),
          mimeType: String(m.mimeType ?? 'image/webp'),
          deletedAt: m.deletedAt ? String(m.deletedAt) : null,
          createdAt: String(m.createdAt ?? ''),
        };
      })
    );

    setMessages(
      msgSnap.docs.map((d) => {
        const m = d.data();
        return {
          id: d.id,
          name: String(m.name ?? ''),
          email: String(m.email ?? ''),
          message: String(m.message ?? ''),
          isRead: Boolean(m.isRead),
          createdAt: String(m.createdAt ?? ''),
        };
      })
    );

    if (introSnap.exists()) {
      const i = introSnap.data() as Partial<IntroSettings>;
      setIntro({
        ...DEFAULT_INTRO_SETTINGS,
        ...i,
        tiles: Array.isArray(i.tiles) && i.tiles.length > 0 ? i.tiles : DEFAULT_INTRO_SETTINGS.tiles,
      });
    }

    if (siteSnap.exists()) {
      const s = siteSnap.data() as Partial<SiteSettings>;
      setSite({
        ...DEFAULT_SITE_SETTINGS,
        ...s,
        themeColors: {
          ...DEFAULT_SITE_SETTINGS.themeColors,
          ...(s.themeColors ?? {}),
        },
      });
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      void verifyAdminAndLoad(nextUser);
    });

    return () => unsubscribe();
  }, [verifyAdminAndLoad]);

  useEffect(() => {
    if (isAdmin) {
      void loadAllAdminData();
    }
  }, [isAdmin, loadAllAdminData]);

  const enterDemoMode = useCallback(() => {
    setIsDemoMode(true);
    setAuthError(null);
    setArticles(DEFAULT_ARTICLES);
    setCategories(DEFAULT_CATEGORIES);
    setMedia([]);
    setMessages([]);
    setIntro(DEFAULT_INTRO_SETTINGS);
    setSite(DEFAULT_SITE_SETTINGS);
  }, []);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (
      email.trim().toLowerCase() === 'demo@thinksanglikar.in' &&
      password === 'Demo@1234'
    ) {
      enterDemoMode();
      return;
    }
    if (!isFirebaseConfigured || !auth) {
      setAuthError(
        'लॉगिन करण्यासाठी कृपया .env.local किंवा Vercel मध्ये VITE_FIREBASE_* सेट करा किंवा डेमो लॉगिन वापरा.'
      );
      return;
    }
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch {
      setAuthError('लॉगिन अयशस्वी: ई-मेल किंवा पासवर्ड तपासा.');
    }
  };

  const handleForgotPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!auth || !email.trim()) return;
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim(), {
        url: `${window.location.origin}/admin`,
      });
      setForgotSent(true);
    } catch (err) {
      setAuthError((err as Error).message);
    }
  };

  const handleLogout = async () => {
    if (isDemoMode) {
      setIsDemoMode(false);
      return;
    }
    if (!auth) return;
    await signOut(auth);
    setUser(null);
    setIsAdmin(false);
  };

  const stats = useMemo(() => {
    const activeArt = articles.filter((a) => !a.deletedAt);
    const published = activeArt.filter((a) => (a.status ?? 'published') === 'published').length;
    const drafts = activeArt.filter((a) => a.status === 'draft').length;
    const activeCats = categories.filter((c) => !c.deletedAt).length;
    const activeMedia = media.filter((m) => !m.deletedAt).length;
    const trashCount =
      articles.filter((a) => Boolean(a.deletedAt)).length +
      categories.filter((c) => Boolean(c.deletedAt)).length +
      media.filter((m) => Boolean(m.deletedAt)).length;
    const recent = [...activeArt]
      .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
      .slice(0, 5);
    return { published, drafts, activeCats, activeMedia, trashCount, recent };
  }, [articles, categories, media]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-surface-ground flex items-center justify-center text-sm text-on-surface-muted">
        तपासणी सुरू आहे... (Checking session...)
      </div>
    );
  }

  if ((!user || !isAdmin) && !isDemoMode) {
    return (
      <div className="min-h-screen bg-surface-ground flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-surface border border-outline rounded-md shadow-sm p-6 flex flex-col gap-5">
          <div className="text-center">
            <span className="inline-block px-3 py-1 bg-amber text-amber-deep text-xs font-bold rounded-full mb-2">
              Think सांगलीकर
            </span>
            <h1 className="font-headline text-xl font-bold text-on-surface">
              प्रशासक लॉगिन (Admin Login)
            </h1>
            <p className="text-xs text-on-surface-muted mt-1">
              फक्त अधिकृत प्रशासकांसाठी (Authorized Admins Only)
            </p>
          </div>

          {!isFirebaseConfigured && (
            <div className="p-3 bg-amber/15 border border-amber text-amber-deep text-xs rounded space-y-1">
              <div className="font-bold">Firebase कॉन्फिगरेशन बाकी आहे</div>
              <div>
                लॉगिन सुरू करण्यासाठी <code className="bg-surface px-1 rounded">.env.local</code> किंवा Vercel मध्ये{' '}
                <code className="bg-surface px-1 rounded">VITE_FIREBASE_API_KEY</code> आणि इतर Firebase की जोडा.
              </div>
            </div>
          )}

          {authError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded">
              {authError}
            </div>
          )}

          {forgotMode ? (
            forgotSent ? (
              <div className="space-y-3 text-center text-sm">
                <p className="text-emerald-700 font-semibold">
                  पासवर्ड रीसेट लिंक तुमच्या ई-मेलवर पाठवली आहे.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(false);
                    setForgotSent(false);
                  }}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  लॉगिनकडे परत जा (Back to Login)
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="flex flex-col gap-4">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold">ई-मेल (Email)</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="px-3 py-2 border border-outline-strong rounded text-sm"
                  />
                </label>
                <button
                  type="submit"
                  className="py-2.5 bg-primary text-on-primary text-xs font-semibold rounded hover:bg-primary-hover"
                >
                  रीसेट लिंक पाठवा (Send Reset Link)
                </button>
                <button
                  type="button"
                  onClick={() => setForgotMode(false)}
                  className="text-xs text-on-surface-muted hover:text-primary"
                >
                  लॉगिनकडे परत जा (Back to Login)
                </button>
              </form>
            )
          ) : (
            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold">ई-मेल (Email)</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="px-3 py-2 border border-outline-strong rounded text-sm"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold">पासवर्ड (Password)</span>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="px-3 py-2 border border-outline-strong rounded text-sm"
                />
              </label>
              <button
                type="submit"
                className="py-2.5 bg-primary text-on-primary text-xs font-semibold rounded hover:bg-primary-hover"
              >
                लॉगिन करा (Login)
              </button>
              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => setForgotMode(true)}
                  className="text-primary hover:underline"
                >
                  पासवर्ड विसरलात? (Forgot Password?)
                </button>
                <a href="/" className="text-on-surface-muted hover:text-primary">
                  संकेतस्थळ पाहा →
                </a>
              </div>

              <div className="mt-2 pt-3 border-t border-outline text-xs flex flex-col gap-2">
                <div className="text-on-surface-muted">
                  <span className="font-semibold text-on-surface">डेमो खाते (Dummy Demo Login):</span>{' '}
                  <code className="bg-surface-ground px-1 rounded">demo@thinksanglikar.in</code> /{' '}
                  <code className="bg-surface-ground px-1 rounded">Demo@1234</code>
                </div>
                <button
                  type="button"
                  onClick={enterDemoMode}
                  className="w-full py-2 border border-outline-strong bg-surface-ground text-on-surface font-semibold rounded hover:border-primary hover:text-primary transition-colors"
                >
                  डेमो डॅशबोर्ड उघडा (Open Demo Dashboard)
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; hint: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'डॅशबोर्ड', hint: 'Dashboard', icon: LayoutDashboard },
    { id: 'articles', label: 'लेख व बातम्या', hint: 'Articles, Places, History', icon: FileText },
    { id: 'categories', label: 'श्रेणी', hint: 'Categories', icon: FolderKanban },
    { id: 'intro', label: 'प्रस्तावना स्क्रीन', hint: 'Intro Screen', icon: Sparkles },
    { id: 'media', label: 'मीडिया लायब्ररी', hint: 'Media Library', icon: ImageIcon },
    { id: 'settings', label: 'संकेतस्थळ सेटिंग्ज', hint: 'Site, Theme, SEO', icon: Settings },
    { id: 'trash', label: `कचरापेटी (${stats.trashCount})`, hint: 'Trash & Restore', icon: Trash2 },
  ];

  return (
    <div className="min-h-screen bg-surface-ground flex flex-col md:flex-row overflow-x-hidden">
      {/* Sidebar */}
      <aside className="md:w-64 bg-surface border-b md:border-b-0 md:border-r border-outline shrink-0 sticky top-0 z-30 md:static">
        <div className="px-4 py-3.5 border-b border-outline flex items-center justify-between">
          <div>
            <span className="font-headline text-base font-bold text-primary block">
              Think सांगलीकर
            </span>
            <span className="text-[11px] text-on-surface-muted">Admin Panel</span>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen((p) => !p)}
            className="md:hidden p-1.5 border border-outline rounded"
            aria-label="Toggle Menu"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        <nav className={`${mobileNavOpen ? 'flex' : 'hidden'} md:flex flex-col p-3 gap-1`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`flex items-center gap-3 px-3 py-2.5 rounded text-left transition-colors ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface hover:bg-surface-ground'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold leading-tight">{item.label}</div>
                  <div
                    className={`text-[10px] leading-tight ${
                      active ? 'text-on-primary/80' : 'text-on-surface-muted'
                    }`}
                  >
                    {item.hint}
                  </div>
                </div>
              </button>
            );
          })}

          <div className="pt-4 mt-4 border-t border-outline flex flex-col gap-2">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 text-xs font-semibold text-primary hover:underline"
            >
              संकेतस्थळ उघडा (View Live Site) ↗
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-on-surface-muted hover:text-primary"
            >
              <LogOut className="w-4 h-4" />
              <span>लॉगआउट (Logout)</span>
            </button>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-3 sm:p-6 max-w-6xl w-full mx-auto">
        <header className="mb-6">
          <h1 className="font-headline text-xl font-bold text-on-surface">
            {navItems.find((n) => n.id === activeTab)?.label}
          </h1>
          <p className="text-xs text-on-surface-muted">
            {isDemoMode ? 'demo@thinksanglikar.in (डेमो मोड / Local Preview)' : user?.email}
          </p>
          {isDemoMode && (
            <div className="mt-2 p-2.5 bg-amber/15 border border-amber text-amber-deep text-xs rounded">
              डेमो मोड (Demo Mode): हा फक्त स्थानिक पूर्वावलोकन आहे. Firebase डेटाबेसमध्ये सेव्ह करण्यासाठी अधिकृत प्रशासक खात्याने लॉगिन करा.
            </div>
          )}
        </header>

        {activeTab === 'dashboard' && (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-surface border border-outline rounded-md p-4">
                <div className="text-xs text-on-surface-muted">प्रकाशित लेख (Published)</div>
                <div className="font-headline text-2xl font-bold text-primary mt-1">
                  {stats.published}
                </div>
              </div>
              <div className="bg-surface border border-outline rounded-md p-4">
                <div className="text-xs text-on-surface-muted">मसुदे (Drafts)</div>
                <div className="font-headline text-2xl font-bold text-on-surface mt-1">
                  {stats.drafts}
                </div>
              </div>
              <div className="bg-surface border border-outline rounded-md p-4">
                <div className="text-xs text-on-surface-muted">श्रेणी (Categories)</div>
                <div className="font-headline text-2xl font-bold text-on-surface mt-1">
                  {stats.activeCats}
                </div>
              </div>
              <div className="bg-surface border border-outline rounded-md p-4">
                <div className="text-xs text-on-surface-muted">मीडिया (Images)</div>
                <div className="font-headline text-2xl font-bold text-on-surface mt-1">
                  {stats.activeMedia}
                </div>
              </div>
            </div>

            <div className="bg-surface border border-outline rounded-md p-5">
              <h2 className="font-headline text-base font-bold mb-3">
                अलीकडे संपादित केलेले लेख (Recently Edited)
              </h2>
              <div className="divide-y divide-outline">
                {stats.recent.map((art) => (
                  <div key={art.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{art.title}</div>
                      <div className="text-xs text-on-surface-muted">
                        {art.category} · {art.status === 'draft' ? 'मसुदा' : 'प्रकाशित'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('articles')}
                      className="text-xs font-semibold text-primary hover:underline shrink-0"
                    >
                      संपादित करा
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'articles' && (
          <ArticlesManager
            articles={articles}
            categories={categories}
            media={media}
            onRefresh={loadAllAdminData}
            onNotify={notify}
          />
        )}

        {activeTab === 'categories' && (
          <CategoriesManager
            categories={categories}
            onRefresh={loadAllAdminData}
            onNotify={notify}
          />
        )}

        {activeTab === 'intro' && (
          <IntroManager
            intro={intro}
            media={media}
            onRefresh={loadAllAdminData}
            onNotify={notify}
          />
        )}

        {activeTab === 'media' && (
          <MediaManager
            media={media}
            onRefresh={loadAllAdminData}
            onNotify={notify}
          />
        )}

        {activeTab === 'settings' && (
          <SiteSettingsManager
            site={site}
            media={media}
            messages={messages}
            onRefresh={loadAllAdminData}
            onNotify={notify}
          />
        )}

        {activeTab === 'trash' && (
          <TrashManager
            articles={articles}
            categories={categories}
            media={media}
            onRefresh={loadAllAdminData}
            onNotify={notify}
          />
        )}
      </main>

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-[110] px-4 py-2.5 bg-on-surface text-surface text-xs font-semibold rounded shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
