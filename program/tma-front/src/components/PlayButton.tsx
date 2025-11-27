import React, { FC } from "react";
import { FaPlay, FaPause } from 'react-icons/fa';

interface PlayButtonProps {
  isPlaying: boolean;
  handlePlayPause: (e: React.MouseEvent) => void;
  trackTitle: string;
}

const PlayButton:FC<PlayButtonProps> = ({ isPlaying, handlePlayPause, trackTitle }) => {
  return (
    <div className={'w-10 h-10 rounded cursor-pointer flex justify-center items-center play-btn-gradient'} onClick={handlePlayPause}>
        <button
          
          className="flex items-center justify-center w-7 h-7 transition duration-200 text-white"
          aria-label={isPlaying ? `Pause ${trackTitle}` : `Play ${trackTitle}`}
        >
          {isPlaying ? <FaPause size={10} /> : <FaPlay size={10} />}
        </button>
    </div>
  );
}

export default PlayButton;