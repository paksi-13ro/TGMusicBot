#!/bin/bash

# Запускаем bot_handlers.py в фоне
python app/bot_handlers.py &

# Запускаем FastAPI через Uvicorn
exec uvicorn main:app --host 0.0.0.0 --port 8000
