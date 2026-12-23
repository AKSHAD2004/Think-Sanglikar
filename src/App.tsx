import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import {
  DEFAULT_ARTICLES,
  DEFAULT_CATEGORIES,
  DEFAULT_INTRO_SETTINGS,
  DEFAULT_SITE_SETTINGS,
} from './data/defaults';
import {
  applyThemeAndSeo,
  fetchPublicSiteData,
} from './lib/contentStore';
import {
  ActiveModal,
  Article,
  Category,
  CategoryFilter,
  CategoryItem,
  IntroSettings,
  SiteSettings,
} from './types';
import { TopBar } from './components/TopBar';
import { ArticleCard } from './components/ArticleCard';
import { Sidebar } from './components/Sidebar';
import { TrendingStrip } from './components/TrendingStrip';
import { Footer } from './components/Footer';
import { ArticleReader } from './components/ArticleReader';
import { UtilityModal } from './components/UtilityModal';
import { IntroOverlay } from './components/IntroOverlay';

const BOOKMARKS_KEY = 'thinksanglikar_bookmarks_v1';
const PAGE_SIZE = 10;

export default function App() {
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [articles, setArticles] = useState<Article[]>(DEFAULT_ARTICLES);
  const [introSettings, setIntroSettings] = useState<IntroSettings>(DEFAULT_INTRO_SETTINGS);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem(BOOKMARKS_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    fetchPublicSiteData().then((data) => {
      if (!active) return;
      setCategories(data.categories);
      setArticles(data.articles);
      setIntroSettings(data.intro);
      setSiteSettings(data.site);
      applyThemeAndSeo(data.site);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
    } catch {
      // Ignore storage quota errors
    }
  }, [bookmarks]);

  // Restore article view from URL hash if present
  useEffect(() => {
    const syncFromHash = () => {
      const rawHash = window.location.hash.replace('#', '');
      if (!rawHash) return;
      const found = articles.find((a) => a.id === rawHash);
      if (found) {
        setSelectedArticleId(found.id);
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [articles]);

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  };

  const selectedArticle = useMemo(
    () => articles.find((a) => a.id === selectedArticleId) ?? null,
    [articles, selectedArticleId]
  );

  const popularPosts = useMemo(
    () => articles.filter((a) => a.isPopular),
    [articles]
  );

  const trendingPosts = useMemo(() => {
    const marked = articles.filter((a) => a.isTrending);
    return marked.length >= 4 ? marked : [...marked, ...articles].slice(0, 8);
  }, [articles]);

  const isFiltered = activeCategory !== 'all' || searchQuery.trim().length > 0;
  const totalPages = Math.max(1, Math.ceil(articles.length / PAGE_SIZE));

  const displayedArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!isFiltered) {
      const start = (currentPage - 1) * PAGE_SIZE;
      return articles.slice(start, start + PAGE_SIZE);
    }
    return articles.filter((article) => {
      const matchesCat =
        activeCategory === 'all' || article.category === activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      const haystack = [
        article.title,
        article.excerpt,
        article.category,
        article.location ?? '',
        ...article.keywords,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [articles, activeCategory, searchQuery, currentPage, isFiltered]);

  const relatedArticles = useMemo(() => {
    if (!selectedArticle) return [];
    const sameCat = articles.filter(
      (a) => a.id !== selectedArticle.id && a.category === selectedArticle.category
    );
    const others = articles.filter(
      (a) => a.id !== selectedArticle.id && a.category !== selectedArticle.category
    );
    return [...sameCat, ...others].slice(0, 4);
  }, [articles, selectedArticle]);

  const bookmarkedArticles = useMemo(
    () => articles.filter((a) => bookmarks.includes(a.id)),
    [articles, bookmarks]
  );

  const handleGoHome = () => {
    setSelectedArticleId(null);
    setActiveCategory('all');
    setSearchQuery('');
    setCurrentPage(1);
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (cat: CategoryFilter) => {
    setSelectedArticleId(null);
    setActiveCategory(cat);
    setCurrentPage(1);
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenArticle = (article: Article) => {
    setSelectedArticleId(article.id);
    window.history.replaceState(null, '', `#${article.id}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    setCurrentPage(1);
    if (selectedArticleId) {
      setSelectedArticleId(null);
    }
  };

  const handleFocusSearch = () => {
    if (searchInputRef.current) {
      searchInputRef.current.focus();
      searchInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleToggleBookmark = (articleId: string) => {
    setBookmarks((prev) => {
      const exists = prev.includes(articleId);
      const next = exists
        ? prev.filter((id) => id !== articleId)
        : [articleId, ...prev];
      showToast(exists ? 'लेख जतन केलेल्या यादीतून काढला' : 'लेख वाचण्यासाठी जतन केला');
      return next;
    });
  };

  const handleSocialClick = (network: string, url?: string) => {
    if (url && url.trim()) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    showToast(`ThinkSanglikar ${network} पेजवर लवकरच भेट द्या`);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface-ground text-on-surface font-body">
      <IntroOverlay intro={introSettings} />

      <TopBar
        categories={categories}
        site={siteSettings}
        activeCategory={activeCategory}
        onSelectCategory={handleSelectCategory}
        onGoHome={handleGoHome}
        onFocusSearch={handleFocusSearch}
        onOpenModal={setActiveModal}
        onSocialClick={handleSocialClick}
        bookmarkCount={bookmarks.length}
      />

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-[1180px] mx-auto px-5 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Article Reader or Article Feed */}
          <section
            aria-label={selectedArticle ? 'Article Detail' : 'Latest Articles'}
            className="lg:col-span-8 flex flex-col gap-6"
          >
            {selectedArticle ? (
              <ArticleReader
                article={selectedArticle}
                relatedArticles={relatedArticles}
                isBookmarked={bookmarks.includes(selectedArticle.id)}
                onToggleBookmark={handleToggleBookmark}
                onBack={() => {
                  setSelectedArticleId(null);
                  if (window.location.hash) {
                    window.history.replaceState(null, '', window.location.pathname);
                  }
                }}
                onSelectCategory={(cat: Category) => handleSelectCategory(cat)}
                onOpenArticle={handleOpenArticle}
              />
            ) : (
              <>
                {/* Active Filter Banner */}
                {isFiltered && (
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-surface border border-outline rounded-sm px-4 py-2.5">
                    <span className="font-body text-[13px] text-on-surface-variant">
                      {activeCategory !== 'all' && (
                        <>
                          श्रेणी: <strong className="text-on-surface">{activeCategory}</strong>
                        </>
                      )}
                      {activeCategory !== 'all' && searchQuery.trim() && ' · '}
                      {searchQuery.trim() && (
                        <>
                          शोध: <strong className="text-on-surface">“{searchQuery.trim()}”</strong>
                        </>
                      )}{' '}
                      <span className="text-on-surface-muted tabular-nums">
                        ({displayedArticles.length} लेख)
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCategory('all');
                        setSearchQuery('');
                        setCurrentPage(1);
                      }}
                      className="font-label text-xs font-semibold text-primary hover:underline"
                    >
                      सर्व लेख पहा
                    </button>
                  </div>
                )}

                {/* Article Cards List */}
                {displayedArticles.length > 0 ? (
                  <div className="flex flex-col gap-6">
                    {displayedArticles.map((article) => (
                      <ArticleCard
                        key={`${article.id}-p${currentPage}`}
                        article={article}
                        onOpenArticle={handleOpenArticle}
                        onSelectCategory={(cat) => handleSelectCategory(cat)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="bg-surface border border-outline rounded-sm p-8 text-center">
                    <p className="font-title text-lg font-bold text-on-surface">
                      No results
                    </p>
                    <p className="font-body text-[13px] text-on-surface-muted mt-1">
                      दुसरा शब्द वापरून पुन्हा शोधा.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCategory('all');
                        setSearchQuery('');
                      }}
                      className="mt-4 px-4 py-2 bg-primary text-on-primary font-label text-xs font-semibold rounded-sm hover:bg-primary-hover transition-colors"
                    >
                      सर्व लेख पहा
                    </button>
                  </div>
                )}

                {/* Pagination */}
                {!isFiltered && totalPages > 1 && (
                  <nav
                    aria-label="Pagination"
                    className="pt-4 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      {Array.from({ length: totalPages }, (_, idx) => {
                        const page = idx + 1;
                        const isActive = currentPage === page;
                        return (
                          <button
                            key={page}
                            type="button"
                            onClick={() => handlePageChange(page)}
                            aria-current={isActive ? 'page' : undefined}
                            className={`inline-flex items-center justify-center w-9 h-9 rounded font-label text-xs font-semibold tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                              isActive
                                ? 'bg-primary text-on-primary'
                                : 'text-on-surface border border-transparent hover:bg-surface hover:border-outline'
                            }`}
                          >
                            {page}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handlePageChange(
                          currentPage < totalPages ? currentPage + 1 : 1
                        )
                      }
                      className="inline-flex items-center gap-1 px-4 py-2 border border-outline-strong bg-surface text-on-surface rounded font-label text-xs font-semibold hover:bg-surface-ground hover:border-primary hover:text-primary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <span>{currentPage < totalPages ? 'NEXT' : 'FIRST'}</span>
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </nav>
                )}
              </>
            )}
          </section>

          {/* Right Sidebar */}
          <Sidebar
            searchQuery={searchQuery}
            onSearchChange={handleSearchChange}
            searchInputRef={searchInputRef}
            popularPosts={popularPosts}
            onOpenArticle={handleOpenArticle}
          />
        </div>
      </main>

      {/* Trending Now Strip */}
      <TrendingStrip posts={trendingPosts} onOpenArticle={handleOpenArticle} />

      {/* Footer */}
      <Footer
        site={siteSettings}
        onGoHome={handleGoHome}
        onOpenModal={setActiveModal}
        onSocialClick={handleSocialClick}
      />

      {/* Utility Modal (Contact, Privacy Policy, Saved Articles) */}
      <UtilityModal
        modal={activeModal}
        site={siteSettings}
        onClose={() => setActiveModal(null)}
        bookmarkedArticles={bookmarkedArticles}
        onOpenArticle={handleOpenArticle}
        onRemoveBookmark={handleToggleBookmark}
      />

      {/* Subtle Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-on-surface text-surface text-xs font-semibold rounded-sm shadow-md border border-on-surface-variant"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
