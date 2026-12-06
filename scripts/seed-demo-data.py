#!/usr/bin/env python3
"""Fill a LOCAL test stack with fake agent reports, so the dashboard has something to show.

Sends the last few hours of 5-minute reports for two demo servers:
  demo-ubuntu  - healthy, a CPU spike about 3 hours ago (opens and resolves a CPU alert),
                 root disk recently over 85% (open disk alert)
  demo-amazon  - stopped reporting 30 minutes ago (offline alert), sshd went down before that

Usage:
  python3 scripts/seed-demo-data.py http://localhost:18000 <AGENT_API_KEY> [--hours 6]

Use the API port (API_PORT), not the nginx port. Never run this against the real server:
it would add fake servers to the real dashboard.
"""
import argparse
import json
import math
import sys
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

INTERVAL_MIN = 5   # same as the real agents


def report(server_id, os_name, when, cpu, mem, root_disk, services):
    return {
        "server_id": server_id,
        "timestamp": when.isoformat(),
        "os": os_name,
        "cpu": {"cores": 2, "usage_percent": round(cpu, 1),
                "load_average": [round(cpu / 50, 2), round(cpu / 60, 2), round(cpu / 70, 2)]},
        "memory": {"total_mb": 1900, "used_mb": int(mem * 19), "usage_percent": round(mem, 1)},
        "disks": [{"mount": "/", "fstype": "ext4", "usage_percent": root_disk},
                  {"mount": "/boot", "fstype": "vfat", "usage_percent": 12.0}],
        "uptime_seconds": 190_000,
        "services": services,
    }


def post(url, key, payload):
    req = urllib.request.Request(url, json.dumps(payload).encode(), method="POST",
                                 headers={"Content-Type": "application/json", "X-API-Key": key})
    with urllib.request.urlopen(req, timeout=10) as resp:
        resp.read()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("api", help="API base URL, e.g. http://localhost:18000")
    parser.add_argument("key", help="AGENT_API_KEY from your .env.local")
    parser.add_argument("--hours", type=float, default=6, help="how much history to create (default 6)")
    args = parser.parse_args()
    url = args.api.rstrip("/") + "/api/metrics"

    now = datetime.now(timezone.utc).replace(second=0, microsecond=0)
    steps = int(args.hours * 60 / INTERVAL_MIN)
    sent = 0
    # Oldest first, like real agents, so alerts open and resolve in the right order.
    for i in range(steps, -1, -1):
        when = now - timedelta(minutes=i * INTERVAL_MIN)
        wave = math.sin(i / 6)  # gentle up-and-down so the charts aren't flat
        try:
            spike = 33 <= i <= 38   # ~30 minutes over 90% CPU, around 3 hours ago
            post(url, args.key, report(
                "demo-ubuntu", "Ubuntu 24.04", when,
                cpu=96 if spike else 28 + 8 * wave, mem=45 + 3 * wave,
                root_disk=88.0 if i < 10 else 80.0,
                services={"cron": "active", "ssh": "active"}))
            sent += 1
            if i >= 6:   # last report 30 minutes ago -> offline
                post(url, args.key, report(
                    "demo-amazon", "Amazon Linux 2023", when,
                    cpu=52 + 10 * wave, mem=62 + 2 * wave, root_disk=35.0,
                    services={"crond": "active", "sshd": "inactive" if i <= 12 else "active"}))
                sent += 1
        except urllib.error.HTTPError as e:
            sys.exit(f"API answered {e.code}: {e.read().decode()}  (wrong key or URL?)")
        except urllib.error.URLError as e:
            sys.exit(f"Cannot reach {url}: {e.reason}  (is the stack running? right API_PORT?)")

    print(f"Sent {sent} reports for demo-ubuntu and demo-amazon ({args.hours:g}h of history).")
    print("Open the dashboard and sign in. The offline alert for demo-amazon appears within a minute.")


if __name__ == "__main__":
    main()
