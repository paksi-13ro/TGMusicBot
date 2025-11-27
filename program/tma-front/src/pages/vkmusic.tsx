import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Loader2 } from 'lucide-react';
import Layout from '@/components/Layout';
import SearchBar from '@/components/SearchBar';
import TrackList from '@/components/TrackList';
import { fetchVkUserTracks } from '@/lib/api';
import { setSource, setTracks } from '@/store/playerSlice';
import { Track } from '@/types/index';
import { useDebounce } from '@/lib/useDebounce';
import { FaTelegramPlane, FaVk } from 'react-icons/fa';
import router from 'next/router';
import Link from 'next/link';

export default function VKMusic() {
  const [tracks, setTracksState] = useState<Track[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredTracks, setFilteredTracks] = useState<Track[]>(tracks);
  const [isVkConnected, setIsVkConnected] = useState(false);
  const dispatch = useDispatch();

  const handleSearchInput = useDebounce((query: string) => {
    setSearchQuery(query);
  }, 300);

  useEffect(() => {
    const token = localStorage.getItem('vk_token');
    setIsVkConnected(!!token);
  }, []);

  // Обновлённая функция загрузки треков
  const loadVkTracks = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem('vk_token');
      if (!token) {
        setIsVkConnected(false);
        return;
      }

      const data = await fetchVkUserTracks();
      setTracksState(data.tracks || []);
      dispatch(setTracks(data.tracks));
      dispatch(setSource('vk'));
      setIsVkConnected(true);
    } catch (error) {
      console.error('Ошибка получения треков с ВК:', error);
      setIsVkConnected(false);
      localStorage.removeItem('vk_token');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadVkTracks();
  }, []);




  return (
    // <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* <div className="flex space-x-4 mb-6">
        <Link href={'/tgmusic'}>
          <button
            className={`flex items-center gap-2 px-6 py-3 rounded-full transition-all duration-200 bg-gray-700/50 text-white hover:bg-gray-700`}
          >
            <FaTelegramPlane size={24} />
            <span>TG музыка</span>
          </button>
        </Link>
        <button
          className={`flex items-center gap-2 px-6 py-3 rounded-full transition-all duration-200 bg-blue-600 text-white shadow-lg shadow-blue-500/30`}
        >
          <FaVk size={24} />
          <span>VK музыка</span>
        </button>

      </div> */}

      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white tracking-tight">
        VK музыка
        </h1>
      </div>
      <SearchBar onSearch={handleSearchInput} onInputChange={handleSearchInput}/>
      {isLoading ? (
        <div className="flex items-center justify-center h-32">
          <Loader2 className="animate-spin text-blue-500 w-8 h-8" />
        </div>
      ) : (
        <div className="bg-gray-800/50 rounded-xl py-6 px-2">
          {isVkConnected ? (
            <>
              <p className="text-gray-400 text-lg">Ваши треки с VK:</p>
              <TrackList
                tracks={filteredTracks.slice().reverse()}
                isEditing={false}
                onDelete={() => {}}
                source="vk"
              />
            </>
          ) : (
            <div className='flex items-center flex-col'>
              <FaVk
              className="w-16 h-16 text-white" />
              <p className="text-gray-400 text-lg text-center px-4">Привяжите ваш ВК аккаунт. Для этого перейдите в профиль</p>
            </div>
          )}
        </div>
      )}
      </div>
    // </Layout>
  );
 
}
