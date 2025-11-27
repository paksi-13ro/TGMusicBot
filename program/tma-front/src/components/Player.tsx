import React, { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../store/store';
import { togglePlay, setCurrentTime, nextTrack, previousTrack, toggleShuffle} from '../store/playerSlice';
import { FaPlay, FaPause, FaBackward, FaForward, FaTimes, FaRedo, FaRandom, FaDownload, FaEllipsisH } from 'react-icons/fa';
import { sendTrackToTelegram } from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import PlayButton from './PlayButton';

const Player = React.memo(() => {
  const dispatch = useDispatch();
  const { currentTrack, isPlaying, currentTime, isShuffling } = useSelector((state: RootState) => state.player);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [sliderValue, setSliderValue] = useState(0);

  const handlePlayPause = (e: React.MouseEvent) => {
    e.stopPropagation();
    dispatch(togglePlay());
  };

  const toggleModal = () => {
    setIsModalOpen(!isModalOpen);
  };

  const handleCloseModal = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      setIsModalOpen(false);
    }
  };

  const handleSendTrackToTelegram = () => {
    const userId = Number(localStorage.getItem('user_id'))
    if (userId && currentTrack) {
      sendTrackToTelegram(currentTrack, userId);
      console.log(`Sending track ${currentTrack.title} to Telegram chat ${userId}`);
    } else {
      console.error('Track or user ID is missing');
    }
  };


  useEffect(() => {
    if (isModalOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isModalOpen]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.currentTime = currentTime; 
      if (isPlaying) {
        audioRef.current.play().catch((error) => {
          console.error('Error playing audio:', error);
        });
      } else {
        audioRef.current.pause();
      }
    }
  }, [currentTrack, isPlaying]);

  // Redux store

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const currentTime = audioRef.current.currentTime;
      dispatch(setCurrentTime(currentTime)); 
      setSliderValue(currentTime); 
    }
  };


  const handleSliderChange = (value: number | number[]) => {
    const newTime = Array.isArray(value) ? value[0] : value;

    setSliderValue(newTime); 
    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
    }
    dispatch(setCurrentTime(newTime)); 
  };

  const handleNextTrack = () => {
    dispatch(nextTrack());
  };

  const handlePreviousTrack = () => {
    dispatch(previousTrack());
  };


  const toggleLoop = () => {
    setIsLooping(!isLooping);
  };

  const handleToggleShuffle = () => {
    dispatch(toggleShuffle());
  };




  //mediasession api
  useEffect(() => {
    if (!currentTrack) return;

    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: "TG Music",
        artwork: [{ 
          src: "https://i.ibb.co/0yfrDP91/tgmusiclogo.jpg",
          sizes: "96x96",
          type: "image/jpeg",
        }],
      });

      navigator.mediaSession.setActionHandler("play", () => {
        audioRef.current?.play();
      });

      navigator.mediaSession.setActionHandler("pause", () => {
        audioRef.current?.pause();
      });

      navigator.mediaSession.setActionHandler("stop", () => {
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        }
      });
      navigator.mediaSession.setActionHandler("nexttrack", () => {
        handleNextTrack();
      });
      navigator.mediaSession.setActionHandler("previoustrack", () => {
        handlePreviousTrack();
      });
      navigator.mediaSession.setActionHandler("seekto", (details) => {
        if (audioRef.current && details.seekTime !== undefined) {
          audioRef.current.currentTime = details.seekTime;
        }
      });
    }
  }, [currentTrack]); 

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.loop = isLooping;
    }
  }, [isLooping]);

  if (!currentTrack) return null;

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };
  return (
    <>
      <div className='fixed bottom-4 left-0 right-0 z-40'>
        <div 
          className="mx-2 mb-2 rounded-2xl bg-gray-800/30 backdrop-blur-xl p-3 pb-0 shadow-lg cursor-pointer"
          onClick={toggleModal}
        >
          <div className="flex justify-between items-center w-full -mb-2">
            <div className="flex items-center gap-3 w-full">
              <PlayButton isPlaying={isPlaying} handlePlayPause={handlePlayPause} trackTitle={currentTrack.title} />
              <div className="overflow-hidden flex items-center gap-2">
                <p className="text-[14px] text-white truncate max-w-[150px]">{currentTrack.title}</p>
                <div className='rounded-full w-1 h-1 bg-blue-600 mt-1'></div>
                <p className="text-[14px] text-gray-400 truncate max-w-[100px]">{currentTrack.artist}</p>
              </div>
              <motion.button
                className={`p-2 relative ml-auto`}
                whileTap={{ scale: 0.9 }}
              >
                <FaEllipsisH size={14} className="text-gray-400" />
              </motion.button>
            </div>
          </div>
	  <input
            type="range"
            min={0}
            max={audioRef.current ? audioRef.current.duration : 0}
            value={sliderValue}
            onChange={(e) => handleSliderChange(Number(e.target.value))}
            className="w-full h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer mt-2"
            style={{
              background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${(sliderValue / (audioRef.current?.duration || 1)) * 100}%, #4b5563 ${(sliderValue / (audioRef.current?.duration || 1)) * 100}%, #4b5563 100%)`
            }}
          />
        </div>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <motion.div 
            initial={{opacity: 0}}
            animate={{ opacity: 1}}
            exit={{opacity: 0}}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-end z-50"
            onClick={handleCloseModal}
          >
            <motion.div 
              initial={{y: '100%'}}
              animate={{ y: 0}}
              exit={{y: '100%'}}
              transition={{ duration: 0.3 }}
              className="bg-[#202020] rounded-t-[30px] p-6 max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg text-white font-bold">Сейчас играет</h2>
                <button onClick={toggleModal} className="text-gray-500 hover:text-gray-700">
                  <FaTimes size={20} />
                </button>
              </div>
              <div className="flex flex-col items-center space-y-4 text-white">
                <div className="w-40 h-40 bg-gray-800 rounded-lg shadow-lg flex items-center justify-center mb-2">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-20 h-20 text-gray-500">
                    <path d="M8.25 4.5a3.75 3.75 0 117.5 0v8.25a3.75 3.75 0 11-7.5 0V4.5z" />
                    <path d="M6 10.5a.75.75 0 01.75.75v1.5a5.25 5.25 0 1010.5 0v-1.5a.75.75 0 011.5 0v1.5a6.751 6.751 0 01-6 6.709v2.291h3a.75.75 0 010 1.5h-7.5a.75.75 0 010-1.5h3v-2.291a6.751 6.751 0 01-6-6.709v-1.5A.75.75 0 016 10.5z" />
                  </svg>
                </div>
                <div className="text-center">
                  <p className="text-lg font-semibold truncate max-w-[300px]">{currentTrack.title}</p>
                  <p className="text-gray-400 text-sm">{currentTrack.artist}</p>
                </div>
                <input
                  type="range"
                  min="0"
                  max={audioRef.current ? audioRef.current.duration : 0}
                  value={sliderValue}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleSliderChange(Number(e.target.value))}
                  className="w-full"
                />
                <div className="flex w-full justify-between text-gray-400 text-xs mt-1">
                  <span className='text-blue-400'>{formatTime(currentTime)}</span>
                  <span className='text-blue-400'>{audioRef.current ? formatTime(audioRef.current.duration - currentTime) : "0:00"}</span>
                </div>
                <div className="flex items-center space-x-6">
                  <button onClick={handlePreviousTrack} className="text-gray-600 hover:text-gray-800">
                    <FaBackward size={20} />
                  </button>
                  <button
                    onClick={handlePlayPause}
                    className="flex items-center justify-center w-14 h-14 rounded-full bg-blue-500 hover:bg-blue-600 text-white transition duration-200"
                  >
                    {isPlaying ? <FaPause size={20} /> : <FaPlay size={20} />}
                  </button>
                  <button onClick={handleNextTrack} className="text-gray-600 hover:text-gray-800">
                    <FaForward size={20} />
                  </button>
                </div>
                <div className='flex justify-between w-full px-4'>
                  <button
                    onClick={handleToggleShuffle}
                    className={`mt-1 flex items-center ${isShuffling ? 'text-blue-400' : 'text-white-600 hover:text-gray-800'}`}
                  >
                    <FaRandom size={18} />
                  </button>
                  <button
                    onClick={handleSendTrackToTelegram}
                    className="mt-1 flex items-center text-white-600 hover:text-gray-500"
                  >
                    <FaDownload size={18} />
                  </button>
                  <button
                    onClick={toggleLoop}
                    className={`mt-1 flex items-center ${isLooping ? 'text-blue-400' : 'text-white-600 hover:text-gray-800'}`}
                  >
                    <FaRedo size={18} />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {currentTrack && (
        <audio 
          ref={audioRef}
          src={currentTrack.url} 
          onTimeUpdate={handleTimeUpdate} 
          onEnded={() => {
            if (audioRef.current) {
              if (isLooping) {
                audioRef.current.currentTime = 0; 
                audioRef.current.play(); 
              } else {
                handleNextTrack(); 
              }
            }
          }}
          autoPlay 
          className="hidden" 
        />
      )}
    </>
  );
})


export default Player;
