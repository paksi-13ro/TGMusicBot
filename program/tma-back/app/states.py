from aiogram.fsm.state import StatesGroup, State

class AuthStates(StatesGroup):
    waiting_for_token = State()  # Состояние ожидания токена от пользователя
    waiting_for_code = State()   # Для 2FA кода
    waiting_for_auth = State()
