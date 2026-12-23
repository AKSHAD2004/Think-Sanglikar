import { RefObject } from 'react';
import { Search, X } from 'lucide-react';
import { Article } from '../types';
import { ArticleImage } from './ArticleImage';

interface SidebarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
  popularPosts: Article[];
  onOpenArticle: (article: Article) => void;
}

export function Sidebar({
  searchQuery,
  onSearchChange,
  searchInputRef,
  popularPosts,
  onOpenArticle,
}: SidebarProps) {
  return (
    <aside className="lg:col-span-4 flex flex-col gap-8">
      {/* Live Search Widget */}
      <section aria-label="Live Search" className="flex flex-col gap-4">
        <h2 className="font-headline text-lg font-bold text-on-surface">
          Live Search
        </h2>
        <div className="relative flex items-center">
          <label htmlFor="live-search-input" className="sr-only">
            Live Search
          </label>
          <input
            ref={searchInputRef}
            id="live-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search"
            className="w-full pl-4 pr-10 py-2.5 bg-surface border border-outline-strong rounded-sm font-body text-[15px] text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                searchInputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute right-2.5 p-1 text-on-surface-muted hover:text-primary transition-colors rounded-sm"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute right-3 text-on-surface-muted w-5 h-5"
            />
          )}
        </div>
      </section>

      {/* Most Popular Post Widget */}
      <section aria-label="Most Popular Post" className="flex flex-col gap-4">
        <h2 className="font-headline text-lg font-bold text-on-surface">
          Most Popular Post
        </h2>
        <div className="flex flex-col gap-4">
          {popularPosts.map((post) => (
            <button
              key={post.id}
              type="button"
              onClick={() => onOpenArticle(post)}
              className="flex items-start gap-4 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
            >
              <ArticleImage
                src={post.imageUrl}
                alt={post.imageAlt}
                compact
                className="w-16 h-16 shrink-0 rounded-sm object-cover bg-surface-trending transition-transform duration-200 group-hover:scale-[1.04]"
              />
              <div className="flex flex-col gap-1 min-w-0">
                <h3 className="font-title text-[15px] leading-[22px] font-semibold text-on-surface group-hover:text-primary transition-colors duration-150">
                  {post.title}
                </h3>
                <p className="font-body text-[13px] leading-5 text-on-surface-muted">
                  {post.date
                    .toLowerCase()
                    .replace(/\b\w/g, (char) => char.toUpperCase())}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </aside>
  );
}
