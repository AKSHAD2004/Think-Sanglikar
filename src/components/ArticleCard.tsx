import { Article, Category } from '../types';
import { ArticleImage } from './ArticleImage';

interface ArticleCardProps {
  article: Article;
  onOpenArticle: (article: Article) => void;
  onSelectCategory: (category: Category) => void;
}

export function ArticleCard({
  article,
  onOpenArticle,
  onSelectCategory,
}: ArticleCardProps) {
  return (
    <article className="w-full bg-surface border border-outline rounded-sm p-4 grid grid-cols-1 sm:grid-cols-12 gap-6 items-start transition-colors duration-150 hover:border-outline-strong group">
      <button
        type="button"
        onClick={() => onOpenArticle(article)}
        className="sm:col-span-5 block w-full text-left overflow-hidden rounded-sm bg-surface-ground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <ArticleImage
          src={article.imageUrl}
          alt={article.imageAlt}
          fallbackLabel={article.category}
          className="w-full aspect-video object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </button>

      <div className="sm:col-span-7 flex flex-col gap-2">
        <header className="flex flex-col items-start gap-2">
          <button
            type="button"
            onClick={() => onSelectCategory(article.category)}
            className="inline-block px-2 py-1 bg-amber text-amber-deep font-label text-xs font-semibold leading-none rounded-sm hover:bg-amber-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {article.category}
          </button>
          <h2 className="font-headline text-[22px] leading-[30px] font-bold text-on-surface text-balance">
            <button
              type="button"
              onClick={() => onOpenArticle(article)}
              className="text-left hover:text-primary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
            >
              {article.title}
            </button>
          </h2>
        </header>

        <p className="font-body text-[15px] leading-6 text-on-surface-variant text-pretty">
          {article.excerpt}
        </p>

        <div className="pt-1 font-label text-xs font-semibold text-on-surface-muted uppercase tracking-wide tabular-nums">
          <span>
            {article.author} &nbsp;/&nbsp; {article.date}
          </span>
        </div>
      </div>
    </article>
  );
}
