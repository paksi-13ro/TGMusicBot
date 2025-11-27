import { Provider } from 'react-redux';
import store from '../store/store';
import { useEffect, useState } from 'react';
import { restorePlayerState } from '@/store/playerSlice';
import '../styles/globals.css';
import Layout from '@/components/Layout';
import Home from '@/pages/index';
import Search from '@/pages/search';
import Profile from '@/pages/profile';

function MyApp() {
  const [activePage, setActivePage] = useState<'main' | 'search' | 'profile'>('main');
  const [activePlaylist, setActivePlaylist] = useState<{ id: number; ownerId: string; accessKey: string; title: string; description: string } | null>(null);


  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    const isTgWebapp = Boolean(tg?.initData);

    if (isTgWebapp) {
      try {
        tg.expand();
      } catch (error) {
        console.error("Ошибка при вызове tg.expand:", error);
      }

      try {
        if (typeof tg.requestFullscreen === 'function') {
          tg.requestFullscreen();
        } else {
          console.warn("Метод tg.requestFullscreen не поддерживается в этой версии.");
        }
      } catch (error) {
        console.error("Ошибка при вызове tg.requestFullscreen:", error);
      }

      try {
        tg.setBackgroundColor('#101010');
        tg.disableVerticalSwipes();
        tg.setHeaderColor("#101010");
      } catch (error) {
        console.error("Ошибка при вызове методов Telegram API:", error);
      }
    }

    // restorePlayerState();
  }, []);

  const [resetTrigger, setResetTrigger] = useState(false);

  return (
    <Provider store={store}>
      <Layout activePage={activePage} setActivePage={(page) => {
      setActivePage(page);
      if (page === 'main') setResetTrigger(prev => !prev);
    }}>
        {activePage === 'main' && <Home resetActiveTab={resetTrigger} />}
        {activePage === 'search' && <Search />}
        {activePage === 'profile' && <Profile />}
      </Layout>
    </Provider>
  );
}

export default MyApp;
