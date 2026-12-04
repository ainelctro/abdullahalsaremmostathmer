import React from 'react';
import {
  LayoutDashboard,
  Users,
  ArrowDownCircle,
  Coins,
  MoreHorizontal,
} from 'lucide-react';
import { Language } from '../types';
import { DICTIONARY } from '../lib/i18n';

interface BottomNavProps {
  lang: Language;
  activeView: string;
  onNavigate: (view: string) => void;
  investorCount: number;
  unreadCount: number;
  onOpenMoreMenu: () => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  lang,
  activeView,
  onNavigate,
  investorCount,
  unreadCount,
  onOpenMoreMenu,
}) => {
  const t = (k: string) => DICTIONARY[lang][k] || k;

  const items = [
    { id: 'dashboard', label: t('nav.dashboard'), icon: LayoutDashboard },
    { id: 'investors', label: t('nav.investors'), icon: Users, badge: investorCount },
    { id: 'deposits', label: t('nav.deposits'), icon: ArrowDownCircle },
    { id: 'payouts', label: t('nav.payouts'), icon: Coins },
  ];

  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-gray-200 shadow-lg pb-safe">
      <div className="grid grid-cols-5 h-14 max-w-screen-md mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center relative transition-colors px-1 min-w-0 ${
                isActive ? 'text-[#0d3b2e]' : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5px]' : 'stroke-2'}`} />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1 -right-2 bg-[#0d3b2e] text-[#c9a227] text-[10px] font-black rounded-full h-4 min-w-4 px-1 flex items-center justify-center">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className={`text-[10px] mt-0.5 truncate max-w-full ${isActive ? 'font-black text-[#0d3b2e]' : 'font-medium'}`}>
                {item.label}
              </span>
              {isActive && (
                <span className="absolute top-0 inset-x-3 h-0.5 bg-[#c9a227] rounded-full" />
              )}
            </button>
          );
        })}

        {/* More / Menu */}
        <button
          onClick={onOpenMoreMenu}
          className="flex flex-col items-center justify-center relative text-gray-500 hover:text-gray-800 px-1 min-w-0"
        >
          <div className="relative">
            <MoreHorizontal className="w-5 h-5 stroke-2" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-600 rounded-full w-2 h-2 animate-pulse" />
            )}
          </div>
          <span className="text-[10px] mt-0.5 font-medium truncate max-w-full">
            {lang === 'ar' ? 'المزيد' : 'More'}
          </span>
        </button>
      </div>
    </div>
  );
};
