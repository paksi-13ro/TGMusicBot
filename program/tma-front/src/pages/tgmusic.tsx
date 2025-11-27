import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Loader2, Music, Save } from 'lucide-react';
import Layout from '@/components/Layout';
import SearchBar from '@/components/SearchBar';
import TrackList from '@/components/TrackList';
import { deleteTrackFromFavorites, fetchUserTracks } from '@/lib/api';
import { setSource, setTracks } from '@/store/playerSlice';
import { Track } from '@/types/index';
import { useDebounce } from '@/lib/useDebounce';
import { FaTelegramPlane, FaVk } from 'react-icons/fa';
import router from 'next/router';
import Link from 'next/link';

export default function TGMusic() {
  const [tracks, setTracksState] = useState<Track[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredTracks, setFilteredTracks] = useState<Track[]>(tracks);
  const dispatch = useDispatch();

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

  const handleDeleteTrack = async (trackId: string) => {
    const userId = Number(localStorage.getItem('user_id'));
    try {
      await deleteTrackFromFavorites(userId, trackId);
      setTracksState((prevTracks) => prevTracks.filter((track) => track.track_id !== trackId));
    } catch (error) {
      console.error('Не удалось удалить трек из избранного:', error);
      alert('Не удалось удалить трек из избранного');
    }
  };

  useEffect(() => {
    dispatch(setSource('favorites'));
    dispatch(setTracks(tracks));
  }, [dispatch, tracks]);

  useEffect(() => {
    const userId = Number(localStorage.getItem('user_id'));
    if (!userId) {
      //router.push('/login');
      return;
    }
    setIsLoading(true);
    fetchUserTracks(userId)
      .then((data) => {
        setTracksState(data.tracks || []);
        dispatch(setTracks(data.tracks));
        dispatch(setSource('favorites'))
      })
      .catch((error) => {
        console.error('Не удалось загрузить треки:', error);
        alert('Не удалось загрузить треки');
      })
      .finally(() => setIsLoading(false));
  }, [router, dispatch]);

  return (
    // <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* <div className="flex space-x-4 mb-6">
        
        <button
          className={`flex items-center gap-2 px-6 py-3 rounded-full transition-all duration-200 bg-blue-600 text-white shadow-lg shadow-blue-500/30`}
        >
          <FaTelegramPlane size={24} />
          <span>TG музыка</span>
        </button>

        <Link href={'/vkmusic'}>
          <button
            className={`flex items-center gap-2 px-6 py-3 rounded-full transition-all duration-200 bg-gray-700/50 text-white hover:bg-gray-700`}
          >
            <FaVk size={24} />
            <span>VK музыка</span>
          </button>
        </Link>
      </div> */}
      
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white tracking-tight">
        TG музыка
        </h1>
        <button
          onClick={() => setIsEditing(!isEditing)}
          className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-full text-sm font-medium transition-colors duration-200"
        >
          {isEditing ? (
            <>
              <Save className="w-4 h-4" />
              <span>Сохранить</span>
            </>
          ) : (
            <>
              <Music className="w-4 h-4" />
              <span>Редактировать</span>
            </>
          )}
        </button>
      </div>
      <SearchBar onSearch={handleSearchInput} onInputChange={handleSearchInput}/>
      {isLoading ? (
        <div className="flex items-center justify-center h-32">
          <Loader2 className="animate-spin text-blue-500 w-8 h-8" />
        </div> 
      ) : (
        <div className="bg-gray-800/50 rounded-xl py-6 px-2">
          {filteredTracks.length ? 
            <TrackList
              tracks={filteredTracks}
              isEditing={isEditing}
              onDelete={isEditing ? handleDeleteTrack : () => {}}
              source="favorites"
            /> :
            <h3 className='py-8 text-center'>Пока что вы ничего сюда не добавили</h3>
          }
        </div>
      )}
      </div>
    // </Layout>
  );
}