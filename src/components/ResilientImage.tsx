import { useState, type ImgHTMLAttributes } from 'react';
import { ImageOff } from 'lucide-react';

interface ResilientImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  fallbackLabel?: string;
}

export function ResilientImage({
  src,
  alt = '',
  className = '',
  style,
  fallbackLabel,
  ...rest
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackLabel || 'Visual preview unavailable'}
        className={`flex flex-col items-center justify-center gap-2 bg-[#141518] border border-white/10 text-[#646973] select-none ${className}`}
        style={style}
      >
        <ImageOff className="w-6 h-6 opacity-60" />
        {(fallbackLabel || alt) && (
          <span className="text-[11px] uppercase tracking-wider text-center px-3 opacity-70">
            {fallbackLabel || alt}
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
      onError={() => setFailed(true)}
      className={className}
      style={style}
      {...rest}
    />
  );
}
