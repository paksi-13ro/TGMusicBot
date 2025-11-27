# Используем базовый образ Python 3.12
FROM python:3.12

# Устанавливаем рабочую директорию
WORKDIR /app

# Копируем файл требований
COPY requirements.txt ./

# Устанавливаем зависимости
RUN pip install --no-cache-dir -r requirements.txt

# Копируем измененный файл
COPY /venv/lib/python3.10/site-packages/vkpymusic /usr/local/lib/python3.12/site-packages/vkpymusic

# Копируем остальные файлы в рабочую директорию
COPY . ./

# Открываем порт и запускаем FastAPI
EXPOSE 8000
CMD sh -c "python app/bot_handlers.py & uvicorn main:app --host 0.0.0.0 --port 8000"


