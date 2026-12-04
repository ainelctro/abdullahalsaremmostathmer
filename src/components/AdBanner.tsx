import React, { useEffect, useRef } from 'react';

declare global {
  interface Window {
    adsbygoogle?: any[];
  }
}

interface AdBannerProps {
  slot?: string;
  format?: 'auto' | 'fluid' | 'rectangle' | 'horizontal';
  responsive?: boolean;
  className?: string;
  label?: string;
}

export const AdBanner: React.FC<AdBannerProps> = ({
  slot,
  format = 'auto',
  responsive = true,
  className = '',
  label = 'إعلان ممول / Sponsored',
}) => {
  const adRef = useRef<HTMLModElement | null>(null);
  const pushedRef = useRef(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && !pushedRef.current) {
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
        pushedRef.current = true;
      } catch (err) {
        // Adsbygoogle push error suppressed gracefully
      }
    }
  }, []);

  return (
    <div className={`my-4 w-full flex flex-col items-center justify-center overflow-hidden ${className}`}>
      <div className="w-full max-w-4xl bg-white/70 dark:bg-black/20 rounded-xl border border-gray-200/80 dark:border-white/10 p-2 shadow-xs transition-all">
        <div className="text-[10px] font-bold text-gray-400 dark:text-gray-500 mb-1 px-1 flex items-center justify-between">
          <span>{label}</span>
          <span className="text-[9px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-500">AdSense</span>
        </div>
        <div className="min-h-[90px] flex items-center justify-center bg-gray-50/50 dark:bg-white/5 rounded-lg overflow-hidden">
          <ins
            ref={adRef}
            className="adsbygoogle"
            style={{ display: 'block', width: '100%' }}
            data-ad-client="ca-pub-8195195210841378"
            data-ad-slot={slot || ''}
            data-ad-format={format}
            data-full-width-responsive={responsive ? 'true' : 'false'}
          />
        </div>
      </div>
    </div>
  );
};
