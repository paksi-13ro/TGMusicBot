import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Loader2, Search as SearchIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import Layout from '@/components/Layout';
import SearchBar from '@/components/SearchBar';
import TrackList from '@/components/TrackList';
import { searchTracks } from '@/lib/api';
import { setTracks } from '@/store/playerSlice';
import { Track } from '@/types/index';
import { useDebounce } from '@/lib/useDebounce';

export default function Search() {
  const [tracks, setTracksState] = useState<Track[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const dispatch = useDispatch();
  //const [activePage, setActivePage] = useState<'main' | 'search' | 'profile'>('search')

  const handleSearch = useDebounce(async (query: string) => {
    if (!query.trim()) return;
    
    setIsLoading(true);
    try {
      const result = await searchTracks(query);
      setTracksState(result.tracks);
       dispatch(setTracks(result.tracks));
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setIsLoading(false);
    }
  }, 300);

  return (
    //<Layout setActivePage={setActivePage} activePage={activePage}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-6"
        >
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold text-white tracking-tight">
              Поиск треков
            </h1>
          </div>

          <div className="bg-gray-800/50 rounded-xl p-6">
            <SearchBar onSearch={handleSearch} onInputChange={handleSearch}/>
            
            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <div className="flex flex-col items-center gap-4">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                  <p className="text-gray-400">Ищем треки...</p>
                </div>
              </div>
            ) : tracks.length > 0 ? (
              <TrackList tracks={tracks} isEditing={false} onDelete={() => {}}  source="search"/>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                <SearchIcon className="h-12 w-12 mb-4 text-gray-500" />
                <p>Начните поиск, чтобы найти треки</p>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    //</Layout>
  );
}