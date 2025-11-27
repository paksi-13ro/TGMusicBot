# Telegram Music App (TMA)

## Описание

Telegram Music App - это приложение для прослушивания музыки из VK через Telegram бота. Пользователи могут авторизоваться через VK, получить доступ к своим аудиозаписям и отправлять треки прямо в Telegram.

## Основные возможности

- Авторизация через VK
- Просмотр списка аудиозаписей пользователя
- Отправка треков в Telegram
- Управление плейлистами
- Распознавание текста и номеров на изображениях с помощью OCR (Tesseract)

## Архитектура

### Бэкенд (tma-back)
- FastAPI для REST API
- Aiogram для Telegram бота
- MongoDB для хранения пользовательских данных
- Redis для кэширования
- Tesseract OCR для распознавания текста на изображениях

### Фронтенд (tma-front)
- Next.js/React
- TailwindCSS для стилей
- Redux для управления состоянием

## Установка и настройка

### Требования

- Python 3.8+
- Node.js 14+
- MongoDB
- Redis
- Tesseract OCR

### Бэкенд

1. Установите зависимости:
```bash
cd tma-back
pip install -r requirements.txt
```

2. Настройте переменные окружения в файле `.env`

3. Запустите сервер:
```bash
uvicorn main:app --reload
```

### Фронтенд

1. Установите зависимости:
```bash
cd tma-front
npm install
```

2. Запустите клиент:
```bash
npm run dev
```

## OCR функциональность

Проект включает в себя функции OCR для распознавания текста и номеров на изображениях:

### Эндпоинты API

- `POST /api/ocr/text` - Распознавание общего текста на изображении
- `POST /api/ocr/number` - Распознавание номеров на изображении

### Улучшение качества OCR

Для улучшения качества распознавания реализованы следующие методы:
1. Предварительная обработка изображений (преобразование в градации серого, устранение шумов)
2. Настройка параметров Tesseract для различных типов распознавания
3. Использование whitelist символов для конкретных задач
4. Настройка режимов сегментации страниц (PSM)

## Развертывание

Подробные инструкции по развертыванию доступны в файлах:
- [DEPLOYMENT_INSTRUCTIONS.md](file://c:\Users\ТРАНСМЕДИА16\Desktop\gandon\DEPLOYMENT_INSTRUCTIONS.md)
- [COMPLETE_DEPLOYMENT_GUIDE.md](file://c:\Users\ТРАНСМЕДИА16\Desktop\gandon\COMPLETE_DEPLOYMENT_GUIDE.md)
- [LOCAL_TESTING_GUIDE.md](file://c:\Users\ТРАНСМЕДИА16\Desktop\gandon\LOCAL_TESTING_GUIDE.md)

## Документация

- [OCR_DOCUMENTATION.md](file://c:\Users\ТРАНСМЕДИА16\Desktop\gandon\tma-back\OCR_DOCUMENTATION.md) - Документация по OCR функциональности
- API документация доступна по адресу `/docs` после запуска бэкенда

## Лицензия

MIT