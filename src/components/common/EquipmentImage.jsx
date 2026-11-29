import React, { useState, useEffect } from 'react';
import { getEquipmentImageUrl, getFallbackForError, CLEAN_EQUIPMENT_PLACEHOLDER_SVG } from '../../utils/imageFallbacks';
import { getSignedEquipmentImageUrl } from '../../lib/storageHelper';

function needsSignedUrl(value) {
  if (!value || typeof value !== 'string') return false;
  if (value.startsWith('data:') || value.startsWith('blob:') || value.startsWith('/')) return false;
  if (value.includes('/equipment-images/')) return true;
  return !value.startsWith('http://') && !value.startsWith('https://');
}

/**
 * Reusable EquipmentImage component with private signed-URL resolution & multi-stage fallback
 */
export default function EquipmentImage({
  item,
  src,
  alt = 'Equipment',
  category,
  title,
  style = {},
  className = '',
  loading = 'lazy',
  objectFit = 'cover'
}) {
  const effectiveCategory = category || item?.category || '';
  const effectiveTitle = title || item?.title || item?.name || '';
  const rawSrc = src || (item ? getEquipmentImageUrl(item) : CLEAN_EQUIPMENT_PLACEHOLDER_SVG);

  const [currentSrc, setCurrentSrc] = useState(() =>
    needsSignedUrl(rawSrc) ? CLEAN_EQUIPMENT_PLACEHOLDER_SVG : rawSrc
  );
  const [hasErrorOnce, setHasErrorOnce] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    setHasErrorOnce(false);
    setIsLoaded(false);

    if (needsSignedUrl(rawSrc)) {
      getSignedEquipmentImageUrl(rawSrc).then(signed => {
        if (!active) return;
        setCurrentSrc(signed || getFallbackForError(rawSrc, effectiveCategory, effectiveTitle));
      });
    } else {
      setCurrentSrc(rawSrc);
    }

    return () => {
      active = false;
    };
  }, [rawSrc, effectiveCategory, effectiveTitle]);

  const handleError = () => {
    if (!hasErrorOnce) {
      setHasErrorOnce(true);
      const fallback = getFallbackForError(currentSrc, effectiveCategory, effectiveTitle);
      setCurrentSrc(fallback);
    } else {
      setCurrentSrc(CLEAN_EQUIPMENT_PLACEHOLDER_SVG);
    }
  };

  return (
    <img
      src={currentSrc}
      alt={alt || effectiveTitle}
      onError={handleError}
      onLoad={() => setIsLoaded(true)}
      loading={loading}
      className={className}
      style={{
        width: '100%',
        height: '100%',
        objectFit: objectFit,
        display: 'block',
        transition: 'opacity 0.2s ease',
        opacity: isLoaded ? 1 : 0.85,
        ...style
      }}
    />
  );
}
