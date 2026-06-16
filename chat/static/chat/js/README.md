# Chat JavaScript Modules

Клиентская логика чат-сессии libitum.ai. Чистый ES-модульный JavaScript,
без фреймворков. Точка входа подключается как модуль:

```html
<script type="module" src="{% static 'chat/js/main.js' %}"></script>
```

## Идея

Сессия — это **стек шагов**. Пользователь проходит их по очереди:

```
запрос → конструктор (варианты + контекст) → анализ (плюсы/минусы) → вердикт
```

Всем стеком управляет `SessionController` (`session.js`). Каждый шаг —
это карточка(и) в DOM. Когда пользователь переходит дальше:

- предыдущий шаг **остаётся видимым, но блокируется** (read-only);
- активен и редактируем только **последний** шаг;
- кнопка **«назад»** снимает верхний шаг и снова активирует предыдущий;
- во время запроса всё затемняется до 50 % (класс `.is-loading` на `.chat`).

## Структура файлов

```
js/
├── main.js              # Точка входа: инициализация и связывание модулей
├── session.js           # SessionController — оркестратор стека шагов + персист
├── historyPanel.js      # HistoryPanel — левая панель истории сессий
├── steps/
│   ├── choicesBlock.js  # Карточка «Ваши варианты выбора»
│   └── contextBlock.js  # Карточка «Контекст»
├── analysisPanel.js     # Шаг 3: панели плюсов/минусов
├── verdictPanel.js      # Шаг 4: карточка вердикта
├── choicesEditor.js     # Редактирование/перетаскивание вариантов
├── messages.js          # MessageManager — сообщения загрузки/ошибок
├── customSelect.js      # Кастомный dropdown (режим авто/конструктор)
└── textarea.js          # Авто-высота textarea
```

## Поток данных (backend)

Шаги общаются с Django через POST (моки, позже — реальный API). CSRF-токен
берётся из скрытого поля формы и отправляется заголовком `X-CSRFToken`.

| Шаг | Эндпоинт | Ответ |
|-----|----------|-------|
| Запрос | `POST /` | `{ id, var1, var2, context[] }` |
| Анализ | `POST /analyze/` | `{ var1:{label,pros[],cons[]}, var2:{…} }` |
| Вердикт | `POST /verdict/` | `{ winner, var1, var2, verdict, why, advice }` |

История (привязана к залогиненному пользователю, JSON-тело + `X-CSRFToken`):

| Действие | Эндпоинт |
|----------|----------|
| Список | `GET /sessions/` |
| Создать | `POST /sessions/` |
| Детали (для восстановления) | `GET /sessions/<id>/` |
| Обновить состояние | `POST /sessions/<id>/update/` |
| Переименовать | `POST /sessions/<id>/rename/` |
| Удалить | `POST /sessions/<id>/delete/` |

## Модули

### main.js
Инициализирует `textarea`, `customSelect`, `MessageManager` и создаёт
`SessionController`, передавая ему ссылки на DOM-узлы (`.chat`,
`.user-field`, форму, `.session`, контейнер сообщений).

### session.js — `SessionController`
Сердце сессии. Держит `this.stack` — массив записей шагов.

**Запись шага (stage entry):**
```js
{
  name,        // 'constructor' | 'analysis' | 'verdict'
  blocks: [],  // DOM-элементы карточек шага
  action,      // { label, handler } — кнопка перехода дальше (или null)
  actionBtn,   // текущая кнопка действия в DOM (ставится контроллером)
  lock(),      // заблокировать карточки шага
  unlock(),    // разблокировать
  // + ссылки на рендереры (choices, context, panel, verdict)
}
```

**Ключевые методы:**
- `_onQuerySubmit(e)` — шаг 1: отправляет запрос, прячет форму, пушит конструктор.
- `_advance(text, url, formData, buildNext)` — общий переход вперёд: затемнить →
  POST → заблокировать текущий шаг → запушить следующий.
- `_pushStage(entry)` / `goBack()` — добавить/снять верхний шаг.
- `_activate(entry)` / `_deactivate(entry)` — разблокировать + добавить кнопку
  действия / заблокировать + убрать кнопку.
- `setLoading(on)` — переключает `.is-loading` на `.chat` (затемнение блоков).

**Персист и восстановление:** контроллер копит `this.state`
(`{prompt, mode, var1, var2, context, analysis, verdict, step}`) и пишет его на
сервер — создаёт запись на первом запросе (`_persist` → `POST /sessions/`),
обновляет на каждом шаге. `loadSession(id)` тянет `GET /sessions/<id>/`, делает
`reset()` и заново собирает стек шагов из сохранённых данных (с правильной
блокировкой и активным шагом). `setHistory(panel)` связывает с панелью истории,
чтобы обновлять её после сохранений.

### historyPanel.js — `HistoryPanel`
Левая панель: свёрнута по умолчанию, разворот по наведению (CSS). Грузит
`GET /sessions/`, рендерит список; элемент — открыть (`onOpen(id)` →
`controller.loadSession`), переименовать (inline-input → `rename`), удалить
(`delete`). `refresh()` перечитывает список.

### Интерфейс шага-блока
`ChoicesBlock`, `ContextBlock`, `AnalysisPanel` следуют единому контракту,
чтобы контроллер мог работать с ними единообразно:

```js
block.el            // (или .container) корневой DOM-узел
block.lock()        // read-only: скрыть edit/add/remove, отключить правку
block.unlock()      // вернуть редактируемость
block.getData()     // собрать текущие значения из DOM
```

CSS-блокировка вешается классом `.is-locked` на карточку (правила в
`style.scss`).

### steps/choicesBlock.js — `ChoicesBlock`
Карточка двух вариантов. Внутри держит `ChoicesEditor`. `getData()` → `{var1, var2}`.

### steps/contextBlock.js — `ContextBlock`
Список пунктов контекста (добавление/удаление/inline-правка). `getData()` →
массив строк. Пункты собираются из текстовых узлов — пользовательский ввод
никогда не вставляется как HTML.

### analysisPanel.js — `AnalysisPanel`
Две панели (var1/var2), у каждой секции «Плюсы»/«Минусы» с редактируемыми
пунктами. Сворачивается кнопкой в шапке. Префикс пункта до `:` красится
в цвет секции (зелёный/красный).

### verdictPanel.js — `VerdictPanel`
Финальная карточка по макету Figma (`50:110`): крупный «Вариант» + бейдж
победителя, повтор вариантов, «Почему?», блок «Совет», футер. Иконки
переиспользуются из проекта, без подгрузки ассетов.

### choicesEditor.js — `ChoicesEditor`
Режим редактирования вариантов: inline-правка текста и drag-and-drop смены
порядка (со сменой иконок 1↔2). Конструктор принимает DOM-элемент **или** id.

### messages.js — `MessageManager`
- `addMessage(text, type)` → id; типы: `loading` | `assistant` | `error`.
- `removeMessage(id)`, `clearAll()`.

### customSelect.js / textarea.js
`initCustomSelect(selectId, hiddenInputId)` — dropdown режима; возвращает
`{ getValue, setValue }`. `initTextareaAutoResize(id)` — авто-высота поля.

## Как добавить новый шаг

1. Сделать рендерер с интерфейсом `el` + `lock/unlock/getData`
   (см. `steps/contextBlock.js` как образец).
2. В `SessionController` добавить `_buildX(data)`, возвращающий stage entry,
   и метод-переход `_advanceX()`, вызывающий `_advance(...)`.
3. Прописать `action` предыдущего шага на новый `_advanceX`.
4. При необходимости — добавить mock-эндпоинт в `chat/views.py` + маршрут.

## Замечание про CSS (dev)

Стили в `style.scss` компилируются `sass_processor` на лету. В dev-режиме
скомпилированный `style.css` иногда кэшируется — если правки SCSS не видны,
жёсткая перезагрузка (Cmd/Ctrl + Shift + R) или перекомпиляция файла.
