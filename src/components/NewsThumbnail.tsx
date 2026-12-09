import React, { useState, useEffect, useRef } from 'react';

interface NewsThumbnailProps {
  src: string;
  alt: string;
  containerClassName?: string;
  portraitContainerClassName?: string;
  landscapeImgClassName?: string;
  portraitImgClassName?: string;
  fallbackSrc?: string;
  loading?: 'lazy' | 'eager';
  priority?: boolean;
  thumbWidth?: number;
  width?: number;
  height?: number;
  onClick?: () => void;
  children?: React.ReactNode;
}

const DEFAULT_FALLBACK =
  'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=640&q=75&fm=webp';

function optimizeThumbUrl(rawSrc: string, thumbWidth: number): string {
  if (!rawSrc) return DEFAULT_FALLBACK;

  // Optimize Unsplash dynamic image sizing & WebP format
  if (rawSrc.includes('images.unsplash.com/')) {
    try {
      const u = new URL(rawSrc);
      u.searchParams.set('w', String(thumbWidth));
      u.searchParams.set('q', '75');
      u.searchParams.set('fm', 'webp');
      u.searchParams.set('auto', 'format');
      u.searchParams.set('fit', 'crop');
      return u.toString();
    } catch {
      return rawSrc;
    }
  }

  // Serve pre-generated WebP thumbnails for local /assets/*.jpg cards
  if (
    thumbWidth <= 760 &&
    rawSrc.startsWith('/assets/') &&
    !rawSrc.startsWith('/assets/aistudio/') &&
    rawSrc.endsWith('.jpg')
  ) {
    return rawSrc.replace(/\.jpg$/, '-sm.webp');
  }

  return rawSrc;
}

export const NewsThumbnail: React.FC<NewsThumbnailProps> = ({
  src,
  alt,
  containerClassName = 'relative overflow-hidden aspect-16/10 bg-slate-100',
  portraitContainerClassName = 'relative overflow-hidden aspect-16/10 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-1.5',
  landscapeImgClassName = 'w-full h-full object-cover group-hover:scale-104 transition-transform duration-500',
  portraitImgClassName = 'w-full h-full object-contain rounded-md group-hover:scale-103 transition-transform duration-500',
  fallbackSrc = DEFAULT_FALLBACK,
  loading = 'lazy',
  priority = false,
  thumbWidth = 680,
  width,
  height,
  onClick,
  children,
}) => {
  const [isPortrait, setIsPortrait] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const optimizedSrc = optimizeThumbUrl(src, thumbWidth);
  const imgWidth = width || thumbWidth;
  const imgHeight = height || Math.round(imgWidth * 0.5625);

  useEffect(() => {
    setIsPortrait(false);
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setIsPortrait(img.naturalHeight > img.naturalWidth);
    }
  }, [optimizedSrc]);

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth > 0) {
      setIsPortrait(img.naturalHeight > img.naturalWidth);
    }
  };

  return (
    <div
      className={isPortrait ? portraitContainerClassName : containerClassName}
      onClick={onClick}
    >
      <img
        ref={imgRef}
        src={optimizedSrc}
        alt={alt}
        width={imgWidth}
        height={imgHeight}
        loading={priority ? 'eager' : loading}
        decoding={priority ? 'sync' : 'async'}
        fetchPriority={priority ? 'high' : undefined}
        referrerPolicy="no-referrer"
        onLoad={handleLoad}
        onError={(e) => {
          const target = e.currentTarget;
          if (!target.dataset.origTried && optimizedSrc !== src) {
            target.dataset.origTried = 'true';
            target.src = src;
            return;
          }
          if (target.dataset.fallbackApplied) return;
          target.dataset.fallbackApplied = 'true';
          target.src = fallbackSrc;
          setIsPortrait(false);
        }}
        className={isPortrait ? portraitImgClassName : landscapeImgClassName}
      />
      {children}
    </div>
  );
};
