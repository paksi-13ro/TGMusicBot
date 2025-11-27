import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { Track, Playlist } from '../../types/index';
import TrackList from '../../components/TrackList';
import { fetchPlaylistTracks, deleteAudioFromPlaylist, deletePlaylist } from '../../lib/api';
import { motion, AnimatePresence } from 'framer-motion'; 
import Player from '../../components/Player';
import { useDispatch } from 'react-redux';
import { setTracks } from '../../store/playerSlice';
import { FaTrash, FaSave, FaSpinner } from 'react-icons/fa';

export default function PlaylistDetailsPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { id, ownerId, accessKey, title, description } = router.query;

  const [tracks, setTracksState] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [userId, setUserId] = useState<number | null>(null);

  // Получение userId из localStorage на клиенте
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedUserId = localStorage.getItem('user_id');
      setUserId(storedUserId ? Number(storedUserId) : null);
    }
  }, []);

  // Загрузка треков плейлиста
  useEffect(() => {
    if (ownerId && accessKey && id && userId !== null) {
      const getTracks = async () => {
        try {
          setLoading(true);
          const data = await fetchPlaylistTracks(String(ownerId), parseInt(id as string, 10), accessKey as string);
          setTracksState(data.tracks);
          dispatch(setTracks(data.tracks));
        } catch (error) {
          setError('Не удалось загрузить треки');
        } finally {
          setLoading(false);
        }
      };
      getTracks();
    }
  }, [ownerId, id, accessKey, userId, dispatch]);

  // Обработчик удаления трека из плейлиста
  const handleDeleteTrack = async (trackId: string) => {
    if (!userId || !id) return;

    try {
      await deleteAudioFromPlaylist(userId, Number(id), trackId);
      setTracksState((prevTracks) => prevTracks.filter(track => track.track_id !== trackId));
    } catch (error) {
      setError("Не удалось удалить трек");
    }
  };

  // Обработчик удаления плейлиста
  const deletePlaylistHandler = async () => {
    if (!userId || !id) return;

    const confirmDelete = confirm("Вы уверены, что хотите удалить этот плейлист?");
    if (!confirmDelete) return;

    try {
      await deletePlaylist(userId, Number(id));
      router.back();
    } catch (error) {
      setError("Не удалось удалить плейлист");
    }
  };

  return (
    <>
      <AnimatePresence>
        <motion.div
          className="p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
        >
          <button onClick={() => router.back()} className="text-sm text-blue-500 mb-4">
            ← Назад
          </button>
          <div className="flex flex-row justify-between">
            <div className="flex flex-col">
              <h2 className="text-xl font-bold text-white">{title}</h2>
              <p className="text-sm text-gray-400">{description}</p>
              <p className="text-sm text-gray-400 mb-4">Треков: {tracks.length}</p>
            </div>
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="text-s text-gray-400 hover:text-blue-400"
            >
              {isEditing ? (
                <div className="space-x-9">
                  <button onClick={deletePlaylistHandler}>
                    <FaTrash />
                  </button>
                  <button onClick={() => setIsEditing(false)}>
                    <FaSave />
                  </button>
                </div>
              ) : "Редактировать"}
            </button>
          </div>
          {loading ? (
            <div className="flex justify-center items-center h-32">
              <FaSpinner className="animate-spin text-white text-3xl" />
            </div>
          ) : (
            <TrackList
              tracks={tracks}
              isEditing={isEditing}
              onDelete={handleDeleteTrack}
              source="playlist"
            />
          )}
          {error && <p className="text-red-500 mt-4">{error}</p>}
        </motion.div>
      </AnimatePresence>
      <Player />
    </>
  );
}
