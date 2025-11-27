
  
  export interface Track {
    title: string
    artist: string
    duration: string
    url?: string
    track_id: string
    owner_id: string
    source: 'favorites' | 'vk' | 'playlist' | 'search' | 'popular';
  }
  
  export interface TrackSearchResponse {
    tracks: Track[]
  }

  export interface Playlist {
    title: string;
    description: string;
    photo: string;
    count: number;
    owner_id: number;
    playlist_id: number;
    access_key: string;
  }
  
  export interface PlaylistSearchResponse {
    playlists: Playlist[];
  }
  
  export interface UserResponse {
    success: boolean;
    message: string;
    data: User;
  }
  
  export interface User {
    user_id: number;
    fav_tracks: Track[];
    playlists: Playlist[];
  }
  
export interface PlayerProps {
  activeTab: 'favorites' | 'vk' | 'playlist' | 'search' | 'popular';
  vkTracks: Track[];
}