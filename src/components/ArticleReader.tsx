import { ArrowLeft, Bookmark, Check, Clock, ExternalLink, MapPin, Share2 } from 'lucide-react';
import { useState } from 'react';
import { Article, Category } from '../types';
import { sanitizeHtml } from '../lib/sanitize';
import { ArticleImage } from './ArticleImage';

interface ArticleReaderProps {
  article: Article;
  relatedArticles: Article[];
  isBookmarked: boolean;
  onToggleBookmark: (articleId: string) => void;
  onBack: () => void;
  onSelectCategory: (category: Category) => void;
  onOpenArticle: (article: Article) => void;
}

export function ArticleReader({
  article,
  relatedArticles,
  isBookmarked,
  onToggleBookmark,
  onBack,
  onSelectCategory,
  onOpenArticle,
}: ArticleReaderProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#${article.id}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <article className="bg-surface border border-outline rounded-sm overflow-hidden">
      {/* Top Breadcrumb Bar */}
      <div className="px-6 py-3.5 border-b border-outline flex flex-wrap items-center justify-between gap-3 bg-surface-ground">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 font-label text-xs font-semibold text-on-surface hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>सर्व लेखांकडे परत जा</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleBookmark(article.id)}
            aria-pressed={isBookmarked}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              isBookmarked
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface text-on-surface border-outline-strong hover:border-primary hover:text-primary'
            }`}
          >
            <Bookmark
              className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            <span>{isBookmarked ? 'जतन केले' : 'जतन करा'}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-outline-strong bg-surface text-on-surface hover:border-primary hover:text-primary text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                <span>लिंक कॉपी झाली</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>शेअर करा</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Article Header */}
      <div className="px-6 sm:px-8 pt-6 pb-5 flex flex-col gap-3">
        <div>
          <button
            type="button"
            onClick={() => onSelectCategory(article.category)}
            className="inline-block px-2.5 py-1 bg-amber text-amber-deep font-label text-xs font-semibold leading-none rounded-sm hover:bg-amber-hover transition-colors"
          >
            {article.category}
          </button>
        </div>

        <h1 className="font-headline text-2xl sm:text-[28px] sm:leading-[38px] font-bold text-on-surface text-balance">
          {article.title}
        </h1>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-on-surface-muted uppercase tracking-wide pt-1">
          <span>
            {article.author} &nbsp;/&nbsp; {article.date}
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 normal-case tracking-normal text-[13px] font-medium">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            {article.readTimeMinutes} मिनिटांचे वाचन
          </span>
          {article.location && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 normal-case tracking-normal text-[13px] font-medium">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                {article.location}
              </span>
            </>
          )}
          {article.mapLink && (
            <>
              <span aria-hidden="true">·</span>
              <a
                href={article.mapLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 normal-case tracking-normal text-[13px] font-semibold text-primary hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span>नकाशा पहा</span>
              </a>
            </>
          )}
        </div>
      </div>

      {/* Hero Image */}
      <div className="px-6 sm:px-8">
        <div className="overflow-hidden rounded-sm bg-surface-ground border border-outline">
          <ArticleImage
            src={article.imageUrl}
            alt={article.imageAlt}
            fallbackLabel={article.category}
            className="w-full aspect-video object-cover"
          />
        </div>
        <p className="mt-2 font-body text-xs text-on-surface-muted">
          छायाचित्र: {article.imageAlt}
        </p>
      </div>

      {/* Body Prose */}
      {article.bodyHtml ? (
        <div
          className="px-6 sm:px-8 py-6 max-w-prose article-prose font-body text-[16px] leading-[1.85] text-on-surface [&_h2]:font-headline [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:font-headline [&_h3]:text-lg [&_h3]:font-bold [&_h3]:mt-4 [&_h3]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-3 [&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-primary [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:my-4"
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(article.bodyHtml) }}
        />
      ) : (
        <div className="px-6 sm:px-8 py-6 max-w-prose article-prose font-body text-[16px] leading-[1.85] text-on-surface">
          {article.body.map((paragraph, idx) => (
            <p key={idx} className="text-pretty">
              {paragraph}
            </p>
          ))}
        </div>
      )}

      {/* Key Highlights */}
      {article.highlights && article.highlights.length > 0 && (
        <div className="mx-6 sm:mx-8 mb-8 p-5 rounded-sm bg-surface-ground border border-outline">
          <h2 className="font-headline text-base font-bold text-on-surface mb-3">
            ठळक वैशिष्ट्ये
          </h2>
          <ul className="space-y-2 text-[15px] text-on-surface-variant">
            {article.highlights.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-2 w-1.5 h-1.5 rounded-full bg-primary shrink-0"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Related Articles */}
      {relatedArticles.length > 0 && (
        <div className="px-6 sm:px-8 py-6 border-t border-outline bg-surface-ground">
          <h2 className="font-headline text-lg font-bold text-on-surface mb-4">
            संबंधित लेख
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {relatedArticles.map((related) => (
              <button
                key={related.id}
                type="button"
                onClick={() => onOpenArticle(related)}
                className="flex items-start gap-3.5 text-left group bg-surface p-3 rounded-sm border border-outline hover:border-outline-strong transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <ArticleImage
                  src={related.imageUrl}
                  alt={related.imageAlt}
                  compact
                  className="w-20 h-16 shrink-0 rounded-sm object-cover bg-surface-trending"
                />
                <div className="min-w-0 flex flex-col gap-1">
                  <span className="font-label text-[11px] font-semibold text-primary">
                    {related.category}
                  </span>
                  <h3 className="font-title text-[14px] leading-5 font-semibold text-on-surface group-hover:text-primary transition-colors line-clamp-2">
                    {related.title}
                  </h3>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
