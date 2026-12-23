import { useRef, useState } from 'react';
import { Bookmark, Menu, Search, X } from 'lucide-react';
import { ActiveModal, Category, CategoryFilter, CategoryItem, SiteSettings } from '../types';
import { FacebookIcon, InstagramIcon, YouTubeIcon } from './SocialIcons';

interface TopBarProps {
  categories: CategoryItem[];
  site: SiteSettings;
  activeCategory: CategoryFilter;
  onSelectCategory: (cat: CategoryFilter) => void;
  onGoHome: () => void;
  onFocusSearch: () => void;
  onOpenModal: (modal: ActiveModal) => void;
  onSocialClick: (network: string, url?: string) => void;
  bookmarkCount: number;
}

export function TopBar({
  categories,
  site,
  activeCategory,
  onSelectCategory,
  onGoHome,
  onFocusSearch,
  onOpenModal,
  onSocialClick,
  bookmarkCount,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const lastLogoTapRef = useRef<number>(0);

  const handleLogoClick = () => {
    const now = Date.now();
    if (now - lastLogoTapRef.current < 450) {
      lastLogoTapRef.current = 0;
      window.location.assign('/admin');
      return;
    }
    lastLogoTapRef.current = now;
    onGoHome();
  };

  const handleCategoryClick = (cat: Category) => {
    onSelectCategory(cat);
    setMobileMenuOpen(false);
  };

  const visibleMenu = site.menuItems.filter((m) => m.isVisible);
  const visibleSocials = site.socialLinks.filter((s) => s.isVisible);

  const renderSocialIcon = (network: string) => {
    const lower = network.toLowerCase();
    if (lower.includes('facebook')) return <FacebookIcon className="w-4 h-4 fill-current" />;
    if (lower.includes('instagram')) return <InstagramIcon className="w-4 h-4 fill-current" />;
    return <YouTubeIcon className="w-4 h-4 fill-current" />;
  };

  return (
    <>
      {/* Top Utility Bar */}
      <div className="w-full bg-amber text-amber-deep">
        <div className="max-w-[1180px] mx-auto px-5 py-2 flex flex-wrap items-center justify-between gap-4">
          <nav aria-label="Utility Navigation" className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={onGoHome}
              className="font-label text-xs font-semibold uppercase tracking-wide hover:underline whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-deep rounded-sm"
            >
              {site.topTagline}
            </button>
            {visibleMenu.map((item) => {
              if (item.action === 'url' && item.url) {
                return (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-label text-xs font-semibold uppercase tracking-wide hover:underline whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-deep rounded-sm"
                  >
                    {item.label}
                  </a>
                );
              }
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.action === 'contact') onOpenModal('contact');
                    else if (item.action === 'privacy') onOpenModal('privacy');
                    else onGoHome();
                  }}
                  className="font-label text-xs font-semibold uppercase tracking-wide hover:underline whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-deep rounded-sm"
                >
                  {item.label}
                </button>
              );
            })}
            {bookmarkCount > 0 && (
              <button
                type="button"
                onClick={() => onOpenModal('bookmarks')}
                className="inline-flex items-center gap-1 font-label text-xs font-semibold uppercase tracking-wide hover:underline whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-deep rounded-sm"
              >
                <Bookmark className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>SAVED ({bookmarkCount})</span>
              </button>
            )}
          </nav>

          <div className="flex items-center gap-4">
            {visibleSocials.map((soc) => (
              <button
                key={soc.id}
                type="button"
                onClick={() => onSocialClick(soc.network, soc.url)}
                aria-label={soc.network}
                className="inline-flex items-center justify-center w-6 h-6 rounded-full hover:opacity-75 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-deep"
              >
                {renderSocialIcon(soc.network)}
              </button>
            ))}
            <button
              type="button"
              onClick={onFocusSearch}
              aria-label="Focus search"
              className="inline-flex items-center justify-center w-6 h-6 rounded-full hover:opacity-75 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-deep"
            >
              <Search className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header id="top" className="w-full bg-surface border-b border-outline sticky top-0 z-30">
        <div className="max-w-[1180px] mx-auto px-5 py-4 flex items-center justify-between gap-6">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={handleLogoClick}
            aria-label="ThinkSanglikar Home"
            className="flex items-center gap-2 shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
          >
            {site.logoImageUrl ? (
              <img
                src={site.logoImageUrl}
                alt={site.siteTitle}
                className="h-11 w-auto object-contain"
              />
            ) : (
              <div className="relative flex flex-col items-start">
                <span className="inline-block px-2 py-0.5 bg-amber text-amber-deep font-label text-xs font-semibold rounded-full leading-none -mb-1 ml-12 z-10 transition-transform duration-150 group-hover:-translate-y-0.5">
                  {site.logoTextTop}
                </span>
                <div className="px-4 py-1 bg-primary text-on-primary rounded-full transition-colors duration-150 group-hover:bg-primary-hover">
                  <span className="font-headline text-lg font-bold tracking-tight whitespace-nowrap">
                    {site.logoTextBottom}
                  </span>
                </div>
              </div>
            )}
          </button>

          {/* Desktop Category Navigation */}
          <nav aria-label="Primary Categories" className="hidden md:flex items-center gap-7 lg:gap-8">
            {categories.map((category) => {
              const isActive = activeCategory === category.name;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => handleCategoryClick(category.name)}
                  className={`relative py-1 font-title text-[15px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm ${
                    isActive
                      ? 'text-primary'
                      : 'text-on-surface hover:text-primary'
                  }`}
                >
                  {category.name}
                  {isActive && (
                    <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-primary rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close Menu' : 'Open Menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-outline bg-surface text-on-surface hover:bg-surface-ground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Categories"
            className="md:hidden border-t border-outline bg-surface px-5 py-3 flex flex-col gap-1"
          >
            <button
              type="button"
              onClick={() => {
                onGoHome();
                setMobileMenuOpen(false);
              }}
              className={`text-left py-2.5 px-2 rounded-sm font-title text-[15px] font-semibold ${
                activeCategory === 'all'
                  ? 'text-primary bg-surface-ground'
                  : 'text-on-surface hover:text-primary'
              }`}
            >
              सर्व लेख (Home)
            </button>
            {categories.map((category) => {
              const isActive = activeCategory === category.name;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => handleCategoryClick(category.name)}
                  className={`text-left py-2.5 px-2 rounded-sm font-title text-[15px] font-semibold ${
                    isActive
                      ? 'text-primary bg-surface-ground'
                      : 'text-on-surface hover:text-primary'
                  }`}
                >
                  {category.name}
                </button>
              );
            })}
          </nav>
        )}
      </header>
    </>
  );
}
