import { Track } from '../types/index';
import { FaEllipsisH, FaHeart } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState, useRef } from 'react';
import { addAudioToPlaylist, addTrackToFavorites, fetchUserPlaylists } from '../lib/api';
import { Playlist, PlaylistSearchResponse } from '../types/index';
import { MdDownload } from "react-icons/md";
import { sendTrackToTelegram } from '@/lib/api';
import PlayButton from './PlayButton';
import { FaRegTrashCan } from "react-icons/fa6";

interface TrackItemProps {
  track: Track;
  onPlay: (track: Track) => void;
  onPause: () => void;
  isPlaying: boolean;
  isEditing: boolean;
  onDelete: (trackId: string, ownerId: string) => void;
  source:'favorites' | 'vk' | 'playlist' | 'search' | 'popular';
  setIsMenuOpen: (isOpen: boolean) => void;
}

export default function TrackItem({ track, onPlay, onPause, isPlaying, isEditing, onDelete, source, setIsMenuOpen }: TrackItemProps) {
  const [isCurrentMenuOpen, setIsCurrentMenuOpen] = useState(false);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, right: 0 });
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const currentPath = window.location.pathname;
  const showHeartIcon = currentPath === '/search' || currentPath === '/' || currentPath === '/vkmusic';

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
        setIsCurrentMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleAddToFavorites = async (event: React.MouseEvent) => {
    event.stopPropagation();
    setIsAnimating(true);
    
    try {
      const userId = Number(localStorage.getItem('user_id'));
      if (userId !== null) {
        const userIdNumber = Number(userId);
        await addTrackToFavorites(userIdNumber, track);
        setIsFavorite(true);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setTimeout(() => setIsAnimating(false), 1000);
    }
  };

  const handleSendTrackToTelegram = (e: React.MouseEvent) => {
    e.stopPropagation();
    const userId = Number(localStorage.getItem('user_id'))
    if (userId && track) {
      sendTrackToTelegram(track, userId);
      console.log(`Sending track ${track.title} to Telegram chat ${userId}`);
    } else {
      console.error('Track or user ID is missing');
    }
  };

  const handleMenuToggle = async (event: React.MouseEvent) => {
    event.stopPropagation();
    if (!isCurrentMenuOpen && playlists.length === 0) {
      try {
        const userId = Number(localStorage.getItem('user_id'));
        const userPlaylists: PlaylistSearchResponse = await fetchUserPlaylists(userId);
        setPlaylists(userPlaylists.playlists);
      } catch (error) {
        console.error('Failed to fetch playlists:', error);
      }
    }
    
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      
      const scrollableParent = document.querySelector('.custom-scrollbar');
      const scrollableParentRect = scrollableParent?.getBoundingClientRect();
      const scrollTop = scrollableParent ? scrollableParent.scrollTop : 0;
      
      setMenuPosition({
        top: rect.top - (scrollableParentRect?.top || 0) + scrollTop + 25,
        right: (scrollableParentRect?.right || 0) - rect.right,
      });
    }

    setIsCurrentMenuOpen(!isCurrentMenuOpen);
    setIsMenuOpen(!isCurrentMenuOpen);
  };

  const handlePlayPause = () => {
    if (isPlaying) {
      onPause();
    } else {
      onPlay({ ...track, source });
    }
  };

  const handleAddToPlaylist = async (playlistId: number) => {
    try {
      const userId = Number(localStorage.getItem('user_id'));
      await addAudioToPlaylist(userId, playlistId, track);
      alert("Трек успешно добавлен в плейлист");
      setIsMenuOpen(false);
      setIsCurrentMenuOpen(false);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to add track to playlist';
      console.error('Error adding track to playlist:', error);
    }
  };

  return (
    <>
      <motion.li
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.3 }}
        onClick={handlePlayPause}
        className={`p-2 flex justify-between items-center transition duration-200 rounded-md ${isEditing ? 'pointer-events-none' : ''} ${isPlaying ? 'bg-gray-800' : ''}`}
      >
        <PlayButton isPlaying={isPlaying} handlePlayPause={handlePlayPause} trackTitle={track.title} />

        <div className="flex-1 ml-2">
          <h3 className="text-xs text-white truncate max-w-[120px]">{track.title}</h3>
          <p className="text-xs text-gray-500 truncate max-w-[120px]">{track.artist}</p>
        </div>
        {showHeartIcon && (
          <motion.button
            onClick={handleAddToFavorites}
            className={`p-2 relative`}
            whileTap={{ scale: 0.9 }}
            aria-label={`Add ${track.title} to favorites`}
          >
            <motion.div
              animate={isAnimating ? {
                scale: [1, 1.5, 1],
                rotate: [0, 15, -15, 0],
              } : {}}
              transition={{ duration: 0.5 }}
            >
              <FaHeart
                size={14}
                className={`${isFavorite ? 'text-red-500' : 'text-white'} transition-colors duration-300`}
              />
            </motion.div>
            <motion.div
              animate={isAnimating ? {
                scale: [1, 1.5, 1],
                rotate: [0, 15, -15, 0],
              } : {}}
              transition={{ duration: 0.5 }}
            >
            </motion.div>
            {isAnimating && (
              <motion.div
                className="absolute inset-0 rounded-full border-2 border-red-500"
                initial={{ scale: 1, opacity: 1 }}
                animate={{ scale: 1.5, opacity: 0 }}
                transition={{ duration: 0.5 }}
              />
            )}
          </motion.button>
        )}
        <motion.button
          onClick={handleSendTrackToTelegram}
          className={`p-2 relative`}
          whileTap={{ scale: 0.9 }}
          aria-label={`Add ${track.title} to favorites`}
        >
          <MdDownload
            size={14}
            className={'text-gray-400'}
          />
        </motion.button>
        {isEditing ? (
          <button
            onClick={(event) => {
              event.stopPropagation();
              onDelete(track.track_id, track.owner_id);
            }}
            className="text-red-500 rounded-full mr-2 hover:underline pointer-events-auto"
          >
            <FaRegTrashCan className="text-red" size={14} />
          </button>
        ) : (
          <button
            ref={buttonRef}
            onClick={handleMenuToggle}
            className="p-2"
            aria-label={`Add ${track.title} to playlist`}
          >
            <FaEllipsisH size={14} className="text-gray-400" />
          </button>
        )}
        
      </motion.li>
      <AnimatePresence>
        {isCurrentMenuOpen && (
          <motion.div
            ref={menuRef}
            className="absolute z-50 bg-[#141822] p-4 rounded-lg shadow-lg"
            style={{
              top: `${menuPosition.top}px`,
              right: `${menuPosition.right}px`
            }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
          >
            <h3 className="px-2 py-1 text-sm font-medium text-white">
              Выберите плейлист:
            </h3>
            <div className="max-h-40 overflow-y-auto">
              {playlists.length > 0 ? (
                [...playlists].reverse().map((playlist) => (
                  <button
                    key={playlist.playlist_id}
                    onClick={() => handleAddToPlaylist(playlist.playlist_id)}
                    className="block w-full text-left px-2 py-1 text-sm text-gray-300 hover:bg-gray-700 hover:text-white"
                  >
                    {playlist.title}
                  </button>
                ))
              ) : (
                <p className="px-2 py-1 text-sm text-gray-400">Пусто</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </>
  );
}