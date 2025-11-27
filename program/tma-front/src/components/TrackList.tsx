import TrackItem from './TrackItem';
import { useRef, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { pauseTrack, playTrack, setSourceTracks } from '../store/playerSlice';
import { Track } from '../types/index';
import { RootState } from '../store/store'; 
import { motion, AnimatePresence } from 'framer-motion'

interface TrackListProps {
  tracks: Track[];
  isEditing: boolean;
  onDelete: (trackId: string, ownerId: string) => void;
  source: 'favorites' | 'vk' | 'playlist' | 'search' | 'popular';
}

export default function TrackList({ tracks, isEditing, onDelete, source }: TrackListProps) {
  const dispatch = useDispatch();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { currentTrack, isPlaying } = useSelector((state: RootState) => state.player); 
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (tracks.length > 0) {
      dispatch(setSourceTracks({ source, tracks }));
    }
  }, [tracks, source, dispatch]);

  const handlePlay = (track: Track) => {
    dispatch(playTrack({ ...track, source }));
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: 'TG Music',
        artwork: [{ 
          src: "https://i.ibb.co.com/0yfrDP91/tgmusiclogo.jpg",
          sizes: "96x96",
          type: "image/jpeg",
        }],
      });

      navigator.mediaSession.setActionHandler('play', () => {
        audioRef.current?.play();
      });

      navigator.mediaSession.setActionHandler('pause', () => {
        audioRef.current?.pause();
      });

      navigator.mediaSession.setActionHandler('stop', () => {
        audioRef.current?.pause();
        if (audioRef.current) audioRef.current.currentTime = 0;
      });
    }
  };
  
  const handlePause = () => {
    dispatch(pauseTrack())
  }

  return (
    <motion.ul 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, staggerChildren: 0.1 }}
      className={`${source}-container overflow-y-auto custom-scrollbar ${isMenuOpen ? 'pb-20' : ''}`}
    >
      <AnimatePresence>
        {tracks.slice().reverse().map((track) => (
          <TrackItem 
            key={track.track_id} 
            track={track} 
            onPlay={handlePlay}
            onPause={handlePause}
            isPlaying={currentTrack?.track_id === track.track_id && isPlaying}
            isEditing={isEditing}
            onDelete={onDelete}
            source={source}
            setIsMenuOpen={setIsMenuOpen}
          />
        ))}
      </AnimatePresence>
    </motion.ul>
  );
}