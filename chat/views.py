import json
import logging

from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, render
from django.views.decorators.http import require_http_methods, require_POST

from . import ai, moderation
from .models import Session

logger = logging.getLogger(__name__)

IRRELEVANT_MESSAGE = (
    "Похоже, это не выбор между вариантами. Сформулируй запрос как выбор — "
    "например, «Переехать в Москву или Питер?»."
)


# --- mock fallbacks (used when OpenAI is unavailable or errors) ----------

def _mock_options():
    return {
        "var1": "Полететь отдыхать в Тайланд",
        "var2": "Полететь отдыхать в Сочи",
        "context": [
            "В Тайланд я могу полететь только на неделю",
            "В Сочи погода не по душе",
            "Билет на самолет дешевле",
        ],
    }


def _mock_analysis(var1, var2):
    return {
        "var1": {
            "label": var1,
            "pros": ["Впечатления: экзотика и новизна", "Климат: тёплое море круглый год", "Кухня: новые вкусы"],
            "cons": ["Время: только неделя отпуска", "Дорога: долгий перелёт", "Бюджет: билеты дороже"],
        },
        "var2": {
            "label": var2,
            "pros": ["Бюджет: близко и дешевле", "Комфорт: привычная среда", "Дорога: быстро добраться"],
            "cons": ["Погода: не по душе", "Впечатления: мало нового", "Сервис: средний уровень"],
        },
    }


def _mock_verdict(var1, var2):
    return {
        "winner": 1,
        "verdict": "Тайланд",
        "why": (
            "Главный аргумент — твоё отношение к погоде в Сочи. Отдых, где тебя "
            "изначально раздражает климат, превращается в «просто сидение в отеле». "
            "Несмотря на то что неделя для Тайланда — это очень мало, а билеты "
            "кусаются, ты получишь качественный эмоциональный заряд.\n\n"
            "Тайланд — это риск устать от дороги, но получить удовольствие. Сочи — "
            "это гарантированный комфорт для кошелька, но риск остаться с плохим "
            "настроением из-за погоды. Выбирай впечатления!"
        ),
        "advice": (
            "Если летишь в Тай всего на неделю, выбирай прямой рейс (без пересадок) "
            "и локацию поближе к аэропорту (например, Пхукет, а не отдалённые "
            "острова), чтобы не тратить драгоценные часы на трансферы."
        ),
    }


def _mock_quadrants():
    return {
        "q1": "Ты закроешь вопрос с жильём и перестанешь зависеть от арендодателя; "
              "появится чувство стабильности и «своего угла».",
        "q2": "Продолжишь снимать и сохранишь мобильность, но деньги будут уходить "
              "на аренду без актива в собственности.",
        "q3": "Не будет свободы быстро сменить город и крупной финансовой подушки — "
              "часть дохода уйдёт в ежемесячный платёж.",
        "q4": "Не будет долговой нагрузки и переплаты по процентам, но и не будет "
              "собственной недвижимости в ближайшие годы.",
    }


def _mock_cold_verdict():
    return {
        "recommendation": "Скорее стоит",
        "why": (
            "Главный плюс — ты закрываешь базовую потребность в стабильном жилье и "
            "перестаёшь отдавать деньги за аренду без отдачи. Это снижает тревожность "
            "и даёт опору для долгосрочных планов.\n\n"
            "Риски — потеря мобильности и долговая нагрузка. Они управляемы, если у "
            "тебя стабильный доход и есть финансовая подушка на несколько месяцев "
            "платежей."
        ),
        "advice": (
            "Перед решением посчитай платёж так, чтобы он не превышал ~30% дохода, и "
            "отложи подушку на 3–6 месяцев платежей — это снимет большую часть рисков."
        ),
    }


IMPLEMENTED_MODES = {"binary", "cold_reason"}
SOON_MESSAGE = "Этот режим скоро появится. Пока доступны «бинарный выбор» и «холодный разум»."

MODE_LABELS = {"binary": "Бинарный выбор", "cold_reason": "Холодный разум"}
SUGGEST_MESSAGES = {
    "binary": "Похоже, у тебя выбор из вариантов — это лучше подходит для метода «Бинарный выбор».",
    "cold_reason": "Похоже, это оценка одного действия — лучше подходит метод «Холодный разум».",
}


@login_required
def general(request):
    if request.method == 'POST':
        message = request.POST.get('message', '')
        mode = request.POST.get('mode', 'auto')

        ok, block_msg = moderation.check(message)
        if not ok:
            return JsonResponse({"blocked": True, "message": block_msg})

        if mode in ("matrix", "devils_advocate"):
            return JsonResponse({"notimplemented": True, "message": SOON_MESSAGE})

        explicit = mode if mode in IMPLEMENTED_MODES else None

        # The classifier is the authority on relevance + best-fit method.
        # For an explicit pick that doesn't fit, suggest the fitting method
        # (the user decides). For auto, just route.
        method = explicit or "binary"
        if ai.is_enabled():
            try:
                cls = ai.classify(message)
                if not cls.get("relevant", True):
                    return JsonResponse({"blocked": True, "message": IRRELEVANT_MESSAGE})
                fit = cls.get("method", method)
                if explicit and fit != explicit and fit in SUGGEST_MESSAGES:
                    return JsonResponse({
                        "suggest": True,
                        "suggested_mode": fit,
                        "message": SUGGEST_MESSAGES[fit],
                    })
                method = fit
            except Exception:
                logger.exception("OpenAI classify failed; using chosen/default method")

        if method == "cold_reason":
            data = _generate_quadrants_or_mock(message)
        else:
            data = _generate_options_or_mock(message, mode)

        if data is None:  # generator flagged it as not a decision
            return JsonResponse({"blocked": True, "message": IRRELEVANT_MESSAGE})

        data["mode"] = method
        data["id"] = "1"
        return JsonResponse(data)

    name = request.user.first_name or request.user.username
    return render(request, "chat/general.html", {"name": name})


def _generate_options_or_mock(message, mode):
    """Binary first step. Returns None if flagged irrelevant."""
    if ai.is_enabled():
        try:
            data = ai.generate_options(message, mode)
            if not data.get("relevant", True):
                return None
            data.pop("relevant", None)
            return data
        except Exception:
            logger.exception("OpenAI generate_options failed; using mock")
    return _mock_options()


def _generate_quadrants_or_mock(message):
    """Cold-reason first step. Returns None if flagged irrelevant."""
    if ai.is_enabled():
        try:
            data = ai.generate_quadrants(message)
            if not data.get("relevant", True):
                return None
            data.pop("relevant", None)
            return data
        except Exception:
            logger.exception("OpenAI generate_quadrants failed; using mock")
    return _mock_quadrants()


@login_required
@require_POST
def analyze(request):
    var1 = request.POST.get("var1", "Вариант 1")
    var2 = request.POST.get("var2", "Вариант 2")
    prompt = request.POST.get("prompt", "")
    context = request.POST.getlist("context[]")

    if ai.is_enabled():
        try:
            return JsonResponse(ai.analyze(prompt, var1, var2, context))
        except Exception:
            logger.exception("OpenAI analyze failed; using mock")
    return JsonResponse(_mock_analysis(var1, var2))


@login_required
@require_POST
def verdict(request):
    var1 = request.POST.get("var1", "Вариант 1")
    var2 = request.POST.get("var2", "Вариант 2")
    prompt = request.POST.get("prompt", "")
    context = request.POST.getlist("context[]")
    try:
        analysis = json.loads(request.POST.get("analysis") or "null")
    except (ValueError, TypeError):
        analysis = None

    data = None
    if ai.is_enabled():
        try:
            data = ai.make_verdict(prompt, var1, var2, context, analysis)
        except Exception:
            logger.exception("OpenAI make_verdict failed; using mock")
    if data is None:
        data = _mock_verdict(var1, var2)

    # var1/var2 for the recap line come from the inputs, not the model
    data["var1"] = var1
    data["var2"] = var2
    return JsonResponse(data)


@login_required
@require_POST
def cold_verdict(request):
    prompt = request.POST.get("prompt", "")
    q1 = request.POST.get("q1", "")
    q2 = request.POST.get("q2", "")
    q3 = request.POST.get("q3", "")
    q4 = request.POST.get("q4", "")

    if ai.is_enabled():
        try:
            return JsonResponse(ai.cold_verdict(prompt, q1, q2, q3, q4))
        except Exception:
            logger.exception("OpenAI cold_verdict failed; using mock")
    return JsonResponse(_mock_cold_verdict())


# ---- Session history (CRUD, scoped to the logged-in user) ---------------

def _session(request, pk):
    return get_object_or_404(Session, pk=pk, user=request.user)


@login_required
@require_http_methods(["GET", "POST"])
def sessions(request):
    if request.method == 'GET':
        items = [
            {
                "id": s.id,
                "title": s.title or 'Без названия',
                "is_favorite": s.is_favorite,
                "updated_at": s.updated_at.isoformat(),
            }
            for s in Session.objects.filter(user=request.user)
        ]
        return JsonResponse({"sessions": items})

    body = json.loads(request.body or '{}')
    s = Session.objects.create(
        user=request.user,
        title=(body.get('title') or '').strip()[:200],
        data=body.get('data') or {},
    )
    return JsonResponse({"id": s.id, "title": s.title})


@login_required
@require_http_methods(["GET"])
def session_detail(request, pk):
    s = _session(request, pk)
    return JsonResponse({
        "id": s.id, "title": s.title,
        "is_favorite": s.is_favorite, "data": s.data,
    })


@login_required
@require_POST
def session_update(request, pk):
    s = _session(request, pk)
    body = json.loads(request.body or '{}')
    if 'data' in body:
        s.data = body['data']
    if 'title' in body:
        s.title = (body['title'] or '').strip()[:200]
    s.save()
    return JsonResponse({"ok": True})


@login_required
@require_POST
def session_rename(request, pk):
    s = _session(request, pk)
    body = json.loads(request.body or '{}')
    s.title = (body.get('title') or '').strip()[:200]
    s.save()
    return JsonResponse({"ok": True, "title": s.title})


@login_required
@require_POST
def session_favorite(request, pk):
    s = _session(request, pk)
    body = json.loads(request.body or '{}')
    if 'is_favorite' in body:
        s.is_favorite = bool(body['is_favorite'])
    else:
        s.is_favorite = not s.is_favorite
    s.save()
    return JsonResponse({"ok": True, "is_favorite": s.is_favorite})


@login_required
@require_POST
def session_delete(request, pk):
    _session(request, pk).delete()
    return JsonResponse({"ok": True})