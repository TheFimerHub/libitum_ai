# libitum.ai

ИИ-помощник для принятия решений. Пользователь описывает свой выбор, а сервис
раскладывает его одним из методов (бинарный выбор, «холодный разум» / Квадрат
Декарта, авто-выбор метода) и выдаёт вердикт. Django + SQLite, фронтенд на
ванильном JS, генерация — через OpenAI (с откатом на заглушки без ключа).

## Требования

- Python 3.10+
- Git

## Запуск

```bash
# 1. Клонировать и зайти в папку
git clone <repo-url>
cd libitum_ai

# 2. Виртуальное окружение
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# 3. Зависимости
pip install -r requirements.txt

# 4. Настроить .env (см. ниже)
cp .env.example .env
# открой .env и впиши SECRET_KEY (команда для генерации — в .env.example)

# 5. Применить миграции
python manage.py migrate

# 6. Запустить сервер
python manage.py runserver
```

Открой <http://localhost:8000> — откроется страница входа.
Нажми «Регистрация», создай аккаунт (почта + имя пользователя + имя + пароль)
и пользуйся.

## Переменные окружения (`.env`)

| Переменная | Обязательна | Описание |
|------------|:-----------:|----------|
| `SECRET_KEY` | да | Секретный ключ Django. Сгенерировать: `python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"` |
| `DEBUG` | нет | `True` для разработки (по умолчанию `False`) |
| `ALLOWED_HOSTS` | нет | Список хостов через запятую (для dev: `localhost,127.0.0.1`) |
| `OPENAI_API_KEY` | нет | Ключ OpenAI. **Без него** чат работает на заглушках (моках) — приложение полностью функционально, но ответы фиксированные |
| `OPENAI_MODEL` | нет | Модель (по умолчанию `gpt-4o-mini`) |

## Заметки

- **Без ключа OpenAI всё запускается и работает** — варианты, анализ и вердикт
  приходят из заглушек. Чтобы включить реальную генерацию, впиши `OPENAI_API_KEY`
  в `.env` и перезапусти сервер.
- База данных (`db.sqlite3`) создаётся локально на шаге `migrate` и не хранится
  в репозитории.
- Стили на SCSS компилируются на лету (`sass_processor`); отдельная сборка не нужна.
- Админка — `http://localhost:8000/admin/` (нужен суперюзер:
  `python manage.py createsuperuser`).

## Стек

Django 5.2 · SQLite · vanilla ES-модули + SCSS · OpenAI API (опционально).
Документация по клиентскому JS — в [`chat/static/chat/js/README.md`](chat/static/chat/js/README.md).
