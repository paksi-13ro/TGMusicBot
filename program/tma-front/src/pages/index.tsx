import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Layout from '@/components/Layout'; 
import TrackList from '@/components/TrackList';
import PlaylistList from '@/components/PlaylistList';
import PlaylistDetails from '@/components/PlaylistDetails';
import { fetchPopularTracks, validateUser } from '@/lib/api';
import { useDispatch } from 'react-redux';
import { setSource, setTracks } from '@/store/playerSlice';
import { Loader2 } from 'lucide-react';
import { FaVk } from "react-icons/fa";
import { FaTelegramPlane } from "react-icons/fa";
import { Playlist, Track } from '../types/index';
import SearchBar from '@/components/SearchBar';
import { useDebounce } from '@/lib/useDebounce';
import Link from 'next/link';
import TGMUSIC from './tgmusic';
import VKMUSIC from './vkmusic';


interface UserInfo {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
}

export default function Home({ resetActiveTab }: { resetActiveTab: boolean }) {
  const [tracks, setTracksState] = useState<Track[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredTracks, setFilteredTracks] = useState<Track[]>(tracks);
  const [activeTab, setActiveTab] = useState<'main' | 'tg' | 'vk' | 'playlist'>('main');
  const [selectedPlaylist, setSelectedPlaylist] = useState<Playlist | null>(null);
  const router = useRouter();
  const dispatch = useDispatch();


  const [isTelegramWebapp, setIsTelegramWebapp] = useState<boolean>(false);
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [validationResponse, setValidationResponse] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);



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
  }, []);

  useEffect(() => {
    setActiveTab('main');
  }, [resetActiveTab]);

  const handleSearchInput = useDebounce((query: string) => {
    setSearchQuery(query);
  }, 300);

  useEffect(() => {
    if (searchQuery) {
      const searchTerms = searchQuery.split(' ');
      setFilteredTracks(tracks
        .filter(track => searchTerms.every(term => track.title.includes(term) || track.artist.includes(term))));
    } else {
      setFilteredTracks(tracks);
    }
  }, [searchQuery, tracks]);

  useEffect(() => {
    dispatch(setSource('popular'));
    dispatch(setTracks(tracks));
  }, [dispatch, tracks]);

  useEffect(() => {
    const userId = Number(localStorage.getItem('user_id'));
    console.log(userId)
    if (!userId) {
      //router.push('/login');
      return;
    }
    setIsLoading(true);
    fetchPopularTracks()
      .then((data) => {
        setTracksState(data.tracks || []);
        dispatch(setTracks(data.tracks));
        dispatch(setSource('popular'))
      })
      .catch((error) => {
        console.error('Не удалось загрузить треки:', error);
        alert('Не удалось загрузить треки');
      })
      .finally(() => setIsLoading(false));
  }, [router, dispatch]);

  const handlePlaylistSelect = (playlist: Playlist) => {
    setSelectedPlaylist(playlist); 
    setActiveTab('playlist');
  };

  return (
    <Layout>
      {/* Основной контент */}
      <div className="pt-16 pb-24">
        <div className="flex space-x-4 mb-6">
          <button
            onClick={() => setActiveTab('tg')}
            className="flex items-center gap-2 px-6 py-3 rounded-full transition-all duration-200 bg-gray-700/50 text-white hover:bg-gray-700"
          >
            <FaTelegramPlane size={24} />
            <span>TG музыка</span>
          </button>

          <button
            onClick={() => setActiveTab('vk')}
            className="flex items-center gap-2 px-6 py-3 rounded-full transition-all duration-200 bg-gray-700/50 text-white hover:bg-gray-700"
          >
            <FaVk size={24} />
            <span>VK музыка</span>
          </button>
        </div>

        {activeTab === 'tg' ? (
          <TGMUSIC />
        ) : activeTab === 'vk' ? (
          <VKMUSIC />
        ) : activeTab === 'playlist' ? (
            <PlaylistDetails 
            playlist={selectedPlaylist as Playlist}
            onBack={() => setActiveTab('main')}/>
        ) : (
          <>
            <section className="mb-12">
              <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold text-white tracking-tight">Мои плейлисты</h1>
              </div>
              {isLoading ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="animate-spin text-blue-500 w-8 h-8" />
                </div>
              ) : (
                <div className="bg-gray-800/50 rounded-xl p-6 backdrop-blur-sm">
                  <PlaylistList onPlaylistSelect={handlePlaylistSelect} />
                </div>
              )}
            </section>

            <section>
              <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold text-white tracking-tight">
                  Популярные
                </h1>
              </div>

              <SearchBar onSearch={handleSearchInput} onInputChange={handleSearchInput} />
              {isLoading ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="animate-spin text-blue-500 w-8 h-8" />
                </div>
              ) : (
                <div className="bg-gray-800/50 rounded-xl py-6 px-2">
                  {filteredTracks.length ?
                    <TrackList
                      tracks={filteredTracks.slice(0, 20)}
                      isEditing={false}
                      onDelete={() => {}}
                      source="popular"
                    /> :
                    <h3 className='py-8 text-center h-[250px] flex justify-center items-center'>Загрузка...</h3>
                  }
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </Layout>
  );
}
