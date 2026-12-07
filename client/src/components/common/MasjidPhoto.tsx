import React, { useState } from 'react';

interface MasjidPhotoProps {
  src: string;
  alt: string;
  slotName: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export const MasjidPhoto: React.FC<MasjidPhotoProps> = ({
  src,
  alt,
  slotName,
  className,
  loading = 'lazy'
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="photo-fallback">
        <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
          <path d="M20 82V48C20 26 50 14 50 14C50 14 80 26 80 48V82H20Z" />
          <line x1="50" y1="14" x2="50" y2="82" />
        </svg>
        <span>ADD PHOTO: {slotName}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading={loading}
      onError={() => setFailed(true)}
    />
  );
};
