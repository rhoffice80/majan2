import {UtensilsCrossed} from 'lucide-react';
import {useEffect, useState} from 'react';
import {isSafeDisplayUrl} from '../lib/format';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function SafeImage({src, alt, className = '', fallbackLabel}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const valid = isSafeDisplayUrl(src) && !failed;

  if (!valid) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-[color-mix(in_srgb,var(--theme-surface)_88%,var(--theme-primary)_12%)] text-[var(--theme-muted)] select-none ${className}`}
      >
        <UtensilsCrossed className="w-6 h-6 opacity-50" strokeWidth={1.5} />
        {fallbackLabel && (
          <span className="text-xs font-medium px-3 text-center line-clamp-1 opacity-75">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
