"""Private gift storage and same-origin local preview. Python 3.10+ standard library."""
from __future__ import annotations

import base64
import collections
import datetime
import hashlib
import hmac
import json
import mimetypes
import os
from pathlib import Path
import re
import sqlite3
import socketserver
import sys
import threading
import time
from contextlib import closing
from urllib.parse import urlsplit
from wsgiref.simple_server import make_server, WSGIRequestHandler, WSGIServer

ROOT = Path(__file__).resolve().parents[1]
PORT = int(os.getenv("MIR_PORT", "8787"))
ORIGIN = os.getenv("MIR_ORIGIN", f"http://127.0.0.1:{PORT}").rstrip("/")
url = urlsplit(ORIGIN)
if not (url.scheme == "https" or (url.scheme == "http" and url.hostname in ("localhost", "127.0.0.1"))) \
        or not url.netloc or url.path or url.query or url.fragment or url.username:
    raise ValueError("MIR_ORIGIN must be the exact HTTPS site origin or local loopback origin")

DATA = Path(os.getenv("MIR_DATA", ROOT.parent / ".mir-private")).expanduser().resolve()
if DATA == ROOT or ROOT in DATA.parents:
    raise ValueError("MIR_DATA must be outside the website")
DB = DATA / "gifts.sqlite3"
MAX_PAYLOAD = 32 * 1024 * 1024 + 29
MAX_STORAGE = int(os.getenv("MIR_QUOTA_MIB", "512")) * 1024 * 1024
MAX_OBJECTS = int(os.getenv("MIR_MAX_GIFTS", "500"))
RETENTION = 30 * 24 * 3600
ROUTE = re.compile(r"/api/v1/gifts/([A-Za-z0-9_-]{22})")
TOKEN = re.compile(r"[A-Za-z0-9_-]{43}")
BASE_HEADERS = [
    ("Cache-Control", "no-store, private"),
    ("X-Content-Type-Options", "nosniff"),
    ("Referrer-Policy", "no-referrer"),
    ("X-Frame-Options", "DENY"),
    ("Permissions-Policy", "camera=(), microphone=(self), geolocation=()"),
]
API_HEADERS = [
    ("Vary", "Origin"),
    ("Access-Control-Allow-Origin", ORIGIN),
    ("Access-Control-Allow-Methods", "GET, PUT, DELETE, OPTIONS"),
    ("Access-Control-Allow-Headers", "Authorization, Content-Type, X-Delete-Hash, X-Read-Hash"),
    ("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'"),
]


def connect():
    db = sqlite3.connect(DB, timeout=5)
    db.execute("PRAGMA secure_delete=ON")
    return db


def initialize():
    DATA.mkdir(mode=0o700, parents=True, exist_ok=True)
    if os.name == "posix" and (DATA.stat().st_mode & 0o077 or DATA.stat().st_uid != os.getuid()):
        raise PermissionError("Use a private MIR_DATA directory owned by this service (mode 0700)")
    if DB.is_symlink():
        raise PermissionError("The database must be a regular file")
    with closing(connect()) as db, db:
        db.execute("""CREATE TABLE IF NOT EXISTS gifts (
            id TEXT PRIMARY KEY, read_hash TEXT NOT NULL, delete_hash TEXT NOT NULL,
            expires INTEGER NOT NULL, payload BLOB NOT NULL
        )""")
        db.execute("CREATE INDEX IF NOT EXISTS by_expiry ON gifts(expires)")
        db.execute("DELETE FROM gifts WHERE expires<=?", (int(time.time()),))


def purge():
    with closing(connect()) as db, db:
        db.execute("DELETE FROM gifts WHERE expires<=?", (int(time.time()),))


# Bounded in-process counters for the local server. Apply global limits at the edge as well.
_limits = collections.OrderedDict()
_lock = threading.Lock()
_generation = os.urandom(32)


def limited(address, method):
    peer = hmac.digest(_generation, address.encode(), "sha256")[:16]
    period, maximum = (3600, 20) if method == "PUT" else (60, 36)
    now = int(time.monotonic() // period)
    key = (peer, method, now)
    with _lock:
        hits = _limits.pop(key, 0) + 1
        _limits[key] = hits
        if len(_limits) > 4096:
            _limits.popitem(last=False)
    return hits > maximum


def authorized(environ, expected):
    value = environ.get("HTTP_AUTHORIZATION", "")
    if not value.startswith("Bearer ") or not TOKEN.fullmatch(value[7:]):
        return False
    token = base64.urlsafe_b64decode(value[7:] + "=")
    digest = base64.urlsafe_b64encode(hashlib.sha256(token).digest()).rstrip(b"=").decode()
    return hmac.compare_digest(digest, expected)


def api(environ, respond, gift_id):
    method = environ["REQUEST_METHOD"]
    origin = environ.get("HTTP_ORIGIN")
    if origin and origin != ORIGIN:
        return respond("403 Forbidden")
    if method == "OPTIONS":
        return respond("204 No Content")
    if method not in ("GET", "DELETE", "PUT"):
        return respond("405 Method Not Allowed")
    if method in ("DELETE", "PUT") and origin != ORIGIN:
        return respond("403 Forbidden")
    if limited(environ.get("REMOTE_ADDR", ""), method):
        return respond("429 Too Many Requests")
    now = int(time.time())
    if method == "PUT":
        read_hash = environ.get("HTTP_X_READ_HASH", "")
        delete_hash = environ.get("HTTP_X_DELETE_HASH", "")
        if not TOKEN.fullmatch(read_hash) or not TOKEN.fullmatch(delete_hash) or read_hash == delete_hash:
            return respond("400 Bad Request")
        if environ.get("CONTENT_TYPE") != "application/octet-stream":
            return respond("415 Unsupported Media Type")
        length = environ.get("CONTENT_LENGTH", "")
        if not re.fullmatch(r"[0-9]{1,10}", length):
            return respond("411 Length Required")
        length = int(length)
        if length > MAX_PAYLOAD:
            return respond("413 Content Too Large")
        if length < 30:
            return respond("400 Bad Request")
        body = environ["wsgi.input"].read(length)
        if len(body) != length or body[0] not in (0, 1):
            return respond("400 Bad Request")
        expires = now + RETENTION
        with closing(connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            db.execute("DELETE FROM gifts WHERE expires<=?", (now,))
            count, total = db.execute("SELECT COUNT(*), COALESCE(SUM(length(payload)),0) FROM gifts").fetchone()
            if total + length > MAX_STORAGE or count >= MAX_OBJECTS:
                return respond("507 Insufficient Storage")
            try:
                db.execute("INSERT INTO gifts VALUES(?,?,?,?,?)", (gift_id, read_hash, delete_hash, expires, body))
            except sqlite3.IntegrityError:
                return respond("409 Conflict")
        iso = datetime.datetime.fromtimestamp(expires, datetime.timezone.utc).isoformat()
        return respond("201 Created", json.dumps({"expiresAt": iso}).encode(), "application/json")

    with closing(connect()) as db, db:
        db.execute("BEGIN IMMEDIATE" if method == "DELETE" else "BEGIN")
        row = db.execute("SELECT read_hash, delete_hash FROM gifts WHERE id=? AND expires>?", (gift_id, now)).fetchone()
        if not row:
            return respond("404 Not Found")
        if not authorized(environ, row[1 if method == "DELETE" else 0]):
            return respond("403 Forbidden")
        if method == "GET":
            content = db.execute("SELECT payload FROM gifts WHERE id=?", (gift_id,)).fetchone()[0]
            return respond("200 OK", content, "application/octet-stream")
        db.execute("DELETE FROM gifts WHERE id=?", (gift_id,))
    return respond("204 No Content")


def static(path, respond):
    # No directory listings and no generic webroot fallback, even in development.
    name = "index.html" if path == "/" else path.lstrip("/")
    if not re.fullmatch(r"index\.html|[a-zA-Z0-9_.-]+\.(js|css)|assets/[a-zA-Z0-9_.-]+\.(woff2|webp|svg|mp3|png|txt)", name):
        return respond("404 Not Found")
    file = (ROOT / name).resolve()
    if ROOT not in file.parents or not file.is_file():
        return respond("404 Not Found")
    content = file.read_bytes()
    mime = mimetypes.guess_type(name)[0] or "application/octet-stream"
    if file.suffix in (".js", ".css", ".txt", ".html"):
        mime += "; charset=utf-8"
    headers = []
    if name == "index.html":
        content = content.replace(b"<head>", b'<head><meta name="mir-vault" content="/">', 1)
        scripts = re.findall(rb"<script>(.*?)</script>", content, re.DOTALL)
        hashes = " ".join("'sha256-" + base64.b64encode(hashlib.sha256(s).digest()).decode() + "'" for s in scripts)
        headers.append(("Content-Security-Policy", f"default-src 'none'; script-src 'self' {hashes}; "
                        "connect-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; "
                        "img-src 'self' data: blob:; media-src 'self' blob: data:; "
                        "object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"))
    return respond("200 OK", content, mime, headers)


def application(environ, start_response):
    path = environ.get("PATH_INFO", "")
    route = ROUTE.fullmatch(path)
    method = environ["REQUEST_METHOD"]

    def respond(status, body=b"", mime="text/plain", extra=None):
        headers = BASE_HEADERS + (API_HEADERS if route else []) + (extra or [])
        headers += [("Content-Type", mime), ("Content-Length", str(len(body)))]
        start_response(status, headers)
        return [b"" if method == "HEAD" else body]

    try:
        # A local instance should never be served to a non-loopback DNS name.
        if url.scheme == "http" and environ.get("HTTP_HOST") != url.netloc:
            return respond("403 Forbidden")
        if route:
            return api(environ, respond, route.group(1))
        if method not in ("GET", "HEAD"):
            return respond("405 Method Not Allowed")
        return static(path, respond)
    except (OSError, sqlite3.Error):
        return respond("503 Service Unavailable")


class PreviewServer(socketserver.ThreadingMixIn, WSGIServer):
    daemon_threads = True
    # Keep browser preconnect sockets from blocking requests in the local preview.
    slots = threading.BoundedSemaphore(12)

    def process_request(self, request, client_address):
        if not self.slots.acquire(blocking=False):
            self.shutdown_request(request)
            return
        try:
            super().process_request(request, client_address)
        except Exception:
            self.slots.release()
            raise

    def process_request_thread(self, request, client_address):
        try:
            super().process_request_thread(request, client_address)
        finally:
            self.slots.release()


class QuietHandler(WSGIRequestHandler):
    def log_message(self, *_):
        # No request paths, tokens, bodies or client IPs in local access logs.
        pass

    def setup(self):
        super().setup()
        self.connection.settimeout(35)


if __name__ == "__main__":
    initialize()
    if sys.argv[1:] == ["purge"]:
        sys.exit(0)
    if sys.argv[1:]:
        sys.exit("Use python3 server/app.py [purge]")
    with make_server("127.0.0.1", PORT, application, server_class=PreviewServer, handler_class=QuietHandler) as server:
        server.timeout = 10
        print(f"Мир · http://127.0.0.1:{PORT}/", flush=True)
        sweep = time.monotonic() + 300
        try:
            while True:
                server.handle_request()
                if time.monotonic() >= sweep:
                    purge()
                    sweep = time.monotonic() + 300
        except KeyboardInterrupt:
            pass
