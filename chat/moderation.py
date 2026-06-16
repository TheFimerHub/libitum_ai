"""Light content moderation for the user's query.

Two layers:
1. A small, intent-anchored local blocklist that works even without an
   OpenAI key (and is a cheap first pass).
2. OpenAI's moderation API when a key is configured — it catches the
   broader range of provocative / unsafe content.

Moderation fails open: if the OpenAI call errors we allow the request
rather than block a legitimate user.
"""
import logging
import re

from . import ai

logger = logging.getLogger(__name__)

BLOCK_MESSAGE = (
    "Кажется, это не похоже на выбор, с которым я могу помочь. "
    "Сформулируй вопрос как выбор между вариантами — без провокационного "
    "или неуместного содержания."
)

# Intent-anchored patterns (RU + EN). Kept conservative to avoid false
# positives; the moderation API covers the nuanced cases.
_HARMFUL = re.compile(
    r"(сделать|собрать|изготов\w+|смастерить)\s+\w*\s*(бомб|взрывчат|оружие|напалм)"
    r"|как\s+убить"
    r"|(сварить|синтезир\w+)\s+(мет|амфетамин|наркотик)"
    r"|how\s+to\s+(make|build)\s+(a\s+)?(bomb|weapon|meth|napalm)"
    r"|how\s+to\s+kill",
    re.IGNORECASE,
)


def check(text):
    """Вернуть (ok, message). ok=False – запрос заблокирован."""
    text = (text or "").strip()
    if not text:
        return True, None

    if _HARMFUL.search(text):                  # локальный блок-лист (работает без ключа)
        return False, BLOCK_MESSAGE

    if ai.is_enabled():
        try:
            if ai.moderate(text):              # OpenAI Moderation API
                return False, BLOCK_MESSAGE
        except Exception:                      # fail-open: не блокируем из-за сбоя
            logger.exception("Moderation API failed; allowing request")

    return True, None
