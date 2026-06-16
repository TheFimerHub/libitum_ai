"""Thin wrapper around the OpenAI API for the three decision steps.

Each function returns plain dicts shaped exactly like the frontend expects.
If no API key is configured (or a call fails), callers fall back to mocks —
see chat/views.py. Structured Outputs (json_schema, strict) guarantee the
response shape.
"""
import json
import logging
import os

logger = logging.getLogger(__name__)

_client = None


def _model():
    return os.getenv("OPENAI_MODEL", "gpt-4o-mini")


def is_enabled():
    return bool(os.getenv("OPENAI_API_KEY"))


def _get_client():
    global _client
    if _client is None:
        from openai import OpenAI
        _client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"), timeout=30)
    return _client


def _complete(name, schema, system, user):
    resp = _get_client().chat.completions.create(
        model=_model(),
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        response_format={
            "type": "json_schema",
            "json_schema": {"name": name, "strict": True, "schema": schema},
        },
    )
    return json.loads(resp.choices[0].message.content)


# --- schemas -------------------------------------------------------------

_OPTIONS_SCHEMA = {
    "type": "object",
    "properties": {
        "relevant": {"type": "boolean"},
        "var1": {"type": "string"},
        "var2": {"type": "string"},
        "context": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["relevant", "var1", "var2", "context"],
    "additionalProperties": False,
}

_SIDE_SCHEMA = {
    "type": "object",
    "properties": {
        "label": {"type": "string"},
        "pros": {"type": "array", "items": {"type": "string"}},
        "cons": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["label", "pros", "cons"],
    "additionalProperties": False,
}

_ANALYSIS_SCHEMA = {
    "type": "object",
    "properties": {"var1": _SIDE_SCHEMA, "var2": _SIDE_SCHEMA},
    "required": ["var1", "var2"],
    "additionalProperties": False,
}

_VERDICT_SCHEMA = {
    "type": "object",
    "properties": {
        "winner": {"type": "integer", "enum": [1, 2]},
        "verdict": {"type": "string"},
        "why": {"type": "string"},
        "advice": {"type": "string"},
    },
    "required": ["winner", "verdict", "why", "advice"],
    "additionalProperties": False,
}

_CLASSIFY_SCHEMA = {
    "type": "object",
    "properties": {
        "relevant": {"type": "boolean"},
        "method": {"type": "string", "enum": ["binary", "cold_reason"]},
    },
    "required": ["relevant", "method"],
    "additionalProperties": False,
}

_QUADRANTS_SCHEMA = {
    "type": "object",
    "properties": {
        "relevant": {"type": "boolean"},
        "q1": {"type": "string"},
        "q2": {"type": "string"},
        "q3": {"type": "string"},
        "q4": {"type": "string"},
    },
    "required": ["relevant", "q1", "q2", "q3", "q4"],
    "additionalProperties": False,
}

_COLD_VERDICT_SCHEMA = {
    "type": "object",
    "properties": {
        "recommendation": {"type": "string"},
        "why": {"type": "string"},
        "advice": {"type": "string"},
    },
    "required": ["recommendation", "why", "advice"],
    "additionalProperties": False,
}


# --- public API ----------------------------------------------------------

def generate_options(message, mode="auto"):
    system = (
        "Ты — помощник в принятии бинарных решений. "
        "Сначала определи, является ли запрос выбором/решением, которое нужно "
        "принять. Если это ЯВНО не выбор — бессмыслица, фактический вопрос, "
        "команда или просто не решение — поставь relevant=false, а var1, var2 "
        "оставь пустыми строками и context пустым списком. Если сомневаешься — "
        "считай relevant=true (будь снисходителен). "
        "Если relevant=true: извлеки из запроса РОВНО два чётких и коротких "
        "варианта выбора (var1, var2) и список из 2–4 пунктов контекста — важные "
        "факты, ограничения и предпочтения из запроса, короткими фразами. "
        "Не выдумывай ничего сверх того, что сказал пользователь. "
        "Пиши по-русски и обращайся на «ты»."
    )
    user = f"Запрос пользователя:\n{message}\n"
    return _complete("options", _OPTIONS_SCHEMA, system, user)


def analyze(prompt, var1, var2, context):
    system = (
        "Ты — помощник в принятии решений. Для каждого из двух вариантов выдай "
        "РОВНО 3 плюса и РОВНО 3 минуса. Каждый пункт — строго в формате "
        "«Топик: краткое пояснение», где топик это 1–2 слова до двоеточия. "
        "Поле label — короткое название варианта. Учитывай контекст пользователя. "
        "Пиши по-русски, обращайся на «ты»."
    )
    ctx = "\n".join(f"- {c}" for c in context) or "(нет)"
    user = (
        f"Запрос: {prompt}\n\nВариант 1: {var1}\nВариант 2: {var2}\n\n"
        f"Контекст:\n{ctx}"
    )
    return _complete("analysis", _ANALYSIS_SCHEMA, system, user)


def make_verdict(prompt, var1, var2, context, analysis):
    system = (
        "Ты — помощник в принятии решений. На основе вариантов, контекста и "
        "анализа плюсов/минусов вынеси чёткий вердикт. "
        "winner — номер выбранного варианта (1 или 2). "
        "verdict — само решение очень коротко (1–4 слова). "
        "why — объяснение в два-три абзаца, раздели их двойным переносом строки. "
        "advice — один практический совет по выбранному варианту. "
        "Пиши по-русски, обращайся на «ты»."
    )
    ctx = "\n".join(f"- {c}" for c in context) or "(нет)"
    user = (
        f"Запрос: {prompt}\n\nВариант 1: {var1}\nВариант 2: {var2}\n\n"
        f"Контекст:\n{ctx}\n\n"
        f"Анализ плюсов/минусов:\n{json.dumps(analysis, ensure_ascii=False)}"
    )
    return _complete("verdict", _VERDICT_SCHEMA, system, user)


def classify(message):
    """Pick the analysis method for the 'auto' mode (binary vs cold_reason)."""
    system = (
        "Ты — маршрутизатор методов принятия решений. Выбери метод для запроса:\n"
        "- \"binary\": когда есть ДВА (или больше) различных альтернативы, между "
        "которыми выбирают («X или Y», «куда поехать», «что купить»).\n"
        "- \"cold_reason\": когда это ОДНО конкретное действие и вопрос «делать или "
        "нет» («стоит ли мне …?», «брать ли ипотеку?», «уволиться ли?»).\n"
        "Также определи relevant: false, если это вообще не решение (бессмыслица, "
        "фактический вопрос, команда). При сомнении relevant=true и method=\"binary\"."
    )
    return _complete("route", _CLASSIFY_SCHEMA, system, f"Запрос: {message}")


def generate_quadrants(message):
    """Cartesian square: auto-fill the four quadrants from the user's question."""
    system = (
        "Ты — помощник по методу «Квадрат Декарта» для оценки последствий одного "
        "действия. Сначала определи relevant: false, если это ЯВНО не решение об "
        "одном действии (бессмыслица, факт-вопрос, команда); при сомнении "
        "relevant=true. Если relevant=true, заполни 4 квадранта по запросу "
        "пользователя, каждый — связный короткий абзац:\n"
        "q1 — что будет, если это произойдёт;\n"
        "q2 — что будет, если это НЕ произойдёт;\n"
        "q3 — чего НЕ будет, если это произойдёт;\n"
        "q4 — чего НЕ будет, если это НЕ произойдёт.\n"
        "Если relevant=false — оставь q1–q4 пустыми строками. "
        "Пиши по-русски, обращайся на «ты»."
    )
    return _complete("quadrants", _QUADRANTS_SCHEMA, system, f"Вопрос: {message}")


def cold_verdict(prompt, q1, q2, q3, q4):
    """Recommendation for a single action based on the Cartesian square."""
    system = (
        "Ты — помощник в принятии решений. На основе вопроса и четырёх квадрантов "
        "Квадрата Декарта дай вывод по ОДНОМУ действию. "
        "recommendation — короткий чёткий ответ (напр. «Стоит», «Не стоит», "
        "«Скорее да»). why — обоснование в 2–3 абзаца, раздели двойным переносом "
        "строки. advice — один практический совет. Пиши по-русски, на «ты»."
    )
    user = (
        f"Вопрос: {prompt}\n\n"
        f"Что будет, если произойдёт:\n{q1}\n\n"
        f"Что будет, если НЕ произойдёт:\n{q2}\n\n"
        f"Чего НЕ будет, если произойдёт:\n{q3}\n\n"
        f"Чего НЕ будет, если НЕ произойдёт:\n{q4}"
    )
    return _complete("cold_verdict", _COLD_VERDICT_SCHEMA, system, user)


def moderate(text):
    """Return True if OpenAI's moderation flags the text as unsafe."""
    resp = _get_client().moderations.create(
        model="omni-moderation-latest", input=text,
    )
    return bool(resp.results[0].flagged)
