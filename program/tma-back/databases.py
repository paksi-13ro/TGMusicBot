from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.errors import ConnectionFailure
from fastapi import HTTPException
import os

# Подключение к MongoDB
# TODO: Замените строку подключения на свою MongoDB Atlas строку или локальную MongoDB
client = AsyncIOMotorClient("mongodb+srv://esenerlan06:cOqpmbE2TiApdxNe@cluster0.qiyxh.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0")


# Выбор базы данных и коллекции
database = client[os.getenv("MONGODB_DATABASE", "tgmusic")]
users_collection = database[os.getenv("MONGODB_COLLECTION", "users")]

async def check_connection():
    try:
        print("ping")
        await client.admin.command('ping')
    except ConnectionFailure:
        print("fail")
        raise HTTPException(status_code=500, detail="Cannot connect to MongoDB")