import type { NextPage } from 'next';
import Head from 'next/head';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { validateUser } from '../lib/api';
import Header  from '../components/Header';
import { useRouter } from 'next/router';

interface UserInfo {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
}

const Login: NextPage = () => {
  const [isTelegramWebapp, setIsTelegramWebapp] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [validationResponse, setValidationResponse] = useState<any>(null);
  const router = useRouter()
  const [activePage, setActivePage] = useState<'main' | 'search' | 'profile'>()
  const [hasRedirected, setHasRedirected] = useState(false);


  useEffect(() => {
    const initializeApp = async () => {
      try {
        if (typeof window !== 'undefined') {
          const tg = window.Telegram?.WebApp;
          const isTgWebapp = Boolean(tg?.initData);
          setIsTelegramWebapp(isTgWebapp);

          if (isTgWebapp && tg.initDataUnsafe?.user) {
            const user = tg.initDataUnsafe.user;
            setUserInfo({
              id: user.id,
              first_name: user.first_name,
              last_name: user.last_name,
              username: user.username
            });

            try {
              console.log("trying")
              const response = await validateUser(user.id);
              setValidationResponse(response);
              localStorage.setItem('user_id', `${user.id}`);
              setIsLoading(false);
              if (!hasRedirected && router.pathname !== "/") {
                setHasRedirected(true)
                //router.replace("/");
              }
            } catch (error) {
              console.error('Error validating user:', error);
              setError('Ошибка при валидации пользователя');
              setIsLoading(false);
            }
          } else {
            setIsLoading(false);
          }
        }
      } catch (error) {
        console.error('Initialization error:', error);
        setError('Ошибка инициализации приложения');
        setIsLoading(false);
      }
    };

    initializeApp();
  }, [hasRedirected, router]);
  useEffect(() => {
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  const renderUserInfo = () => {
    if (!userInfo) return null;

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="bg-gray-800 rounded-lg p-6 max-w-md w-full shadow-xl"
      >
        <Header setActivePage={setActivePage} activePage={'main'}/>
        <h2 className="text-xl font-bold text-white mb-4">Информация о пользователе</h2>
        <div className="space-y-3">
          <div>
            <span className="text-gray-400">ID: </span>
            <span className="text-white">{userInfo.id}</span>
          </div>
          <div>
            <span className="text-gray-400">Имя: </span>
            <span className="text-white">{userInfo.first_name}</span>
          </div>
          {userInfo.last_name && (
            <div>
              <span className="text-gray-400">Фамилия: </span>
              <span className="text-white">{userInfo.last_name}</span>
            </div>
          )}
          {userInfo.username && (
            <div>
              <span className="text-gray-400">Username: </span>
              <span className="text-white">@{userInfo.username}</span>
            </div>
          )}
        </div>

        {validationResponse && (
          <div className="mt-6">
            <h3 className="text-lg font-semibold text-white mb-2">Ответ от сервера</h3>
            <pre className="bg-gray-900 p-3 rounded text-sm text-green-400 overflow-auto">
              {JSON.stringify(validationResponse, null, 2)}
            </pre>
          </div>
        )}
      </motion.div>
    );
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="text-white">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            Загрузка...
          </motion.div>
        </div>
      );
    }

    if (error) {
      return (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center p-8"
        >
          <h1 className="text-red-500 text-2xl font-bold mb-4">
            Ошибка
          </h1>
          <p className="text-red-400">
            {error}
          </p>
        </motion.div>
      );
    }

    if (!isTelegramWebapp) {
      return (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center p-8"
        >
          <h1 className="text-red-500 text-2xl font-bold mb-4">
            Доступ запрещен
          </h1>
          <p className="text-red-400">
            Пожалуйста, откройте приложение через Telegram Mini Apps
          </p>
        </motion.div>
      );
    }

    return renderUserInfo();
  };

  return (
    <>
      <Head>
        <title>User Info | Telegram Music Pro</title>
        <meta name="description" content="User information page for Telegram Music Pro" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-[#18191c] to-[#24292e] p-4"
      style={{ overscrollBehavior: 'contain' }}>
        {renderContent()}
      </div>
    </>
  );
};

export default Login;