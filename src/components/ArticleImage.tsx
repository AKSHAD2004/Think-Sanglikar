import { useState } from 'react';
import { Landmark } from 'lucide-react';

interface ArticleImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  compact?: boolean;
}

export function ArticleImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  compact = false,
}: ArticleImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-surface-footer via-surface-trending to-outline text-on-surface-variant select-none ${className}`}
      >
        <Landmark
          className={compact ? 'w-5 h-5 text-primary/70' : 'w-8 h-8 text-primary/70 mb-2'}
          aria-hidden="true"
        />
        {!compact && (
          <span className="text-xs font-semibold tracking-wide text-on-surface-muted px-3 text-center line-clamp-1">
            {fallbackLabel || 'ThinkSanglikar'}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
