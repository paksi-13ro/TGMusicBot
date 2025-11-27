import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FaVk, FaSignOutAlt, FaSpinner } from 'react-icons/fa';
import { FiLoader } from 'react-icons/fi';
import { sendVkAuthLink, checkVkAuth } from '@/lib/api';

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return 'Unknown error';
}

type TelegramUser = {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
};

export default function Profile() {
  const [user, setUser] = useState<TelegramUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState('');
  const [authInProgress, setAuthInProgress] = useState(false);

  useEffect(() => {
    const initUser = () => {
      try {
        if (typeof window !== 'undefined' && window.Telegram?.WebApp) {
          const tgUser = window.Telegram.WebApp.initDataUnsafe?.user;
          if (tgUser) {
            setUser(tgUser);
            checkAuthStatus(tgUser.id);
            return;
          }
        }
        throw new Error('Пользователь Telegram не найден');
      } catch (err) {
        setError(getErrorMessage(err));
        setIsLoading(false);
      }
    };

    initUser();
  }, []);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'VK_AUTH_SUCCESS') {
        setIsAuthenticated(true);
        setAuthInProgress(false);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);
  
  // Проверка статуса авторизации
  const checkAuthStatus = async (userId: number) => {
    try {
      const res = await checkVkAuth(userId);
      setIsAuthenticated(res.authenticated);
      setError(res.authenticated ? '' : 'Требуется авторизация');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  // Обработчик авторизации
  const handleVkAuth = async () => {
    if (!user) return;

    setAuthInProgress(true);
    setError('');

    try {
      // 1. Отправляем ссылку для авторизации
      const sendLinkResponse = await sendVkAuthLink(user.id);
      console.log('Auth link sent:', sendLinkResponse);

      // 2. Открываем WebView для авторизации
      if (window.Telegram?.WebApp) {
        const authUrl = `https://oauth.vk.com/authorize?client_id=2685278&display=page&redirect_uri=https://oauth.vk.com/blank.html&scope=audio&response_type=token&v=5.131&state=user_${user.id}`;
      
        (window.Telegram.WebApp as any).openLink(authUrl, {
          try_instant_view: false
        });
      }

      // 3. Проверяем статус авторизации
      let attempts = 0;
      const maxAttempts = 30;
      const checkInterval = setInterval(async () => {
        attempts++;
        try {
          const res = await checkVkAuth(user.id);
          console.log(`Attempt ${attempts}:`, res);

          if (res.authenticated) {
            clearInterval(checkInterval);
            setIsAuthenticated(true);
            setAuthInProgress(false);
            setError('');
          } else if (attempts >= maxAttempts) {
            clearInterval(checkInterval);
            setError('Authorization timed out. Please try again.');
            setAuthInProgress(false);
          }
        } catch (err) {
          clearInterval(checkInterval);
          setError(getErrorMessage(err));
          setAuthInProgress(false);
        }
      }, 3000);

      setTimeout(() => {
        clearInterval(checkInterval);
      }, 300000);

    } catch (err) {
      setError(getErrorMessage(err));
      setAuthInProgress(false);
    }
  };

  // Выход из аккаунта
  const handleLogout = async () => {
    if (!user) return;
    try {
      setIsLoading(true);
      const response = await fetch('/api/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id }),
      });

      if (response.ok) {
        setIsAuthenticated(false);
        setError('');
      } else {
        throw new Error('Ошибка при выходе');
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-[#1e1e1e] to-[#121212] flex items-center justify-center text-white">
        <div className="text-center p-6 max-w-md">
          <h1 className="text-2xl font-bold mb-4">Ошибка</h1>
          <p className="mb-4">Не удалось загрузить данные пользователя. Пожалуйста, откройте это приложение через Telegram.</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-700 transition"
          >
            Обновить страницу
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1e1e1e] to-[#121212] p-6 flex flex-col items-center text-white">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <h1 className="text-3xl font-bold mb-8 text-center bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-blue-600">
          Профиль
        </h1>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-[#2c2f33] p-8 rounded-2xl shadow-xl backdrop-blur-sm bg-opacity-80 border border-gray-700"
        >
          <div className="flex items-center mb-6">
            <div className="w-16 h-16 rounded-full bg-gradient-to-r from-blue-500 to-blue-600 flex items-center justify-center text-2xl font-bold shadow-lg">
              {user.first_name[0]}
            </div>
            <div className="ml-4">
              <h2 className="text-xl font-semibold">
                {user.first_name} {user.last_name || ''}
              </h2>
              {user.username && <p className="text-gray-400">@{user.username}</p>}
            </div>
          </div>

          <div className="space-y-3 mb-6 text-gray-300">
            <p className="flex items-center">
              <span className="text-gray-500 w-24">ID:</span>
              <span className="font-mono bg-[#1e1e1e] px-3 py-1 rounded-md">
                {user.id}
              </span>
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-900/50 rounded-lg text-red-300">
              {error}
            </div>
          )}

          {isAuthenticated ? (
            <>
              <div className="mt-4 p-4 bg-green-900/50 rounded-lg text-green-300">
                VK успешно соединен!
              </div>
              <button
                onClick={handleLogout}
                disabled={isLoading}
                className="w-full mt-4 px-6 py-3 bg-gradient-to-r from-red-600 to-red-700 rounded-xl flex items-center justify-center font-medium transition-all disabled:opacity-50"
              >
                {isLoading ? (
                  <FaSpinner className="animate-spin mr-2" />
                ) : (
                  <FaSignOutAlt className="mr-2" />
                )}
                Выйти из ВКонтакте
              </button>
            </>
          ) : (
            <button
              onClick={handleVkAuth}
              disabled={authInProgress}
              className="w-full mt-4 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl flex items-center justify-center font-medium transition-all disabled:opacity-50"
            >
              {authInProgress ? (
                <FiLoader className="animate-spin mr-2" />
              ) : (
                <FaVk className="mr-2" />
              )}
              {authInProgress ? 'Авторизация...' : 'Войти через ВКонтакте'}
            </button>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}
