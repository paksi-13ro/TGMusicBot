import React from 'react';
import Header from './Header';
import Player from './Player';
import { useRouter } from 'next/router';

interface LayoutProps {
  children: React.ReactNode;
  activePage: 'main' | 'search' | 'profile';
  setActivePage: (page: 'main' | 'search' | 'profile') => void;
}
export default function Layout({ children, activePage, setActivePage }: LayoutProps) {
  const router = useRouter();
  const currentPath = router.pathname;

  return (
    <div className="flex flex-col bg-[#101010] text-white">
      <Header setActivePage={setActivePage} activePage={activePage} />
      <main className={`flex-grow pt-14`}>
        {children}
      </main>
      <Player />
    </div>
  );
}

