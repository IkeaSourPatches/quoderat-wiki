import json
from pathlib import Path

from django.conf import settings
from django.db.models import Max
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404
from django.views.decorators.http import condition, require_GET, require_http_methods

from . import ratelimit
from .models import Article, Suggestion

# The Article API shape is a single source of truth shared with the frontend:
# data/article-contract.json lists the field names, src/api.ts mirrors them, and
# a test in tests.py asserts the serializer emits exactly these keys.
_CONTRACT = json.loads((Path(__file__).resolve().parents[2] / 'data' / 'article-contract.json').read_text())
FIELDS = tuple(_CONTRACT['properties'])


def _articles_query(request):
    rows = Article.objects.all()
    category = request.GET.get('category')
    return rows.filter(category=category) if category else rows


def articles_etag(request):
    """Validator that changes when a filtered article set, or any article, changes."""
    qs = _articles_query(request)
    latest = qs.aggregate(latest=Max('updated_at'))['latest']
    return f'articles:{request.GET.get("category") or "*"}:{qs.count()}:{latest.timestamp() if latest else 0}'


@require_GET
@condition(etag_func=articles_etag)
def articles(request):
    return JsonResponse(list(_articles_query(request).values(*FIELDS)), safe=False)


def article_etag(request, slug):
    updated = Article.objects.filter(slug=slug).values_list('updated_at', flat=True).first()
    return f'article:{slug}:{updated.timestamp() if updated else 0}'


def article_last_modified(request, slug):
    return Article.objects.filter(slug=slug).values_list('updated_at', flat=True).first()


@require_GET
@condition(etag_func=article_etag, last_modified_func=article_last_modified)
def article_detail(request, slug):
    row = get_object_or_404(Article, slug=slug)
    return JsonResponse({field: getattr(row, field) for field in FIELDS})


# GET issues a CSRF token; POST accepts feedback without exposing other submissions.


def client_ip(request):
    # Only trust X-Real-IP when settings say the reverse proxy overwrites it.
    if settings.TRUST_X_REAL_IP and request.META.get('HTTP_X_REAL_IP'):
        return request.META['HTTP_X_REAL_IP']
    return request.META.get('REMOTE_ADDR', 'unknown')


@require_http_methods(['GET', 'POST'])
def suggestions(request):
    if request.method == 'GET':
        return JsonResponse({'csrfToken': get_token(request)})
    # Rate-limit before validating so invalid attempts also count toward the limit.
    per_ip = ratelimit.check(f'suggest:ip:{client_ip(request)}', settings.SUGGESTION_LIMIT_PER_IP_HOUR, 3600)
    if per_ip['blocked']:
        response = JsonResponse({'error': 'Too many letters. Please try again later.'}, status=429)
        response['Retry-After'] = str(per_ip['retry_after'])
        return response
    # The global cap is a backstop against rotating addresses; a request already
    # blocked per-visitor does not also count toward it.
    per_day = ratelimit.check('suggest:all', settings.SUGGESTION_LIMIT_PER_DAY, 86400)
    if per_day['blocked']:
        response = JsonResponse({'error': 'Too many letters. Please try again later.'}, status=429)
        response['Retry-After'] = str(per_day['retry_after'])
        return response
    if len(request.body) > 20000:
        return JsonResponse({'error': 'Message too large.'}, status=400)
    try:
        data = json.loads(request.body)
    except (ValueError, UnicodeDecodeError):
        return JsonResponse({'error': 'Invalid message.'}, status=400)
    if not isinstance(data, dict):
        return JsonResponse({'error': 'Invalid message.'}, status=400)
    name, message = data.get('name', ''), data.get('message', '')
    if (
        not isinstance(name, str)
        or not isinstance(message, str)
        or not message.strip()
        or len(message) > 3000
        or len(name) > 100
    ):
        return JsonResponse({'error': 'Check the name and message length.'}, status=400)
    Suggestion.objects.create(name=name.strip(), message=message.strip())
    return JsonResponse({'saved': True}, status=201)
