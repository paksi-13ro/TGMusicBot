import { useEffect } from 'react';
import { useRouter } from 'next/router';

export default function VkAuthCallback() {
  const router = useRouter();

  useEffect(() => {
    const handleAuth = async () => {
      const hash = window.location.hash.substr(1);
      const params = new URLSearchParams(hash);
      const token = params.get('access_token');
      
      if (token) {
        try {
          // Отправляем токен на бэкенд
          await fetch('/api/handle-vk-token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token })
          });
          
          // Закрываем окно и обновляем родительское
          if (window.opener) {
            window.opener.postMessage('vk-auth-success', '*');
            window.close();
          } else {
            router.push('/profile');
          }
        } catch (error) {
          console.error('Token handling failed:', error);
        }
      }
    };

    handleAuth();
  }, []);

  return <div>Processing VK authentication...</div>;
}
