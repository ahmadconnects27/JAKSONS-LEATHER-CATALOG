import { useState } from 'react';

interface BagImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
}

export function BagImage({ src, alt, title, className = '' }: BagImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`w-full h-full bg-[#EFECE5] flex flex-col items-center justify-center p-6 text-center select-none ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          width="52"
          height="52"
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
          className="text-[#8B7E6F] mb-3"
        >
          <path
            d="M16 18V14C16 9.58172 19.5817 6 24 6C28.4183 6 32 9.58172 32 14V18"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M9 18H39L41.5 40H6.5L9 18Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M16 24H32"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
        {title && (
          <span className="font-serif text-base font-medium text-[#5A5248] line-clamp-1">
            {title}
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
    />
  );
}
