import React, { useState, useEffect } from 'react';

interface SplashScreenProps {
  companyAr?: string;
  companyEn?: string;
  taglineAr?: string;
  logoSrc?: string;
  onFinish?: () => void;
  minDuration?: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  companyAr = 'عبدالله الصارم الاستثمارية',
  companyEn = 'Abdullah Alsarem Investment',
  taglineAr = 'نظام حسابات المستثمرين وإدارة العوائد',
  logoSrc,
  onFinish,
  minDuration = 1800,
}) => {
  const [isVisible, setIsVisible] = useState(true);
  const [isFading, setIsFading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('جاري تهيئة النظام المالي...');

  useEffect(() => {
    // Progress bar animation
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          return 100;
        }
        const increment = Math.floor(Math.random() * 18) + 12;
        return Math.min(100, prev + increment);
      });
    }, 120);

    const status1 = setTimeout(() => {
      setStatusText('تحميل بيانات المستثمرين والعوائد...');
    }, 600);

    const status2 = setTimeout(() => {
      setStatusText('التحقق من الأمان والتشفير...');
    }, 1200);

    const status3 = setTimeout(() => {
      setStatusText('مرحباً بك في المنظومة الاستثمارية');
    }, 1600);

    // Fade out and close
    const fadeTimer = setTimeout(() => {
      setIsFading(true);
    }, minDuration);

    const closeTimer = setTimeout(() => {
      setIsVisible(false);
      if (onFinish) onFinish();
    }, minDuration + 500);

    return () => {
      clearInterval(progressInterval);
      clearTimeout(status1);
      clearTimeout(status2);
      clearTimeout(status3);
      clearTimeout(fadeTimer);
      clearTimeout(closeTimer);
    };
  }, [minDuration, onFinish]);

  const handleSkip = () => {
    setIsFading(true);
    setTimeout(() => {
      setIsVisible(false);
      if (onFinish) onFinish();
    }, 250);
  };

  if (!isVisible) return null;

  return (
    <div
      onClick={handleSkip}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center select-none cursor-pointer transition-all duration-500 ease-out ${
        isFading
          ? 'opacity-0 scale-105 pointer-events-none blur-xs'
          : 'opacity-100 scale-100'
      }`}
      style={{
        background: 'radial-gradient(ellipse at center, #12503d 0%, #0d3b2e 45%, #0b1422 100%)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="شاشة الافتتاحية"
    >
      {/* Background ambient gold aura */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(201,162,39,0.18),transparent_60%)] pointer-events-none" />

      {/* Skip button in corner */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          handleSkip();
        }}
        className="absolute top-6 left-6 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-white/80 hover:text-white text-xs font-bold backdrop-blur-md border border-white/15 transition-all z-10"
      >
        تخطي &larr;
      </button>

      {/* Main Center Content */}
      <div className="relative z-10 flex flex-col items-center max-w-sm px-6 text-center">
        {/* Animated Glowing Logo Frame */}
        <div className="relative mb-6">
          {/* Pulsing Outer Ring */}
          <div className="absolute -inset-2.5 rounded-3xl bg-gradient-to-tr from-[#c9a227] via-[#dcb84a] to-[#c9a227] opacity-60 blur-md animate-pulse" />
          
          {/* Logo container */}
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-gradient-to-b from-[#0b1422] to-[#07261d] p-1.5 border-2 border-[#c9a227] shadow-[0_15px_35px_rgba(0,0,0,0.6)] flex items-center justify-center overflow-hidden">
            {logoSrc ? (
              <img
                src={logoSrc}
                alt="شعار عبدالله الصارم"
                className="w-full h-full object-contain rounded-xl"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-tr from-[#0d3b2e] to-[#12503d] rounded-xl text-[#c9a227]">
                <span className="text-3xl font-black">ص</span>
                <span className="text-[10px] tracking-wider text-[#dcb84a] font-bold">ALSAREM</span>
              </div>
            )}
          </div>
        </div>

        {/* Company Title */}
        <h1 className="text-2xl sm:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-[#fbf7ee] via-[#dcb84a] to-[#c9a227] mb-1.5 tracking-tight drop-shadow-md">
          {companyAr}
        </h1>

        {/* Subtitle & Tagline */}
        <p className="text-xs sm:text-sm font-semibold text-[#c9a227] mb-2 tracking-wide">
          {companyEn}
        </p>

        <p className="text-xs text-emerald-100/75 mb-6 max-w-xs leading-relaxed">
          {taglineAr}
        </p>

        {/* Loading Progress Bar */}
        <div className="w-56 sm:w-64 h-1.5 bg-black/40 rounded-full overflow-hidden border border-[#c9a227]/30 shadow-inner mb-3">
          <div
            className="h-full bg-gradient-to-r from-[#9e7a17] via-[#dcb84a] to-[#fbf7ee] transition-all duration-150 ease-out rounded-full shadow-[0_0_10px_#dcb84a]"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Dynamic Status Text */}
        <p className="text-[11px] text-amber-200/90 font-medium tracking-wide animate-pulse">
          {statusText}
        </p>
      </div>

      {/* Bottom Footer Note */}
      <div className="absolute bottom-6 text-center text-[11px] text-white/40 font-medium">
        عبدالله الصارم الاستثمارية &copy; {new Date().getFullYear()}
      </div>
    </div>
  );
};
