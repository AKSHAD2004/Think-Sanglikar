import { useState } from 'react';
import { ChevronLeft, ChevronRight, TrendingUp } from 'lucide-react';
import { Article } from '../types';
import { ArticleImage } from './ArticleImage';

interface TrendingStripProps {
  posts: Article[];
  onOpenArticle: (article: Article) => void;
}

export function TrendingStrip({ posts, onOpenArticle }: TrendingStripProps) {
  const [startIndex, setStartIndex] = useState(0);
  const visibleCount = 4;
  const total = posts.length;

  const visiblePosts: Article[] = [];
  for (let i = 0; i < Math.min(visibleCount, total); i++) {
    visiblePosts.push(posts[(startIndex + i) % total]);
  }

  const handlePrev = () => {
    setStartIndex((prev) => (prev - 1 + total) % total);
  };

  const handleNext = () => {
    setStartIndex((prev) => (prev + 1) % total);
  };

  return (
    <section
      aria-label="Trending now"
      className="w-full bg-surface-trending py-8 border-t border-outline"
    >
      <div className="max-w-[1180px] mx-auto px-5 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-headline text-[15px] font-bold text-on-surface">
              Trending now
            </h2>
            <TrendingUp className="w-[18px] h-[18px] text-on-surface" aria-hidden="true" />
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous trending"
              className="inline-flex items-center justify-center w-7 h-7 rounded-sm border border-outline-strong bg-surface text-on-surface hover:bg-surface-ground hover:border-primary hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next trending"
              className="inline-flex items-center justify-center w-7 h-7 rounded-sm border border-outline-strong bg-surface text-on-surface hover:bg-surface-ground hover:border-primary hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {visiblePosts.map((post) => (
            <button
              key={`${post.id}-${startIndex}`}
              type="button"
              onClick={() => onOpenArticle(post)}
              className="flex items-start gap-4 text-left group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
            >
              <ArticleImage
                src={post.imageUrl}
                alt={post.imageAlt}
                compact
                className="w-16 h-16 shrink-0 rounded-sm object-cover bg-surface transition-transform duration-200 group-hover:scale-[1.04]"
              />
              <h3 className="font-title text-[15px] leading-[22px] font-semibold text-on-surface group-hover:text-primary transition-colors duration-150 line-clamp-3">
                {post.title}
              </h3>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
