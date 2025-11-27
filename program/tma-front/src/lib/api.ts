import { TrackSearchResponse, PlaylistSearchResponse, Playlist, UserResponse, Track, User } from '../types/index'
import * as dotenv from 'dotenv';

dotenv.config();

// URL бэкенда
// TODO: Замените на URL вашего бэкенда в .env файле
const API_URL = process.env.API_URL || "http://localhost:8000/api";

/**
 * Проверка статуса авторизации VK
 * @param userId ID пользователя
 * @returns Объект со статусом авторизации и токеном (если авторизован)
 */
export async function checkVkAuth(userId: number): Promise<{ authenticated: boolean, token?: string }> {
  const response = await fetch(`${API_URL}/check-auth/${userId}`);
  
  if (!response.ok) {
    throw new Error('Failed to check auth status');
  }
  const data = await response.json();
  
  // Если авторизован, сохраняем токен
  if (data.authenticated && data.token) {
    localStorage.setItem('vk_token', data.token);
  }
  
  return data;
}

/**
 * Выход из аккаунта
 * @param userId ID пользователя
 * @returns Статус операции
 */
export async function logout(userId: number): Promise<{ status: string }> {
  const response = await fetch(`${API_URL}/logout`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ user_id: userId }),
  });

  if (!response.ok) {
    throw new Error('Failed to logout');
  }

  return response.json();
}

/**
 * Валидация пользователя
 * @param userId ID пользователя
 * @returns Объект пользователя
 */
export async function validateUser(userId: number): Promise<UserResponse> {
  const response = await fetch(`${API_URL}/users/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ user_id: userId }), 
  });

  if (!response.ok) {
    throw new Error('Failed to validate user');
  }
  
  return response.json();
}

/**
 * Добавление трека в избранное
 * @param userId ID пользователя
 * @param track Трек для добавления
 * @returns Результат операции
 */
export async function addTrackToFavorites(userId: number, track: Track): Promise<any> {
  const response = await fetch(`${API_URL}/users/${userId}/favorites`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(track)
  });
  if (!response.ok) {
    throw new Error("Failed to add track to favorites");
  }

  return response.json();
}

/**
 * Поиск треков
 * @param query Поисковый запрос
 * @returns Результаты поиска
 */
export async function searchTracks(query: string): Promise<TrackSearchResponse> {
  const response = await fetch(`${API_URL}/search-track?query=${encodeURIComponent(query)}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('Search failed')
  }

  return response.json()
}

/**
 * Получение треков пользователя
 * @param userId ID пользователя
 * @returns Треки пользователя
 */
export async function fetchUserTracks(userId: number): Promise<{ tracks: Track[] }> {
  const response = await fetch(`${API_URL}/users/${userId}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  
  if (!response.ok) {
    throw new Error('Failed to fetch user tracks');
  }
  
  const data = await response.json();
  return { tracks: data.fav_tracks };
}

/**
 * Получение популярных треков
 * @returns Популярные треки
 */
export async function fetchPopularTracks(): Promise<{ tracks: Track[] }> {
  try {
    const response = await fetch(`${API_URL}/popular`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
  
    if (!response.ok) {
      const errorData = response.json();
      throw new Error('Failed to fetch user tracks');
    }
  
    const data = await response.json();
    return { tracks: data.tracks || [] };    
  } catch (error) {
    console.error('Error fetching popular tracks:', error);
    return { tracks: [] };
  }
}

/**
 * Получение плейлистов пользователя
 * @param userId ID пользователя
 * @returns Плейлисты пользователя
 */
export async function fetchUserPlaylists(userId: number): 
Promise<PlaylistSearchResponse> {
  console.log("Запрос отправляется на:", `${API_URL}/users/${userId}/get-playlists`);

  const response = await fetch(`${API_URL}/users/${userId}/get-playlists`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  console.log("запрос отправляется")

  if (!response.ok) {
    throw new Error('Failed to fetch user playlists');
  }

  const data = await response.json();
  return { playlists: data.playlists }; 
}

/**
 * Получение треков из плейлиста
 * @param user_id ID пользователя
 * @param playlist_id ID плейлиста
 * @param access_key Ключ доступа к плейлисту
 * @returns Треки из плейлиста
 */
export async function fetchPlaylistTracks(user_id: string, playlist_id: number, access_key: string): Promise<TrackSearchResponse> {
  const response = await fetch(`${API_URL}/users/${user_id}/playlists/${playlist_id}/tracks?access_key=${access_key}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  
  if (!response.ok) {
    throw new Error('Failed to fetch playlist tracks');
  }

  return response.json(); 
}

/**
 * Создание плейлиста
 * @param user_id ID пользователя
 * @param title Название плейлиста
 * @returns Результат операции
 */
export async function createPlaylist(user_id:number, title: string): Promise<any> {
  const response = await fetch(`${API_URL}/users/${user_id}/playlists`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title,
    }),
  });

  if (!response.ok) {
    throw new Error('Failed to create playlist');
  }

  return response.json();
}

/**
 * Добавление трека в плейлист
 * @param userId ID пользователя
 * @param playlistId ID плейлиста
 * @param track Трек для добавления
 * @returns Обновленный пользователь
 */
export async function addAudioToPlaylist(userId: number, playlistId: number, track: Track): Promise<User> {
  const response = await fetch(`${API_URL}/users/${userId}/add-audio-to-playlist`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      playlist_id: playlistId,
      track
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'Failed to add audio to playlist');
  }

  return response.json();
}

/**
 * Удаление плейлиста
 * @param userId ID пользователя
 * @param playlistId ID плейлиста
 * @returns Обновленный пользователь
 */
export async function deletePlaylist(userId: number, playlistId: number): Promise<User> {
  const response = await fetch(`${API_URL}/users/${userId}/playlists/${playlistId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'Failed to delete playlist');
  }
  
  return response.json();
}

/**
 * Удаление трека из плейлиста
 * @param userId ID пользователя
 * @param playlistId ID плейлиста
 * @param trackId ID трека
 * @returns Обновленный пользователь
 */
export async function deleteAudioFromPlaylist(userId: number, playlistId: number, trackId: string): Promise<User> {
  const response = await fetch(`${API_URL}/users/${userId}/playlists/${playlistId}/tracks/${trackId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'Failed to delete audio from playlist');
  }

  return response.json();
}

/**
 * Удаление трека из избранного
 * @param userId ID пользователя
 * @param trackId ID трека
 * @returns Обновленный пользователь
 */
export async function deleteTrackFromFavorites(userId: number, trackId: string): Promise<User> {
  const response = await fetch(`${API_URL}/users/${userId}/favorites/${trackId}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'Failed to delete track from favorites');
  }

  return response.json();
}

/**
 * Конвертация продолжительности из строки в секунды
 * @param duration Строка с продолжительностью (например, "3 min 30 sec")
 * @returns Продолжительность в секундах
 */
function convertDurationToSeconds(duration: string): number {
  const match = duration.match(/^(\d+)\s*min\s*(\d+)\s*sec$/);
  if (match) {
    const minutes = parseInt(match[1], 10);
    const seconds = parseInt(match[2], 10);
    return minutes * 60 + seconds;
  }
  throw new Error('Invalid duration format');
}

/**
 * Отправка трека в Telegram
 * @param track Трек для отправки
 * @param userId ID пользователя
 * @returns Результат операции
 */
export async function sendTrackToTelegram(track: Track, userId: number): Promise<any> {
  try {
    if (typeof track.duration === 'string') {
      const durationInSeconds = convertDurationToSeconds(track.duration);
      track = { ...track, duration: durationInSeconds.toString() };
    }
    
    const response = await fetch(`${API_URL}/send-track`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...track, 
        userId: userId
      }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      const errorMessage = Array.isArray(error)
      ? JSON.stringify(error)
        : JSON.stringify(error.detail || 'Failed to send track to Telegram'); 
        throw new Error(errorMessage);
    }

    return await response.json();
  } catch (error) {
    console.error("Error sending track to Telegram:", error);
    throw error;  
  }
}

/**
 * Отправка ссылки авторизации VK
 * @param userId ID пользователя
 * @returns Результат операции
 */
export async function sendVkAuthLink(userId: number): Promise<{ status: string, massage: string, auth_url?: string }> {
  const response = await fetch(`${API_URL}/send-vk-auth-link`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ chat_id: userId }),
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || 'Failed to send VK auth link');
  }

  return response.json();
}

/**
 * Получение треков пользователя VK
 * @returns Треки пользователя VK
 */
export async function fetchVkUserTracks(): Promise<TrackSearchResponse> {
  const token = localStorage.getItem('vk_token')
  if(!token) {
    throw new Error('no token')
  }

  const response = await fetch(`${API_URL}/user-tracks?token=${token}`, {
    method: 'GET',
    headers:{
      'Content-Type': 'application/json',
    },

  })
  if(!response.ok){
    throw new Error('Failed to fetch user tracks')
  }
  return response.json()
}