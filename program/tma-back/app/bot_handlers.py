import asyncio
import os
import re
from aiogram import Bot, Dispatcher, types, F
from aiogram.filters import Command
from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo, WebAppData
from aiogram.fsm.context import FSMContext
from aiogram.enums import ParseMode
from app.services import save_vk_token, validate_vk_token
from app.states import AuthStates
import logging

# Настройка логирования
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Получение токена бота из переменных окружения
TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
if not TOKEN:
    raise ValueError("TELEGRAM_BOT_TOKEN не установлен в переменных окружения")

bot = Bot(token=TOKEN)
dp = Dispatcher()


@dp.message(Command("start"))
async def cmd_start(message: types.Message):
    """Обработчик команды /start с меню"""
    await message.answer(
        "🎵 <b>Музыкальный бот</b>\n\n"
        "🔐 Для доступа к функциям сначала авторизуйтесь через VK\n"
        "👉 Войди в приложение, перейди в профиль и нажми авторизоваться\n"
        "👉 Вернись в бот, перейди по ссылке и авторизуйся",
        parse_mode="HTML"
    )

@dp.message(Command("auth"))
async def cmd_auth(message: types.Message):
    print(f"User {message.from_user.id} requested auth")  # Добавьте этот лог
    
    # Получаем параметры VK из переменных окружения
    vk_app_id = os.getenv("VK_APP_ID")
    
    auth_url = (
        "https://oauth.vk.com/authorize?"
        f"client_id={vk_app_id}&"
        "display=mobile&"
        "redirect_uri=https://oauth.vk.com/blank.html&"
        "scope=audio,offline&"
        "response_type=token&"
        "v=5.95&"
        "state=telegram_{user_id}".format(user_id=message.from_user.id)
    )

    print(f"Auth URL: {auth_url}")  # Логируем URL

    keyboard = InlineKeyboardMarkup(
        inline_keyboard=[[
            InlineKeyboardButton(
                text="🔐 Войти через VK",
                web_app=WebAppInfo(url=auth_url)
            )
        ]]
    )

    await message.answer(
        "🔑 <b>Авторизация через VK</b>\n\n"
        "Нажмите кнопку ниже, чтобы войти:",
        reply_markup=keyboard,
        parse_mode="HTML"
    )

@dp.message(F.web_app_data)
async def handle_webapp_data(message: types.Message):
    print(f"📨 Received WebApp data: {message.web_app_data.data}")
    
    try:
        # Извлекаем токен из данных WebApp
        web_app_data = message.web_app_data.data
        
        if "#access_token=" in web_app_data:
            print("✅ Access token found in WebApp data")
            
            # Парсим токен и user_id из URL
            match = re.search(r"access_token=([^&]+)", web_app_data)
            user_match = re.search(r"user_id=(\d+)", web_app_data)
            
            if match and user_match:
                access_token = match.group(1)
                vk_user_id = user_match.group(1)
                
                print(f"Токен: {access_token}")
                print(f"User ID: {vk_user_id}")
                
                # Сохраняем токен в базе данных
                success = await save_vk_token(message.from_user.id, access_token)
                
                if success:
                    await message.answer("✅ Вы успешно авторизовались через VK!")
                else:
                    await message.answer("❌ Ошибка при сохранении данных авторизации")
            else:
                await message.answer("❌ Ошибка при обработке данных авторизации")
        else:
            print("❌ No access token in WebApp data")
            await message.answer("❌ Не удалось получить токен авторизации")
            
    except Exception as e:
        print(f"❌ WebApp error: {str(e)}")
        await message.answer("❌ Ошибка при обработке данных авторизации")

async def main():
    await dp.start_polling(bot)

if __name__ == "__main__":
    asyncio.run(main())