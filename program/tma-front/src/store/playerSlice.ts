import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {Track} from '../types/index'

interface PlayerState {
  tracks: Track[];
  currentTrack: Track | null;
  currentTrackIndex: number;
  isPlaying: boolean;
  currentTime: number; 
  isShuffling: boolean;
  source: string | null;
  sourceTracks: {
    favorites: Track[];
    vk: Track[];
    playlist: Track[];
    search: Track[];
    popular: Track[]
  }
}

const initialState: PlayerState = {
  tracks: [],
  currentTrack: null,
  currentTrackIndex: 0,
  isPlaying: false,
  currentTime: 0,
  isShuffling: false, 
  source: null as 'favorites' | 'vk' | 'playlist' | 'search' | 'popular' | null,
  sourceTracks: {
    favorites: [],
    vk: [],
    playlist: [],
    search: [],
    popular: []
  }
};

const playerSlice = createSlice({
  name: 'player',
  initialState,
  reducers: {
    setTracks(state, action: PayloadAction<Track[]>) {
      state.tracks = action.payload;
      
      if (state.source) {
        state.sourceTracks[state.source as keyof typeof state.sourceTracks] = action.payload;
      }
    },
    setSourceTracks(state, action: PayloadAction<{source: 'favorites' | 'vk' | 'playlist' | 'search' | 'popular', tracks: Track[]}>) {
      state.sourceTracks[action.payload.source] = action.payload.tracks;
    },
    setSource(state, action: PayloadAction<string>) {
      state.source = action.payload;
      
      if (state.sourceTracks[action.payload as keyof typeof state.sourceTracks].length > 0) {
        state.tracks = state.sourceTracks[action.payload as keyof typeof state.sourceTracks];
      }
      
      localStorage.setItem('playerSource', action.payload);
    },
    playTrack(state, action: PayloadAction<Track>) {
      state.currentTrack = action.payload;
      state.source = action.payload.source;
      
      if (state.sourceTracks[action.payload.source as keyof typeof state.sourceTracks].length > 0) {
        state.tracks = state.sourceTracks[action.payload.source as keyof typeof state.sourceTracks];
      }
      
      state.currentTrackIndex = state.tracks.findIndex(
        track => track.track_id === action.payload.track_id
      );
      if (state.currentTrackIndex === -1) state.currentTrackIndex = 0;
      
      state.isPlaying = true;
      state.currentTime = 0; 
      localStorage.setItem('currentTrack', JSON.stringify(action.payload));
      localStorage.setItem('isPlaying', 'true');
      localStorage.setItem('currentTime', '0'); 
      localStorage.setItem('playerSource', action.payload.source);
    },
    pauseTrack(state) {
      state.isPlaying = false;
      localStorage.setItem('isPlaying', 'false');
    },
    setCurrentTime(state, action: PayloadAction<number>) {
      state.currentTime = action.payload; 
      localStorage.setItem('currentTime', action.payload.toString()); 
    },
    restorePlayerState(state) {
      const savedTrack = localStorage.getItem('currentTrack');
      const savedIsPlaying = localStorage.getItem('isPlaying');
      const savedTime = localStorage.getItem('currentTime');
      const savedSource = localStorage.getItem('playerSource');
      
      if (savedTrack) {
        state.currentTrack = JSON.parse(savedTrack);
      }
      if (savedIsPlaying) {
        state.isPlaying = savedIsPlaying === 'true';
      }
      if (savedTime) {
        state.currentTime = parseFloat(savedTime); 
      }
      if (savedSource) {
        state.source = savedSource;
      }
    },
    togglePlay(state) {
      state.isPlaying = !state.isPlaying;
      localStorage.setItem('isPlaying', state.isPlaying.toString()); 
    },
    stopTrack(state) {
      state.currentTrack = null;
      state.isPlaying = false;
      state.currentTime = 0;
      localStorage.removeItem('currentTrack'); 
      localStorage.setItem('isPlaying', 'false');
      localStorage.removeItem('currentTime'); 
    },
    setCurrentTrackIndex(state, action: PayloadAction<number>) {
      state.currentTrackIndex = action.payload;
      state.currentTrack = state.tracks[action.payload] || null; 
    },
    nextTrack(state) {
      if (state.tracks.length === 0) return;

      if (state.isShuffling) {
        let randomIndex;
        do {
          randomIndex = Math.floor(Math.random() * state.tracks.length);
        } while (state.tracks.length > 1 && randomIndex === state.currentTrackIndex);
        
        state.currentTrackIndex = randomIndex; 
      // } if (state.source === 'vk') {
      //     state.currentTrackIndex = (state.currentTrackIndex + 1 + state.tracks.length) % state.tracks.length;
      } else {
        state.currentTrackIndex = (state.currentTrackIndex - 1 + state.tracks.length) % state.tracks.length;
      }
      
      state.currentTrack = state.tracks[state.currentTrackIndex] || null; 
      if (state.currentTrack) {
        // Ensure the track has the correct source
        state.currentTrack.source = state.source as 'favorites' | 'vk' | 'playlist' | 'search' | 'popular';
        localStorage.setItem('currentTrack', JSON.stringify(state.currentTrack));
      }
      state.currentTime = 0;
    },
    toggleShuffle(state) {
      state.isShuffling = !state.isShuffling; 
    },
    previousTrack(state) {
      if (state.tracks.length === 0) return;
      
      state.currentTrackIndex = (state.currentTrackIndex + 1) % state.tracks.length;
      state.currentTrack = state.tracks[state.currentTrackIndex] || null; 
      if (state.currentTrack) {
        // Ensure the track has the correct source
        state.currentTrack.source = state.source as 'favorites' | 'vk' | 'playlist' | 'search' | 'popular';
        localStorage.setItem('currentTrack', JSON.stringify(state.currentTrack));
      }
      state.currentTime = 0;
    }
  },
});

export const { 
  setTracks, 
  setSourceTracks,
  setSource, 
  playTrack, 
  pauseTrack, 
  restorePlayerState, 
  togglePlay, 
  stopTrack, 
  setCurrentTime, 
  setCurrentTrackIndex, 
  nextTrack, 
  previousTrack, 
  toggleShuffle 
} = playerSlice.actions;

export default playerSlice.reducer;