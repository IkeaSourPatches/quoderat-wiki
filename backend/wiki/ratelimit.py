"""Sliding-window rate limiting backed by Django's cache.

Each limit key holds a JSON list of recent event timestamps (epoch seconds).
On every event we drop entries older than the window, decide whether the event
fits under the limit, and record it. Blocked attempts are recorded too, so a
flood stays blocked for the whole window instead of resetting at the next fixed
clock boundary (the fixed-window behaviour this replaces).
"""

import json
import time

from django.core.cache import cache


def _load(key):
    raw = cache.get(key)
    if not isinstance(raw, str):
        return []
    try:
        stamps = json.loads(raw)
    except (ValueError, TypeError):
        return []
    return stamps if isinstance(stamps, list) else []


def check(key, limit, window):
    """Record one event for ``key`` and report whether it is over the limit.

    Returns ``{'blocked': bool, 'retry_after': int}``; ``retry_after`` is the
    seconds until the oldest recorded event leaves the window, or 1 when the
    key is empty.
    """
    now = time.time()
    stamps = [t for t in _load(key) if now - t < window]
    blocked = len(stamps) >= limit
    retry_after = max(1, int(stamps[0] + window - now) + 1) if stamps else 1
    stamps.append(now)
    cache.set(key, json.dumps(stamps), timeout=window)
    return {'blocked': blocked, 'retry_after': retry_after}
