import { useEffect } from 'react';
import { useRouter } from 'next/router';

export default function VkCallback() {
  const router = useRouter();

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const hash = window.location.hash.substring(1);
        const params = new URLSearchParams(hash);
        const token = params.get('access_token');
        const searchParams = new URLSearchParams(window.location.search);
        const state = searchParams.get('state');
        const userId = state ? parseInt(state.replace('user_', '')) : null;

        if (token && userId) {
          const response = await fetch('/api/handle-vk-token', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              token: token,
              user_id: userId
            }),
          });

          if (response.ok) {
            // Сохраняем токен в localStorage
            localStorage.setItem('vk_token', token);
            
            // Закрываем окно/вкладку
            if (window.opener) {
              window.opener.postMessage({ type: 'VK_AUTH_SUCCESS', token: token }, '*');
              window.close();
            } else {
              // Если открыто в отдельной вкладке, перенаправляем
              router.push('/profile');
            }
          } else {
            throw new Error('Failed to save token');
          }
        } else {
          throw new Error('Missing token or user_id');
        }
      } catch (error) {
        console.error('VK callback error:', error);
        // Можно показать сообщение об ошибке
      }
    };

    handleCallback();
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center">
      <div className="text-white text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
        <p>Processing VK authentication...</p>
      </div>
    </div>
  );
}
