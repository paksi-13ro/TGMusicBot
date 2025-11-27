from pydantic import BaseModel
from typing import List, Union, Optional
from bson import ObjectId


class Track(BaseModel):
    title: str
    artist: str
    duration: str
    url: str
    track_id: str
    owner_id: str

class TrackSearchResponse(BaseModel):
    tracks: List[Track]

class Playlist(BaseModel):
    title: str
    description: str
    photo: str
    count: int
    owner_id: int
    playlist_id: int
    access_key: str
    tracks: List[Track] = []

class CreatePlaylistRequest(BaseModel):
    title: str


class User(BaseModel):
    user_id: int
    fav_tracks: List[Track] =[]
    playlists: List[Playlist]=[]
class AddAudioToPlaylistRequest(BaseModel):
    playlist_id: int
    track: Track

class UserResponse(BaseModel):
    success: bool
    message: str
    data: User
    



class DeleteAudioFromPlaylistRequest(BaseModel):
    playlist_id: int
    audio_ids: str
    owner_id:str

class DeletePlaylist(BaseModel):
    playlist_id: int



class TrackWithUser(BaseModel):
    title: str
    artist: str
    duration: int
    url: str
    userId: int


class VkUser(BaseModel):
    login: str
    password: str

class VkCode(BaseModel):
    login: str
    code: str

class AuthRequest(BaseModel):
    chat_id: int
    message: str | None = None

class VkAuthResponse(BaseModel):
    status: str
    access_token: Optional[str] = None
    user_id: Optional[int] = None
    error: Optional[str] = None

class VkAuthRequest(BaseModel):
    login: str
    password: str
    code: Optional[str] = None
