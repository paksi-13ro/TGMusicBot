from fastapi import APIRouter, Depends, HTTPException, status, Query, WebSocket, WebSocketDisconnect
from app.schemas import User, UserResponse, TrackSearchResponse, Playlist, CreatePlaylistRequest, AddAudioToPlaylistRequest, DeleteAudioFromPlaylistRequest, DeletePlaylist, Track, TrackWithUser, AuthRequest
from databases import users_collection
import httpx
import os
from dotenv import load_dotenv
import secrets
from bson import ObjectId
from app.services import send_track_via_telegram, authenticate_user, send_vk_auth_link
import logging
from typing import Optional
from datetime import datetime

# Загрузка переменных окружения
load_dotenv()

# Настройка логирования
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Создание роутера
router = APIRouter()

# Инициализация HTTP клиента
client = httpx.AsyncClient()

# Получение токена VK API из переменных окружения
token = os.getenv("TOKEN")

logger.info(f"MongoDB collection: {users_collection}")

@router.get("/test-mongo")
async def test_mongo():
    """
    Тестовое подключение к MongoDB
    """
    try:
        # Попробуйте вставить тестовые данные
        test_data = {"user_id": 999999, "test": "OK"}
        await users_collection.insert_one(test_data)
        return {"status": "success"}
    except Exception as e:
        return {"status": "error", "message": str(e)}

@router.post("/users/", response_model=UserResponse)
async def create_user(user: User):
    """
    Создание нового пользователя
    """
    existing_user = await users_collection.find_one({"user_id": user.user_id})
    if existing_user:
        return UserResponse(
            success=True,
            message="user already exists",
            data=User(user_id=user.user_id)
        )

    await users_collection.insert_one(user.dict())

    return UserResponse(
        success=True,
        message="user successfully created",
        data=user
    )

@router.get("/users/{user_id}", response_model=User)
async def get_user_favorites(user_id: int):
    """
    Получение избранных треков пользователя
    """
    user = await users_collection.find_one({"user_id": user_id},
                    projection={"_id": 0, "fav_tracks": 1})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    fav_tracks = [Track(**track) for track in user.get("fav_tracks", [])]

    response = User(
        user_id=user_id,
        fav_tracks=fav_tracks,
        playlists=[]
    )

    return response

@router.get("/users/{user_id}/get-playlists", response_model=User)
async def get_user_playlists(user_id: int):
    """
    Получение плейлистов пользователя
    """
    user = await users_collection.find_one({"user_id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    playlists = [Playlist(**pl) for pl in user.get("playlists", [])]

    response = User(
        user_id=user_id,
        fav_tracks=[],
        playlists=playlists
    )

    return response

@router.post("/users/{user_id}/favorites", response_model=User)
async def update_favorites(user_id: int, track: Track):
    """
    Добавление трека в избранное пользователя
    """
    result = await users_collection.update_one(
        {"user_id": user_id},
        {"$addToSet": {"fav_tracks": track.dict()}}
    )

    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")

    updated_user = await users_collection.find_one({"user_id": user_id})

    if updated_user:
        return User(
            user_id=updated_user["user_id"],
            fav_tracks=[Track(**t) for t in updated_user.get("fav_tracks", [])],
            playlists=updated_user.get("playlists", [])
        )
    else:
        raise HTTPException(status_code=404, detail="User not found")

@router.post("/users/{user_id}/playlists", response_model=User)
async def create_playlist(user_id: int, playlist_request: CreatePlaylistRequest):
    """
    Создание нового плейлиста для пользователя
    """
    user = await users_collection.find_one({"user_id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if "playlists" in user:
        existing_playlist_ids = [pl["playlist_id"] for pl in user["playlists"]]
        playlist_id = max(existing_playlist_ids) + 1 if existing_playlist_ids else 1
    else:
        playlist_id = 1

    access_key = secrets.token_urlsafe(16)

    new_playlist = Playlist(
        title=playlist_request.title,
        description="",
        photo="",
        count=0,
        owner_id=user_id,
        playlist_id=playlist_id,
        access_key=access_key,
        tracks=[]
    )

    result = await users_collection.update_one(
        {"user_id": user_id},
        {"$addToSet": {"playlists": new_playlist.dict()}}
    )

    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="User not found")

    updated_user = await users_collection.find_one({"user_id": user_id})

    if not updated_user:
        raise HTTPException(status_code=404, detail="User not found")

    return User(
        user_id=updated_user["user_id"],
        fav_tracks=[Track(**track) for track in updated_user.get("fav_tracks", [])],
        playlists=[Playlist(**pl) for pl in updated_user.get("playlists", [])]
    )

@router.get("/popular", response_model=TrackSearchResponse)
async def get_user_tracks():
    """
    Получение списка популярных треков
    """
    headers = {
        "User-Agent": "KateMobileAndroid/56 lite-460 (Android 4.4.2; SDK 19; x86; unknown Android SDK built for x86; en)"
    }

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                "https://api.vk.com/method/audio.getPopular",
                params={
                    "access_token": token,
                    "count": 200,
                    "v": "5.131"
                },
                headers=headers
            )

            response.raise_for_status()
            data = response.json()
    except httpx.RequestError as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Request error: {e}")
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=e.response.status_code, detail=f"HTTP error: {e}")

    tracks = data.get('response', [])
    if not tracks:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No tracks found")
    return {
        "tracks": [
            {
                 "title": track.get('title', 'Без названия'),
                 "artist": track.get('artist', 'Неизвестный исполнитель'),
                 "duration": f"{track['duration'] // 60} min {track['duration'] % 60} sec",
                 "url": track.get('url', ''),
                 "track_id": str(track['id']),
                 "owner_id": str(track['owner_id'])
            }
            for track in tracks
        ]
    }

@router.get("/search-track", response_model=TrackSearchResponse)
async def search_track(query: str):
    """
    Поиск треков по запросу
    """
    headers = {
        "User-Agent": "KateMobileAndroid/56 lite-460 (Android 4.4.2; SDK 19; x86; unknown Android SDK built for x86; en)"
    }

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                "https://api.vk.com/method/audio.search",
                params={
                    "access_token": token,
                    "q": query,
                    "count": 15,
                    "v": "5.131"
                },
                headers=headers
            )
            response.raise_for_status()
            data = response.json()
    except httpx.RequestError as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Request error: {e}")
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=e.response.status_code, detail=f"HTTP error: {e}")

    tracks = data.get('response', {}).get('items', [])
    if not tracks:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No tracks found")

    return {
        "tracks": [
            {
                "title": track.get('title', 'Без названия'),
                "artist": track.get('artist', 'Неизвестный исполнитель'),
                "duration": f"{track['duration'] // 60} min {track['duration'] % 60} sec",
                "url": track.get('url', ''),
                "track_id": str(track['id']),
                "owner_id": str(track['owner_id'])
            }
            for track in tracks
        ]
    }

@router.post("/users/{user_id}/add-audio-to-playlist", response_model=User)
async def add_audio_to_playlist(user_id: int, request: AddAudioToPlaylistRequest):
    """
    Добавление аудио в плейлист пользователя
    """
    user = await users_collection.find_one({"user_id": user_id})

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    playlist = next((pl for pl in user.get("playlists", []) if pl["playlist_id"] == request.playlist_id), None)

    if not playlist:
        raise HTTPException(status_code=404, detail="Playlist not found")

    if "tracks" not in playlist:
        playlist["tracks"] = []

    if any(t["track_id"] == request.track.track_id for t in playlist["tracks"]):
        raise HTTPException(status_code=400, detail="Track already in playlist")

    playlist["tracks"].append(request.track.dict())
    playlist["count"] = len(playlist["tracks"])

    result = await users_collection.update_one(
        {"user_id": user["user_id"], "playlists.playlist_id": request.playlist_id},
        {
            "$set": {
                "playlists.$.tracks": playlist["tracks"],
                "playlists.$.count": playlist["count"]
            }
        }
    )

    if result.modified_count == 0:
        raise HTTPException(status_code=500, detail="Failed to add track to playlist")

    updated_user = await users_collection.find_one({"user_id": user["user_id"]})

    return User(
        user_id=updated_user["user_id"],
        fav_tracks=updated_user.get("fav_tracks", []),
        playlists=[Playlist(**pl) for pl in updated_user.get("playlists", [])]
    )

@router.get("/users/{user_id}/playlists/{playlist_id}/tracks", response_model=TrackSearchResponse)
async def get_playlist_tracks(user_id: int, playlist_id: int):
    """
    Получение треков из плейлиста пользователя
    """
    user = await users_collection.find_one({"user_id": user_id})

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    playlist = next((pl for pl in user.get("playlists", []) if pl["playlist_id"] == playlist_id), None)

    if not playlist:
        raise HTTPException(status_code=404, detail="Playlist not found")

    tracks = playlist.get("tracks", [])

    return TrackSearchResponse(tracks=[Track(**track) for track in tracks])

@router.delete("/users/{user_id}/playlists/{playlist_id}", response_model=User)
async def delete_playlist(user_id: int, playlist_id: int):
    """
    Удаление плейлиста пользователя
    """
    user = await users_collection.find_one({"user_id": user_id})

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    playlists = user.get("playlists", [])
    playlist_to_delete = next((pl for pl in playlists if pl["playlist_id"] == playlist_id), None)

    if not playlist_to_delete:
        raise HTTPException(status_code=404, detail="Playlist not found")

    updated_playlists = [pl for pl in playlists if pl["playlist_id"] != playlist_id]
    result = await users_collection.update_one(
        {"user_id": user_id},
        {"$set": {"playlists": updated_playlists}}
    )

    if result.modified_count == 0:
        raise HTTPException(status_code=500, detail="Failed to delete playlist")

    updated_user = await users_collection.find_one({"user_id": user_id})

    return User(
        user_id=updated_user["user_id"],
        fav_tracks=[Track(**track) for track in updated_user.get("fav_tracks", [])],
        playlists=[Playlist(**pl) for pl in updated_user.get("playlists", [])]
    )

@router.delete("/users/{user_id}/playlists/{playlist_id}/tracks/{track_id}", response_model=User)
async def delete_track_from_playlist(user_id: int, playlist_id: int, track_id: str):
    """
    Удаление трека из плейлиста пользователя
    """
    user = await users_collection.find_one({"user_id": user_id})

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    playlist = next((pl for pl in user.get("playlists", []) if pl["playlist_id"] == playlist_id), None)

    if not playlist:
        raise HTTPException(status_code=404, detail="Playlist not found")

    updated_tracks = [track for track in playlist.get("tracks", []) if track["track_id"] != track_id]

    if len(updated_tracks) == len(playlist.get("tracks", [])):
        raise HTTPException(status_code=404, detail="Track not found in playlist")

    playlist["tracks"] = updated_tracks
    playlist["count"] = len(updated_tracks)

    result = await users_collection.update_one(
        {"user_id": user_id, "playlists.playlist_id": playlist_id},
        {"$set": {
            "playlists.$.tracks": updated_tracks,
            "playlists.$.count": playlist["count"]
        }}
    )

    if result.modified_count == 0:
        raise HTTPException(status_code=500, detail="Failed to delete track from playlist")

    updated_user = await users_collection.find_one({"user_id": user_id})

    return User(
        user_id=updated_user["user_id"],
        fav_tracks=[Track(**track) for track in updated_user.get("fav_tracks", [])],
        playlists=[Playlist(**pl) for pl in updated_user.get("playlists", [])]
    )

@router.delete("/users/{user_id}/favorites/{track_id}", response_model=User)
async def delete_track_from_favorites(user_id: int, track_id: str):
    """
    Удаление трека из избранного пользователя
    """
    user = await users_collection.find_one({"user_id": user_id})

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    updated_fav_tracks = [track for track in user.get("fav_tracks", []) if track["track_id"] != track_id]

    if len(updated_fav_tracks) == len(user.get("fav_tracks", [])):
        raise HTTPException(status_code=404, detail="Track not found in favorites")

    result = await users_collection.update_one(
        {"user_id": user_id},
        {"$set": {"fav_tracks": updated_fav_tracks}}
    )

    if result.modified_count == 0:
        raise HTTPException(status_code=500, detail="Failed to delete track from favorites")

    updated_user = await users_collection.find_one({"user_id": user_id})

    return User(
        user_id=updated_user["user_id"],
        fav_tracks=[Track(**track) for track in updated_user.get("fav_tracks", [])],
        playlists=[Playlist(**pl) for pl in updated_user.get("playlists", [])]
    )

@router.post("/send-track", status_code=status.HTTP_200_OK)
async def send_track_via_bot(track: TrackWithUser):
    """
    Отправка трека пользователю через Telegram бот
    """
    result = await send_track_via_telegram(track, track.userId, None)

    if result["status"] == "error":
        logger.error(f"Ошибка: {result['message']}")
    else:
        logger.info(f"Успех: {result['message']}")

    return result

@router.get("/check-auth/{user_id}")
async def check_auth(user_id: int):
    """
    Проверка статуса авторизации пользователя VK
    """
    logger.info(f"Проверка авторизации для пользователя {user_id}")
    user = await users_collection.find_one({"user_id": user_id})
    if user and user.get("vk_auth") and user["vk_auth"].get("token"):
        logger.info(f"Пользователь {user_id} авторизован")
        return {
            "authenticated": True,
            "token": user["vk_auth"]["token"]
        }

    logger.info(f"Пользователь {user_id} не авторизован")
    return {"authenticated": False}

@router.post("/send-vk-auth-link", response_model=AuthRequest, status_code=status.HTTP_200_OK)
async def send_vk_link(payload: AuthRequest):
    """
    Отправка ссылки авторизации VK пользователю
    """
    chat_id = int(payload.chat_id)
    logger.info(chat_id)
    logger.info(f"Попытка отправки ссылки в чат: {chat_id}")
    result = await send_vk_auth_link(chat_id)

    if result["status"] == "error":
        logger.error(f"Ошибка: {result['message']}")
        raise HTTPException(status_code=500, detail=result["message"])
    return AuthRequest(
        chat_id=str(chat_id),
        message=result["message"]
    )

@router.post("/logout")
async def logout(request_data: dict):
    """
    Выход пользователя из системы
    """
    user_id = request_data.get("user_id")
    if not user_id:
        raise HTTPException(status_code=400, detail="User ID required")

    await users_collection.update_one(
        {"user_id": user_id},
        {"$unset": {"vk_auth": ""}}
    )

    return {"status": "success"}

@router.post("/handle-vk-token")
async def handle_vk_token(token_data: dict):
    """
    Обработка токена авторизации VK
    """
    logger.info(f"Получены данные токена: {token_data}")
    try:
        token = token_data.get("token")
        user_id = token_data.get("user_id")
        expires_in = token_data.get("expires_in", 0)

        if not token or not user_id:
            raise HTTPException(status_code=400, detail="Нет токена или user_id")

        logger.info(f"Попытка сохранения токена для user_id= {user_id}")

        await users_collection.update_one(
            {"user_id": user_id},
            {"$set": {"vk_auth": {
                "token": token,
                "last_auth": datetime.now()
            }}},
            upsert=True
        )

        return {"status": "success", "message": "Token saved successfully"}

    except Exception as e:
        logger.error(f"Ошибка обработки токена: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))