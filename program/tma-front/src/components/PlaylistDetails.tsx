import { useState, useEffect } from 'react';
import { Playlist, Track } from '../types/index';
import TrackList from './TrackList';
import { fetchPlaylistTracks, deleteAudioFromPlaylist, deletePlaylist } from '../lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { useDispatch } from 'react-redux';
import { setTracks } from '../store/playerSlice';
import { FaTrash, FaSave, FaSpinner } from 'react-icons/fa';

interface PlaylistDetailsProps {
    playlist: Playlist
    onBack: () => void
}

const PlaylistDetails = ({ playlist, onBack }: PlaylistDetailsProps) => {
  const dispatch = useDispatch();
  const { playlist_id, owner_id, access_key, title, description } = playlist || {};

  const [tracks, setTracksState] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [userId, setUserId] = useState<number | null>(null);

  // Get userId from localStorage
  useEffect(() => {
    const storedUserId = localStorage.getItem('user_id');
    setUserId(storedUserId ? Number(storedUserId) : null);
  }, []);

  // Load playlist tracks
  useEffect(() => {
    if (owner_id && access_key && playlist_id && userId !== null) {
      const getTracks = async () => {
        try {
          setLoading(true);
          const data = await fetchPlaylistTracks(String(owner_id), playlist_id, access_key);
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
  }, [owner_id, playlist_id, access_key, userId, dispatch]);

  // Handle track deletion
  const handleDeleteTrack = async (trackId: string) => {
    if (!userId || !playlist_id) return;

    try {
      await deleteAudioFromPlaylist(userId, playlist_id, trackId);
      setTracksState((prevTracks) => prevTracks.filter(track => track.track_id !== trackId));
    } catch (error) {
      setError("Не удалось удалить трек");
    }
  };

  // Handle playlist deletion
  const deletePlaylistHandler = async () => {
    if (!userId || !playlist_id) return;

    const confirmDelete = confirm("Вы уверены, что хотите удалить этот плейлист?");
    if (!confirmDelete) return;

    try {
      await deletePlaylist(userId, playlist_id);
      onBack(); // Go back to main view
    } catch (error) {
      setError("Не удалось удалить плейлист");
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="p-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5 }}
      >
        <button onClick={onBack} className="text-sm text-blue-500 mb-4">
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
  );
};

export default PlaylistDetails;