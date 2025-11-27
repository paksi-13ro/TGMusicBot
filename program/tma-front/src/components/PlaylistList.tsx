// import { useState, useEffect } from 'react';
// import Link from 'next/link';
// import { motion, AnimatePresence } from 'framer-motion';
// import { Music2, Plus, X } from 'lucide-react';
// import { Playlist } from '@/types/index';
// import { fetchUserPlaylists, createPlaylist } from '@/lib/api';
// import React from 'react';

// const PlaylistList = React.memo(() => {
//   const [playlists, setPlaylists] = useState<Playlist[]>([]);
//   const [error, setError] = useState<string | null>(null);
//   const [newPlaylistTitle, setNewPlaylistTitle] = useState('');
//   const [isModalOpen, setIsModalOpen] = useState(false);

//   useEffect(() => {
//     const getPlaylists = async () => {
//       try {
//         const userId = Number(localStorage.getItem('user_id'));
//         if (!userId) return;
        
//         const data = await fetchUserPlaylists(userId);
//         if (Array.isArray(data.playlists)) {
//           setPlaylists(data.playlists);
//         } else {
//           setError('Invalid data format');
//         }
//       } catch (error) {
//         setError('Failed to fetch playlists');
//       }
//     };

//     getPlaylists();
//   }, []);

//   const handleCreatePlaylist = async () => {
//     if (!newPlaylistTitle.trim()) return;
    
//     try {
//       const userId = Number(localStorage.getItem('user_id'));
//       const response = await createPlaylist(userId, newPlaylistTitle);
      
//       const newPlaylist: Playlist = {
//         title: newPlaylistTitle,
//         description: '',
//         photo: '',
//         count: 0,
//         owner_id: userId,
//         playlist_id: response.playlist_id,
//         access_key: '',
//       };
      
//       setPlaylists((prev) => [newPlaylist, ...prev]);
//       setNewPlaylistTitle('');
//       setIsModalOpen(false);
//     } catch (error) {
//       setError('Failed to create playlist');
//     }
//   };

//   const handleKeyPress = (e: React.KeyboardEvent) => {
//     if (e.key === 'Enter') {
//       handleCreatePlaylist();
//     }
//   };

//   return (
//     <div className="relative">
//       <AnimatePresence>
//         {isModalOpen && (
//           <motion.div 
//             className="fixed inset-0 flex items-center justify-center z-50 px-4"
//             initial={{ opacity: 0 }}
//             animate={{ opacity: 1 }}
//             exit={{ opacity: 0 }}
//           >
//             <div 
//               className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
//               onClick={() => setIsModalOpen(false)} 
//             />
//             <motion.div 
//               className="relative bg-gray-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
//               initial={{ scale: 0.9, opacity: 0 }}
//               animate={{ scale: 1, opacity: 1 }}
//               exit={{ scale: 0.9, opacity: 0 }}
//             >
//               <div className="p-6">
//                 <div className="flex justify-between items-center mb-4">
//                   <h2 className="text-xl font-bold text-white">
//                     Создать новый плейлист
//                   </h2>
//                   <button
//                     onClick={() => setIsModalOpen(false)}
//                     className="text-gray-400 hover:text-white transition-colors"
//                   >
//                     <X className="h-5 w-5" />
//                   </button>
//                 </div>
                
//                 <input
//                   type="text"
//                   value={newPlaylistTitle}
//                   onChange={(e) => setNewPlaylistTitle(e.target.value)}
//                   onKeyPress={handleKeyPress}
//                   placeholder="Название плейлиста"
//                   autoFocus
//                   className="w-full px-4 py-3 rounded-lg bg-gray-700 border border-gray-600 text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 transition-colors duration-200"
//                 />
                
//                 <div className="flex gap-3 mt-6">
//                   <button
//                     onClick={handleCreatePlaylist}
//                     className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
//                     disabled={!newPlaylistTitle.trim()}
//                   >
//                     Создать
//                   </button>
//                   <button
//                     onClick={() => setIsModalOpen(false)}
//                     className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors duration-200"
//                   >
//                     Отмена
//                   </button>
//                 </div>
//               </div>
//             </motion.div>
//           </motion.div>
//         )}
//       </AnimatePresence>

//       {error && (
//         <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 mb-6">
//           <p className="text-red-400">{error}</p>
//         </div>
//       )}

//       <div 
//         className="flex overflow-x-auto gap-4 scrollbar-hide py-4" 
//         style={{ scrollSnapType: 'x mandatory' }} 
//       >
//         <motion.button
//           onClick={() => setIsModalOpen(true)}
//           className="flex-none w-32 sm:w-40 aspect-square rounded-xl bg-gradient-to-br from-gray-700 to-gray-800 p-6 flex flex-col items-center justify-center gap-4 group hover:from-gray-600 hover:to-gray-700 transition-all duration-200"
//           whileHover={{ scale: 1.02 }}
//           whileTap={{ scale: 0.98 }}
//           style={{ scrollSnapAlign: 'center' }} 
//         >
//           <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center">
//             <Plus className="w-6 h-6 text-white" />
//           </div>
//           <span className="text-sm font-medium text-gray-300 group-hover:text-white transition-colors duration-200">
//             Создать плейлист
//           </span>
//         </motion.button>

//         {playlists.slice().reverse().map((playlist) => (
//           <Link
//             href={{
//               pathname: `/playlist/${playlist.playlist_id}`,
//               query: {
//                 ownerId: playlist.owner_id,
//                 accessKey: playlist.access_key,
//                 title: playlist.title,
//                 description: playlist.description
//               }
//             }}
//             key={playlist.playlist_id}
//           >
//             <motion.div
//               className="flex-none w-32 sm:w-40 h-40 aspect-square rounded-xl bg-gradient-to-br from-gray-700 to-gray-800 p-6 flex flex-col items-center justify-center hover:from-gray-600 hover:to-gray-700 transition-all duration-200 group cursor-pointer"
//               whileHover={{ scale: 1.02 }}
//               whileTap={{ scale: 0.98 }}
//               style={{ scrollSnapAlign: 'center' }} 
//             >
//               <div className="w-12 h-12 rounded-full bg-gray-600 flex items-center justify-center mb-4">
//                 <Music2 className="w-6 h-6 text-gray-300" />
//               </div>
//               <h3 className="text-sm font-medium text-center text-gray-300 group-hover:text-white transition-colors duration-200 line-clamp-2">
//                 {playlist.title}
//               </h3>
//               <p className="text-xs text-gray-400 mt-2">
//                 {playlist.count} треков
//               </p>
//             </motion.div>
//           </Link>
//         ))}
//       </div>
//     </div>
//   );
// })

// export default PlaylistList;


import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Music2, Plus, X } from 'lucide-react';
import { Playlist } from '@/types/index';
import { fetchUserPlaylists, createPlaylist } from '@/lib/api';
import React from 'react';


interface PlaylistListProps {
  onPlaylistSelect: (playlist: Playlist) => void
}
const PlaylistList = React.memo(({ onPlaylistSelect }: PlaylistListProps) => {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [newPlaylistTitle, setNewPlaylistTitle] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const getPlaylists = async () => {
      try {
        const userId = Number(localStorage.getItem('user_id'));
        if (!userId) return;
        
        const data = await fetchUserPlaylists(userId);
        if (Array.isArray(data.playlists)) {
          setPlaylists(data.playlists);
        } else {
          setError('Invalid data format');
        }
      } catch (error) {
        setError('Failed to fetch playlists');
      }
    };

    getPlaylists();
  }, []);

  const handleCreatePlaylist = async () => {
    if (!newPlaylistTitle.trim()) return;
    
    try {
      const userId = Number(localStorage.getItem('user_id'));
      const response = await createPlaylist(userId, newPlaylistTitle);
      
      const newPlaylist: Playlist = {
        title: newPlaylistTitle,
        description: '',
        photo: '',
        count: 0,
        owner_id: userId,
        playlist_id: response.playlist_id,
        access_key: '',
      };
      
      setPlaylists((prev) => [newPlaylist, ...prev]);
      setNewPlaylistTitle('');
      setIsModalOpen(false);
    } catch (error) {
      setError('Failed to create playlist');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleCreatePlaylist();
    }
  };

  return (
    <div className="relative">
      {/* Create Playlist Modal */}
      {isModalOpen && (
        <motion.div 
          className="fixed inset-0 flex items-center justify-center z-50 px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
            onClick={() => setIsModalOpen(false)} 
          />
          <motion.div 
            className="relative bg-gray-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
          >
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-white">
                  Создать новый плейлист
                </h2>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              
              <input
                type="text"
                value={newPlaylistTitle}
                onChange={(e) => setNewPlaylistTitle(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Название плейлиста"
                autoFocus
                className="w-full px-4 py-3 rounded-lg bg-gray-700 border border-gray-600 text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 transition-colors duration-200"
              />
              
              <div className="flex gap-3 mt-6">
                <button
                  onClick={handleCreatePlaylist}
                  className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={!newPlaylistTitle.trim()}
                >
                  Создать
                </button>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors duration-200"
                >
                  Отмена
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 mb-6">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      <div 
        className="flex overflow-x-auto gap-4 scrollbar-hide py-4" 
        style={{ scrollSnapType: 'x mandatory' }} 
      >
        <motion.button
          onClick={() => setIsModalOpen(true)}
          className="flex-none w-32 sm:w-40 aspect-square rounded-xl bg-gradient-to-br from-gray-700 to-gray-800 p-6 flex flex-col items-center justify-center gap-4 group hover:from-gray-600 hover:to-gray-700 transition-all duration-200"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          style={{ scrollSnapAlign: 'center' }} 
        >
          <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center">
            <Plus className="w-6 h-6 text-white" />
          </div>
          <span className="text-sm font-medium text-gray-300 group-hover:text-white transition-colors duration-200">
            Создать плейлист
          </span>
        </motion.button>

        {playlists.slice().reverse().map((playlist) => (
          <motion.div
            key={playlist.playlist_id}
            onClick={() => onPlaylistSelect(playlist)}
            className="flex-none w-32 sm:w-40 h-40 aspect-square rounded-xl bg-gradient-to-br from-gray-700 to-gray-800 p-6 flex flex-col items-center justify-center hover:from-gray-600 hover:to-gray-700 transition-all duration-200 group cursor-pointer"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            style={{ scrollSnapAlign: 'center' }} 
          >
            <div className="w-12 h-12 rounded-full bg-gray-600 flex items-center justify-center mb-4">
              <Music2 className="w-6 h-6 text-gray-300" />
            </div>
            <h3 className="text-sm font-medium text-center text-gray-300 group-hover:text-white transition-colors duration-200 line-clamp-2">
              {playlist.title}
            </h3>
            <p className="text-xs text-gray-400 mt-2">
              {playlist.count} треков
            </p>
          </motion.div>
        ))}
      </div>
    </div>
  );
});

export default PlaylistList;