"""Snapchat public profile preview.

Expose un endpoint qui recupere, cote serveur (pour contourner le CORS),
les meta-tags Open Graph de la page publique `https://www.snapchat.com/add/{username}`
afin d'afficher un apercu Bitmoji/avatar + nom avant que l'utilisateur confirme
son pseudo. On ne lit que des meta-tags publics et on met en cache 24h pour ne
pas solliciter Snapchat a chaque frappe.
"""

import html
import logging
import re
import time

import requests
from fastapi import APIRouter

import schemas

router = APIRouter(tags=["snap"])
logger = logging.getLogger("snap")

# Usernames Snapchat : lettres, chiffres, point, tiret, underscore (3-30 chars cote Snap).
_USERNAME_RE = re.compile(r"^[A-Za-z0-9._-]{1,30}$")

# Cache en memoire : username (lower) -> (timestamp, payload dict)
_CACHE: dict[str, tuple[float, dict]] = {}
_CACHE_TTL_SECONDS = 24 * 60 * 60  # 24h

_SNAP_URL = "https://www.snapchat.com/@{username}"
_REQUEST_TIMEOUT = 6  # secondes
_USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/120.0 Safari/537.36"
)


def _extract_meta(html_text: str, prop: str) -> str | None:
    """Extrait le contenu d'un meta-tag Open Graph, quel que soit l'ordre des attributs."""
    patterns = [
        rf'<meta[^>]+property=["\']{re.escape(prop)}["\'][^>]+content=["\']([^"\']*)["\']',
        rf'<meta[^>]+content=["\']([^"\']*)["\'][^>]+property=["\']{re.escape(prop)}["\']',
    ]
    for pattern in patterns:
        match = re.search(pattern, html_text, re.IGNORECASE)
        if match:
            value = html.unescape(match.group(1)).strip()
            if value:
                return value
    return None


def _fetch_profile(username: str) -> dict:
    """Recupere et parse le profil public. Retourne un dict compatible SnapProfilePreview."""
    url = _SNAP_URL.format(username=requests.utils.quote(username, safe=""))
    try:
        resp = requests.get(
            url,
            timeout=_REQUEST_TIMEOUT,
            headers={"User-Agent": _USER_AGENT, "Accept-Language": "fr,en;q=0.8"},
        )
    except requests.RequestException as exc:
        logger.warning("snap profile fetch error username=%s err=%s", username, exc)
        return {"found": False, "avatar_url": None, "display_name": None}

    if resp.status_code == 404:
        return {"found": False, "avatar_url": None, "display_name": None}
    if resp.status_code != 200:
        logger.warning("snap profile status username=%s status=%s", username, resp.status_code)
        return {"found": False, "avatar_url": None, "display_name": None}

    avatar_url = _extract_meta(resp.text, "og:image")
    display_name = _extract_meta(resp.text, "og:title")

    # og:title generique (page "Add" sans profil) => considere introuvable.
    if display_name and display_name.strip().lower() in {"snapchat", "add me on snapchat"}:
        display_name = None

    found = bool(avatar_url or display_name)
    return {"found": found, "avatar_url": avatar_url, "display_name": display_name}


@router.get("/snap-profile-preview", response_model=schemas.SnapProfilePreview)
def snap_profile_preview(username: str):
    username = (username or "").strip().lstrip("@")

    if not username or not _USERNAME_RE.match(username):
        return schemas.SnapProfilePreview(found=False, avatar_url=None, display_name=None)

    key = username.lower()
    now = time.time()

    cached = _CACHE.get(key)
    if cached and (now - cached[0]) < _CACHE_TTL_SECONDS:
        return schemas.SnapProfilePreview(**cached[1])

    payload = _fetch_profile(username)
    _CACHE[key] = (now, payload)
    return schemas.SnapProfilePreview(**payload)
