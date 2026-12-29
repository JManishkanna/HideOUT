import React, { useEffect, useState } from 'react';
import api from '../../services/api.js';
import { getInitials } from '../../utils/formatters.js';

export function Avatar({ name, url, size = 'md', online, accent = 'rose' }) {
  const [protectedImage, setProtectedImage] = useState('');
  const [imageFailed, setImageFailed] = useState(false);
  const sizes = {
    xs: 'w-7 h-7 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-16 h-16 text-lg',
  };
  const accentRing = accent === 'sage' ? 'border-sage/50 text-sage' : 'border-rose-dusty/50 text-rose-dusty';
  const isProtectedImage = url?.startsWith('/api/v1/users/') && url.includes('/avatar/');

  useEffect(() => {
    setProtectedImage('');
    setImageFailed(false);
    if (!isProtectedImage) return undefined;

    let active = true;
    let objectUrl;
    const apiPath = url.replace(/^\/api\/v1/, '');
    api.get(apiPath, { responseType: 'blob' })
      .then((response) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(response.data);
        setProtectedImage(objectUrl);
      })
      .catch(() => {
        if (active) setImageFailed(true);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [isProtectedImage, url]);

  const imageSrc = isProtectedImage ? protectedImage : url;

  return (
    <div className={`relative shrink-0 ${sizes[size]}`}>
      {imageSrc && !imageFailed ? (
        <img
          src={imageSrc}
          alt={name || 'Member avatar'}
          onError={() => setImageFailed(true)}
          className="w-full h-full rounded-full object-cover border border-hairline"
        />
      ) : (
        <div
          className={`w-full h-full rounded-full bg-obsidian border ${accentRing} flex items-center justify-center font-serif font-semibold`}
        >
          {getInitials(name)}
        </div>
      )}
      {typeof online === 'boolean' && (
        <span
          title={online ? 'Online' : 'Offline'}
          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-charcoal ${
            online ? 'bg-sage' : 'bg-hairline'
          }`}
        />
      )}
    </div>
  );
}
