from fastapi import FastAPI, APIRouter, Request
from app.api import endpoints
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
from app.bot_handlers import dp, bot, main
from databases import users_collection
import os
import asyncio
import logging

# Настройка логирования
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Создание экземпляра FastAPI приложения
app = FastAPI(title="TMA Back", description="Backend for Telegram Music App", version="1.0.0")
#"https://tgmusic.pro", "https://www.tgmusic.pro", "https://tg-music-5b7ea.web.app"

# Настройка CORS для разрешения запросов с фронтенда
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_router = APIRouter()

# Тестовый эндпоинт
@api_router.get("/test")
async def test_endpoint():
    """
    Тестовый эндпоинт для проверки работы API
    """
    return {"message": "API работает!"}

# Добавляем роутер с префиксом /api
app.include_router(endpoints.router, prefix="/api")

#async def create_indexes():
#    await users_collection.create_index("user_id")
#    await users_collection.create_index("playlists.playlist_id")
#    await users_collection.create_index("fav_tracks.track_id")

# Создание индексов в MongoDB
async def create_indexes():
    """
    Создание индексов в MongoDB для оптимизации запросов
    """
    existing_indexes = await users_collection.index_information()
    if "user_id_1" not in existing_indexes:
        await users_collection.create_index("user_id", unique=True)
        logger.info("Создан уникальный индекс для user_id")
    elif not existing_indexes["user_id_1"].get("unique", False):
        # Если индекс есть, но без unique, пересоздаем
        await users_collection.drop_index("user_id_1")
        await users_collection.create_index("user_id", unique=True)
        logger.info("Пересоздан уникальный индекс для user_id")
# Обработчик события запуска приложения
@app.on_event("startup")
async def startup_event():
    """
    Действия при запуске приложения
    """
    await create_indexes()
    logger.info("Индексы MongoDB созданы")
@app.get("/")
async def health_check():
    return {
        "status": "running",
        "service": "tma-back",
        "time": datetime.now().isoformat()
    }

# Обработчик события запуска приложения (запуск Telegram бота)
@app.on_event("startup")
async def startup_bot():
    """
    Запуск Telegram бота в фоновом режиме
    """
    # Создаем фоновую задачу для запуска бота
    asyncio.create_task(main())
    logger.info("Telegram бот запущен!")

app.include_router(endpoints.router,prefix="/api")
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
