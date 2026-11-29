import { useState } from "react";

interface CoverImageProps {
  src: string | null | undefined;
  alt: string;
  "data-testid": string;
  children?: React.ReactNode;
  className?: string;
}

export function CoverImage({ src, alt, "data-testid": testId, children, className = "" }: CoverImageProps) {
  const [imgError, setImgError] = useState(false);
  const initials = alt
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  const hasImage = !!src && !imgError;

  return (
    <div
      className={`relative h-40 overflow-hidden ${hasImage ? "" : "flex items-center justify-center bg-gradient-to-br from-primary/15 to-accent/15"} ${className}`}
    >
      {hasImage ? (
        <>
          <img
            src={src}
            alt={alt}
            className="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
            onError={() => setImgError(true)}
            data-testid={testId}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        </>
      ) : (
        <span className="text-4xl font-bold text-primary/30 select-none" data-testid={testId}>{initials}</span>
      )}
      {children}
    </div>
  );
}
