#!/usr/bin/env python3
"""Server monitoring agent.

Collects system metrics once and prints them as JSON.
Cron runs it on a schedule, the same way it runs the Bash health check.
Sending the JSON to the backend API is added in Phase 5 (api_client.py).
"""
import json
import socket
from datetime import datetime, timezone

from collectors import cpu, disk, memory, services, uptime

CONFIG_FILE = "/etc/server-monitoring/server.conf"


def load_config(path=CONFIG_FILE):
    """Read KEY="value" lines from the shared Bash config file."""
    config = {}
    try:
        with open(path) as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, value = line.split("=", 1)
                config[key.strip()] = value.strip().strip('"')
    except FileNotFoundError:
        pass  # services list will be empty; other metrics still work
    return config


def build_payload(config):
    service_info = services.collect(config)
    return {
        "server_id": socket.gethostname(),
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "os": service_info["os"],
        "cpu": cpu.collect(),
        "memory": memory.collect(),
        "disks": disk.collect(),
        "uptime_seconds": uptime.collect()["uptime_seconds"],
        "services": service_info["services"],
    }


def main():
    payload = build_payload(load_config())
    print(json.dumps(payload, indent=2))


if __name__ == "__main__":
    main()
