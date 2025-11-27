import { Search, User, Home } from 'lucide-react';
import React from 'react';

type HeaderProps = {
  activePage: 'main' | 'search' | 'profile';
  setActivePage: (page: 'main' | 'search' | 'profile') => void;
};

export default function Header({ activePage, setActivePage }: HeaderProps) {
  return (
    <header className="absolute w-full z-50 backdrop-blur-xl rounded-[2cqmax] bg-black/30 border-b border-white/10">
      <div className="max-w-md mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          <button
            className="text-white text-base font-semibold flex-shrink-0"
            onClick={() => setActivePage('main')}
          >
            TG Music
          </button>

          <nav className="flex items-center space-x-4">
            {[
              { id: 'main', icon: Home, label: 'Домой' },
              { id: 'search', icon: Search, label: 'Поиск' },
              { id: 'profile', icon: User, label: 'Профиль' },
            ].map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => setActivePage(id as 'main' | 'search' | 'profile')}
                className={`flex flex-col items-center justify-center px-2 py-1 rounded-lg transition-all duration-200 ${
                  activePage === id
                    ? 'text-white bg-white/10'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="text-xs hidden md:inline">{label}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>
    </header>
  );
}
