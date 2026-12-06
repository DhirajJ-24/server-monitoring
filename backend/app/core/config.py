import os

# Set in compose.yaml (step 6) or in your shell for local testing.
# Format: postgresql+psycopg://USER:PASSWORD@HOST:5432/DBNAME
DATABASE_URL = os.environ["DATABASE_URL"]

# ---------- Authentication (required; set in deployment/.env) ----------
# Dashboard login: a single admin account.
ADMIN_USERNAME = os.environ["ADMIN_USERNAME"]
ADMIN_PASSWORD = os.environ["ADMIN_PASSWORD"]
# Signs the login tokens. Changing it logs everyone out. Generate: openssl rand -hex 32
JWT_SECRET = os.environ["JWT_SECRET"]
TOKEN_HOURS = float(os.environ.get("TOKEN_HOURS", "12"))
# Agents send this in the X-API-Key header when posting metrics.
AGENT_API_KEY = os.environ["AGENT_API_KEY"]

# ---------- Alert thresholds ----------
# Defaults below; override any of them in deployment/.env and redeploy.
ALERT_CPU_PERCENT = float(os.environ.get("ALERT_CPU_PERCENT", "90"))
ALERT_MEMORY_PERCENT = float(os.environ.get("ALERT_MEMORY_PERCENT", "90"))
ALERT_DISK_PERCENT = float(os.environ.get("ALERT_DISK_PERCENT", "85"))
# CPU/memory alerts open only after this many reports in a row are over the threshold
# (agents report every 5 min, so 2 ≈ 10 min). Ignores short spikes.
ALERT_CONSECUTIVE_REPORTS = int(os.environ.get("ALERT_CONSECUTIVE_REPORTS", "2"))
# A server is offline after this long without a report (2 missed reports + slack).
ALERT_OFFLINE_MINUTES = float(os.environ.get("ALERT_OFFLINE_MINUTES", "11"))
# How often the background task looks for offline servers.
OFFLINE_CHECK_SECONDS = float(os.environ.get("OFFLINE_CHECK_SECONDS", "60"))
