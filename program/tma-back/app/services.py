import logging
import os
import redis
from redis import asyncio as aioredis
import aiohttp
import json
import asyncio
from datetime import datetime, timedelta
import httpx
from app.schemas import Track, VkUser, VkAuthResponse
from vkpymusic import ServiceAsync, TokenReceiverAsync
import asyncio
from fastapi import HTTPException, status, BackgroundTasks, Depends
from functools import wraps
from aiogram.utils.keyboard import InlineKeyboardBuilder
from cryptography.fernet import Fernet
from app.states import AuthStates
import base64
from databases import users_collection

# Настройка логирования
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Получение токена Telegram бота из переменных окружения
BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")

# Проверка наличия токена бота
if not BOT_TOKEN:
    logger.warning("TELEGRAM_BOT_TOKEN не установлен в переменных окружения")

# Получение ключа шифрования Fernet из переменных окружения или генерация нового
FERNET_KEY = os.getenv('FERNET_KEY', base64.urlsafe_b64encode(os.urandom(32)).decode())

cipher_suite = Fernet(FERNET_KEY)

# Конфигурация Redis
REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")
REDIS_EXPIRE = int(os.getenv("REDIS_EXPIRE", 600))  # 10 минут

# Инициализация Redis клиента
redis_client = aioredis.from_url(REDIS_URL, decode_responses=True)

# Инициализация клиента Telegram
telegram_client = httpx.AsyncClient(
    base_url=f"https://api.telegram.org/bot{BOT_TOKEN}",
    timeout=httpx.Timeout(15.0)
) if BOT_TOKEN else None

async def send_vk_auth_link(chat_id: int) -> dict:
    """
    Отправка ссылки для авторизации через VK пользователю в Telegram
    """
    # Получаем ID VK приложения из переменных окружения
    vk_app_id = os.getenv('VK_APP_ID', 'YOUR_VK_APP_ID')
    vk_redirect_uri = os.getenv('VK_REDIRECT_URI', 'https://oauth.vk.com/blank.html')
    
    auth_url = (
        f"https://oauth.vk.com/authorize?"
        f"client_id={vk_app_id}&"
        f"scope=audio,offline&"
        f"redirect_uri={vk_redirect_uri}&"
        f"display=page&"
        f"response_type=token&"
        f"v=5.131&"
        f"state=user_{chat_id}"
    )

    keyboard = {
        "inline_keyboard": [[
            {
                "text": "Войти через VK",
                "web_app": {"url": auth_url}
            }
        ]]
    }

    payload = {
        "chat_id": chat_id,
        "text": "Нажмите для авторизации через VK:",
        "reply_markup": json.dumps(keyboard),
        "parse_mode": "Markdown"
    }

    # Проверка наличия клиента Telegram
    if not telegram_client:
        return {"status": "error", "message": "Telegram bot token not configured"}

    try:
        response = await telegram_client.post("/sendMessage", json=payload)
        response.raise_for_status()
        return {"status": "success", "message": "Auth button sent"}
    except Exception as e:
        logger.error(f"Ошибка отправки сообщения в Telegram: {str(e)}")
        return {"status": "error", "message": str(e)}


def get_auth_keyboard():
    """
    Получение клавиатуры для авторизации
    """
    builder = InlineKeyboardBuilder()
    vk_app_id = os.getenv('VK_APP_ID', 'YOUR_VK_APP_ID')
    builder.button(
        text="🔑 Авторизоваться через VK",
        url=f"https://oauth.vk.com/authorize?client_id={vk_app_id}&display=page&redirect_uri=https://oauth.vk.com/blank.html&scope=audio&response_type=token&v=5.131"
    )
    return builder.as_markup()


async def save_vk_token(user_id: int, token: str, expires_in: int = 0):
    """
    Сохранение токена VK в базе данных
    """
    logger.info(f"Попытка сохранения токена для пользователя {user_id}")
    try:
        token_data = {
            "token": token,
            "expires_at": datetime.now() + timedelta(seconds=expires_in) if expires_in else None,
            "last_auth": datetime.now()
        }
        logger.info(f"Данные токена для сохранения: {token_data}")
        result = await users_collection.update_one(
            {"user_id": user_id},
            {"$set": {"vk_auth": token_data}},
            upsert=True
        )
        logger.info(f"Результат MongoDB: {result.raw_result}")
        if result.modified_count or result.upserted_id:
            return True
        return False
        
    except Exception as e:
        logger.error(f"Ошибка сохранения токена VK: {str(e)}")
        return False

async def notify_app_about_auth(user_id: int):
    """
    Уведомление приложения об успешной авторизации
    """
    # Здесь может быть WebSocket или HTTP запрос к вашему API
    pass

async def get_vk_token(user_id: int) -> str | None:
    """
    Получение и расшифровка токена VK
    """
    user = await users_collection.find_one({"user_id": user_id})
    if user and 'vk_token' in user:
        return cipher_suite.decrypt(user['vk_token'].encode()).decode()
    return None


async def validate_vk_token(token: str) -> bool:
    """
    Проверка валидности токена VK
    """
    async with httpx.AsyncClient() as client:
        try:
            response = await client.get(
                "https://api.vk.com/method/users.get",
                params={"access_token": token, "v": "5.131"},
                timeout=5.0
            )
            return "error" not in response.json()
        except Exception:
            return False

async def _send_track(track: Track, chat_id: int) -> dict:
    """
    Отправка трека пользователю в Telegram
    """
    try:
        cache_key = f"telegram:{track.url}"
    
        # Проверяем кеш
        if cached := await redis_client.get(cache_key):
            return json.loads(cached)
    
        # Формируем данные для отправки
        caption = f"🎶 <b>{track.title}</b>\n🎤 Исполнитель: <i>{track.artist}</i>"
        payload = {
            "chat_id": chat_id,
            "audio": track.url,
            "caption": caption,
            "title": track.title,
            "performer": track.artist,
            "parse_mode": "HTML"
        }
    
        # Отправляем запрос
        if not telegram_client:
            return {"status": "error", "message": "Telegram bot not configured"}
        
        response = await telegram_client.post("/sendAudio", data=payload)
        response.raise_for_status()
        result = {"status": "success", "message": "Audio sent successfully."}
        # Сохраняем в кеш на 1 час
        await redis_client.setex(cache_key, 3600, json.dumps(result))
        return result
    except httpx.HTTPStatusError as e:
        error_msg = f"Telegram API error: {e.response.status_code} - {e.response.text}"
        logger.error(error_msg)
        return {"status": "error", "message": error_msg}
    except Exception as e:
        error_msg = f"Unexpected error: {str(e)}"
        logger.error(error_msg)
        return {"status": "error", "message": error_msg}

async def send_track_via_telegram(
    track: Track, 
    chat_id: int,
    background_tasks: BackgroundTasks
) -> dict:
    """
    Публичная функция для добавления в фоновые задачи
    """
    if background_tasks:
        background_tasks.add_task(_send_track, track, chat_id)
        return {"status": "processing", "message": "Track is being sent in background"}
    else:
        # Если нет объекта background_tasks, отправляем сразу
        return await _send_track(track, chat_id)

def cache_vk_response(ttl=300):
    """
    Декоратор для кэширования ответов VK API
    """
    def decorator(func):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            cache_key = f"vk:{func.__name__}:{str(kwargs)}"
            if cached := await redis_client.get(cache_key):
                return json.loads(cached)
            
            result = await func(*args, **kwargs)
            await redis_client.setex(cache_key, ttl, json.dumps(result))
            return result
        return wrapper
    return decorator


class RedisClient:
    """
    Класс для работы с Redis
    """
    _instance = None
    
    @classmethod
    def get_instance(cls):
        if cls._instance is None:
            cls._instance = redis.Redis.from_url(REDIS_URL, decode_responses=True)
        return cls._instance

async def get_redis():
    """
    Получение экземпляра Redis
    """
    return RedisClient.get_instance()

async def authenticate_user(login: str, password: str, two_fa: bool = False, code: str = None) -> VkAuthResponse:
    """
    Улучшенная авторизация с поддержкой 2FA и валидацией
    Возвращает VkAuthResponse вместо словаря
    """
    # Получаем параметры VK приложения из переменных окружения
    vk_app_id = os.getenv('VK_APP_ID', 'YOUR_VK_APP_ID')
    vk_app_secret = os.getenv('VK_APP_SECRET', 'YOUR_VK_APP_SECRET')
    
    params = {
        'grant_type': 'password',
        'client_id': vk_app_id,
        'client_secret': vk_app_secret,
        'username': login,
        'password': password,
        'v': '5.131',
        '2fa_supported': 1,
        'force_sms': 1 if two_fa else 0,
        'code': code if two_fa else None
    }

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                'https://oauth.vk.com/token',
                params={k: v for k, v in params.items() if v is not None},
                timeout=10.0
            )
            data = response.json()

            if 'validation_sid' in data:
                key = f"vk_auth:{login}"
                value = {'sid': data['validation_sid'], 'password': password}
                await redis_client.setex(key, REDIS_EXPIRE, json.dumps(value))
                return VkAuthResponse(
                    status="2fa_required",
                    error=None,
                    access_token=None,
                    user_id=None
                )

            if 'access_token' in data:
                if await validate_vk_token(data['access_token']):
                    return VkAuthResponse(
                        status="authenticated",
                        access_token=data['access_token'],
                        user_id=data.get('user_id'),
                        error=None
                    )
                return VkAuthResponse(
                    status="error",
                    error="Token validation failed",
                    access_token=None,
                    user_id=None
                )

            return VkAuthResponse(
                status="error",
                error=data.get('error_description', 'Unknown error'),
                access_token=None,
                user_id=None
            )

    except Exception as e:
        logger.error(f"Ошибка авторизации VK: {str(e)}")
        return VkAuthResponse(
            status="error",
            error=str(e),
            access_token=None,
            user_id=None
        )

#async def authenticate_user(login: str, password: str, two_fa: bool = False, code: str = None):
#    async with aiohttp.ClientSession() as session:
#        params = {
#            'grant_type': 'password',
#            'client_id': '6146827',
#            'client_secret': 'qVxWRF1CwHERuIrKBnqe',
#            'username': login,
#            'password': password,
#            'v': '5.130',
#            '2fa_supported': '1',
#            'force_sms': '1' if two_fa else '0',
#            'code': code if two_fa else None
#        }
#        async with session.get('https://oauth.vk.com/token', params=params) as response:
#            response_data = await response.json()
#            
#            if 'validation_sid' in response_data:
#                # Сохраняем в Redis вместо глобального словаря
#                key = f"vk_auth:{login}"
#                value = {
#                    'sid': response_data['validation_sid'],
#                    'password': password
#                }
#                await redis_client.setex(key, REDIS_EXPIRE, json.dumps(value))
#                return {
#                    "status": "2fa_required",
#                    "sid": response_data['validation_sid']
#                }
#
#            if 'access_token' in response_data:
#                return {
#                    "status": "authenticated",
#                    "access_token": response_data['access_token']
#                }
#
#            # Логируем ошибку для диагностики
#            error_msg = response_data.get('error', 'Unknown error')
#            error_description = response_data.get('error_description', 'No description')
#            raise HTTPException(
#                status_code=400,
#                detail=f"VK authentication failed: {error_msg} - {error_description}"
#            )


